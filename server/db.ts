import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  AiProviderType,
  AuditRewrite,
  AuditScores,
  AuditSuggestion,
  CharacterProfile,
  CharacterRelationship,
  FullProjectContext,
  PartStatus,
  ProjectStatus,
  PublicAppSettings,
  ScriptAudit,
  StoryBlueprint,
  StoryPart,
  StoryProject,
  TopicIdea,
  UpdateSettingsPayload,
} from '../shared/types.ts';
import { computeScriptMetrics } from './utils/scriptMetrics.ts';

const DEFAULT_DB_PATH = process.env.DB_PATH || './data/toony-express.db';

function ensureDir(filePath: string): void {
  const dir = path.dirname(path.resolve(filePath));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

ensureDir(DEFAULT_DB_PATH);
const db = new DatabaseSync(path.resolve(DEFAULT_DB_PATH));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT '',
    topic_description TEXT NOT NULL DEFAULT '',
    genre TEXT NOT NULL DEFAULT 'Emotional Stories',
    target_audience TEXT NOT NULL DEFAULT '15+',
    duration_minutes INTEGER NOT NULL DEFAULT 22,
    duration_label TEXT NOT NULL DEFAULT '20-25 minutes',
    tone TEXT NOT NULL DEFAULT 'Emotional & Suspenseful',
    emotional_intensity INTEGER NOT NULL DEFAULT 8,
    suspense_level INTEGER NOT NULL DEFAULT 7,
    moral_message TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'Hindi (Devanagari)',
    status TEXT NOT NULL DEFAULT 'Draft',
    current_step INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS blueprints (
    project_id TEXT PRIMARY KEY,
    main_concept TEXT NOT NULL DEFAULT '',
    central_conflict TEXT NOT NULL DEFAULT '',
    characters_json TEXT NOT NULL DEFAULT '[]',
    relationships_json TEXT NOT NULL DEFAULT '[]',
    setting_environment TEXT NOT NULL DEFAULT '',
    beginning TEXT NOT NULL DEFAULT '',
    conflict_development TEXT NOT NULL DEFAULT '',
    major_twists_json TEXT NOT NULL DEFAULT '[]',
    climax TEXT NOT NULL DEFAULT '',
    resolution TEXT NOT NULL DEFAULT '',
    moral_ending TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS story_parts (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    part_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    main_events TEXT NOT NULL DEFAULT '',
    emotional_objective TEXT NOT NULL DEFAULT '',
    suspense_elements TEXT NOT NULL DEFAULT '',
    important_revelations TEXT NOT NULL DEFAULT '',
    ending_hook TEXT NOT NULL DEFAULT '',
    continuity_notes TEXT NOT NULL DEFAULT '',
    script_content TEXT NOT NULL DEFAULT '',
    word_count INTEGER NOT NULL DEFAULT 0,
    narration_ratio INTEGER NOT NULL DEFAULT 65,
    dialogue_ratio INTEGER NOT NULL DEFAULT 35,
    estimated_minutes REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Planned',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_story_parts_project
    ON story_parts (project_id, part_number);

  CREATE TABLE IF NOT EXISTS script_audits (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    scores_json TEXT NOT NULL,
    overall_score REAL NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    weaknesses_json TEXT NOT NULL DEFAULT '[]',
    suggestions_json TEXT NOT NULL DEFAULT '[]',
    suggested_rewrites_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_audits_project
    ON script_audits (project_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS topics_catalog (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    originality_score REAL NOT NULL,
    potential_score REAL NOT NULL,
    hook_preview TEXT NOT NULL DEFAULT '',
    is_custom INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    ai_provider TEXT NOT NULL DEFAULT 'demo',
    model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
    openai_base_url TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
    gemini_api_key TEXT NOT NULL DEFAULT '',
    openai_api_key TEXT NOT NULL DEFAULT '',
    default_audience TEXT NOT NULL DEFAULT '15+',
    default_duration_label TEXT NOT NULL DEFAULT '20-25 minutes',
    default_word_target_min INTEGER NOT NULL DEFAULT 3500,
    default_word_target_max INTEGER NOT NULL DEFAULT 4500,
    auto_save_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );
`);

function nowIso(): string {
  return new Date().toISOString();
}

function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function maskSecret(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

// Initialize singleton app_settings row if missing
const existingSettings = db.prepare('SELECT id FROM app_settings WHERE id = 1').get();
if (!existingSettings) {
  const initialProvider: AiProviderType =
    process.env.GEMINI_API_KEY
      ? 'gemini'
      : process.env.OPENAI_API_KEY
        ? 'openai'
        : 'demo';
  const initialModel =
    initialProvider === 'openai'
      ? process.env.OPENAI_MODEL || 'gpt-4o-mini'
      : process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  db.prepare(`
    INSERT INTO app_settings (
      id, ai_provider, model, openai_base_url, gemini_api_key, openai_api_key,
      default_audience, default_duration_label, default_word_target_min,
      default_word_target_max, auto_save_enabled, updated_at
    ) VALUES (1, ?, ?, ?, '', '', '15+', '20-25 minutes', 3500, 4500, 1, ?)
  `).run(
    initialProvider,
    initialModel,
    process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    nowIso()
  );
}

export interface InternalServerSettings {
  aiProvider: AiProviderType;
  effectiveMode: AiProviderType;
  model: string;
  openaiBaseUrl: string;
  geminiApiKey: string;
  openaiApiKey: string;
  envConfiguredProvider: AiProviderType | null;
  defaultAudience: string;
  defaultDurationLabel: string;
  defaultWordTargetMin: number;
  defaultWordTargetMax: number;
  autoSaveEnabled: boolean;
  updatedAt: string;
}

export function getInternalSettings(): InternalServerSettings {
  const row = db.prepare('SELECT * FROM app_settings WHERE id = 1').get() as Record<string, unknown>;
  const dbGemini = String(row.gemini_api_key || '');
  const dbOpenai = String(row.openai_api_key || '');
  const envGemini = process.env.GEMINI_API_KEY || '';
  const envOpenai = process.env.OPENAI_API_KEY || '';

  const geminiApiKey = dbGemini || envGemini;
  const openaiApiKey = dbOpenai || envOpenai;
  const aiProvider = (row.ai_provider as AiProviderType) || 'demo';

  const envConfiguredProvider: AiProviderType | null = envGemini
    ? 'gemini'
    : envOpenai
      ? 'openai'
      : null;

  let effectiveMode: AiProviderType = aiProvider;
  if (aiProvider === 'gemini' && !geminiApiKey) effectiveMode = 'demo';
  if (aiProvider === 'openai' && !openaiApiKey) effectiveMode = 'demo';

  return {
    aiProvider,
    effectiveMode,
    model: String(row.model || 'gemini-2.5-flash'),
    openaiBaseUrl: String(row.openai_base_url || 'https://api.openai.com/v1'),
    geminiApiKey,
    openaiApiKey,
    envConfiguredProvider,
    defaultAudience: String(row.default_audience || '15+'),
    defaultDurationLabel: String(row.default_duration_label || '20-25 minutes'),
    defaultWordTargetMin: Number(row.default_word_target_min || 3500),
    defaultWordTargetMax: Number(row.default_word_target_max || 4500),
    autoSaveEnabled: Number(row.auto_save_enabled ?? 1) === 1,
    updatedAt: String(row.updated_at || nowIso()),
  };
}

export function getPublicSettings(): PublicAppSettings {
  const s = getInternalSettings();
  return {
    aiProvider: s.aiProvider,
    effectiveMode: s.effectiveMode,
    model: s.model,
    openaiBaseUrl: s.openaiBaseUrl,
    hasGeminiKey: Boolean(s.geminiApiKey),
    geminiKeyMasked: maskSecret(s.geminiApiKey),
    hasOpenaiKey: Boolean(s.openaiApiKey),
    openaiKeyMasked: maskSecret(s.openaiApiKey),
    envConfiguredProvider: s.envConfiguredProvider,
    defaultAudience: s.defaultAudience,
    defaultDurationLabel: s.defaultDurationLabel,
    defaultWordTargetMin: s.defaultWordTargetMin,
    defaultWordTargetMax: s.defaultWordTargetMax,
    autoSaveEnabled: s.autoSaveEnabled,
    updatedAt: s.updatedAt,
  };
}

export function updateSettings(payload: UpdateSettingsPayload): PublicAppSettings {
  const row = db.prepare('SELECT * FROM app_settings WHERE id = 1').get() as Record<string, unknown>;
  let geminiKey = String(row.gemini_api_key || '');
  let openaiKey = String(row.openai_api_key || '');

  if (payload.clearGeminiKey) geminiKey = '';
  else if (typeof payload.geminiApiKey === 'string' && payload.geminiApiKey.trim()) {
    geminiKey = payload.geminiApiKey.trim();
  }

  if (payload.clearOpenaiKey) openaiKey = '';
  else if (typeof payload.openaiApiKey === 'string' && payload.openaiApiKey.trim()) {
    openaiKey = payload.openaiApiKey.trim();
  }

  const aiProvider = payload.aiProvider ?? (row.ai_provider as AiProviderType);
  const model = payload.model?.trim() || String(row.model || 'gemini-2.5-flash');
  const openaiBaseUrl = payload.openaiBaseUrl?.trim() || String(row.openai_base_url || 'https://api.openai.com/v1');
  const defaultAudience = payload.defaultAudience?.trim() || String(row.default_audience || '15+');
  const defaultDurationLabel = payload.defaultDurationLabel?.trim() || String(row.default_duration_label || '20-25 minutes');
  const defaultWordTargetMin = payload.defaultWordTargetMin ?? Number(row.default_word_target_min || 3500);
  const defaultWordTargetMax = payload.defaultWordTargetMax ?? Number(row.default_word_target_max || 4500);
  const autoSaveEnabled = payload.autoSaveEnabled ?? (Number(row.auto_save_enabled ?? 1) === 1);

  db.prepare(`
    UPDATE app_settings
    SET ai_provider = ?, model = ?, openai_base_url = ?, gemini_api_key = ?, openai_api_key = ?,
        default_audience = ?, default_duration_label = ?, default_word_target_min = ?,
        default_word_target_max = ?, auto_save_enabled = ?, updated_at = ?
    WHERE id = 1
  `).run(
    aiProvider,
    model,
    openaiBaseUrl,
    geminiKey,
    openaiKey,
    defaultAudience,
    defaultDurationLabel,
    defaultWordTargetMin,
    defaultWordTargetMax,
    autoSaveEnabled ? 1 : 0,
    nowIso()
  );

  return getPublicSettings();
}

function hydrateProjectRow(row: Record<string, unknown>): StoryProject {
  const id = String(row.id);

  const partAgg = db.prepare(`
    SELECT
      COUNT(*) AS parts_count,
      COALESCE(SUM(word_count), 0) AS total_words,
      COALESCE(SUM(estimated_minutes), 0) AS total_minutes,
      COALESCE(SUM(CASE WHEN status IN ('Written', 'Polished') OR word_count >= 150 THEN 1 ELSE 0 END), 0) AS completed_parts
    FROM story_parts
    WHERE project_id = ?
  `).get(id) as Record<string, unknown>;

  const latestAudit = db.prepare(`
    SELECT overall_score
    FROM script_audits
    WHERE project_id = ?
    ORDER BY created_at DESC
    LIMIT 1
  `).get(id) as Record<string, unknown> | undefined;

  const totalWords = Number(partAgg?.total_words || 0);
  const estimatedMinutes = Number(
    Number(partAgg?.total_minutes || 0) > 0
      ? Number(partAgg.total_minutes).toFixed(1)
      : row.duration_minutes || 0
  );

  return {
    id,
    title: String(row.title),
    topic: String(row.topic || ''),
    topicDescription: String(row.topic_description || ''),
    genre: String(row.genre || 'Emotional Stories'),
    targetAudience: String(row.target_audience || '15+'),
    durationMinutes: Number(row.duration_minutes || 22),
    durationLabel: String(row.duration_label || '20-25 minutes'),
    tone: String(row.tone || 'Emotional & Suspenseful'),
    emotionalIntensity: Number(row.emotional_intensity || 8),
    suspenseLevel: Number(row.suspense_level || 7),
    moralMessage: String(row.moral_message || ''),
    language: String(row.language || 'Hindi (Devanagari)'),
    status: (row.status as ProjectStatus) || 'Draft',
    currentStep: Number(row.current_step || 1),
    totalWords,
    estimatedMinutes,
    latestAuditScore:
      latestAudit?.overall_score !== undefined && latestAudit?.overall_score !== null
        ? Number(latestAudit.overall_score)
        : null,
    partsCount: Number(partAgg?.parts_count || 0),
    completedPartsCount: Number(partAgg?.completed_parts || 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listProjects(): StoryProject[] {
  const rows = db
    .prepare('SELECT * FROM projects ORDER BY updated_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(hydrateProjectRow);
}

export function getProjectById(id: string): StoryProject | null {
  const row = db
    .prepare('SELECT * FROM projects WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? hydrateProjectRow(row) : null;
}

export function createProject(input: Partial<StoryProject> & { title: string }): StoryProject {
  const id = crypto.randomUUID();
  const now = nowIso();
  const settings = getInternalSettings();
  const durationLabel = input.durationLabel || settings.defaultDurationLabel || '20-25 minutes';
  const durationMinutes = input.durationMinutes ?? parseDurationMinutes(durationLabel);

  db.prepare(`
    INSERT INTO projects (
      id, title, topic, topic_description, genre, target_audience,
      duration_minutes, duration_label, tone, emotional_intensity, suspense_level,
      moral_message, language, status, current_step, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.title.trim(),
    input.topic || input.title.trim(),
    input.topicDescription || '',
    input.genre || 'Emotional Stories',
    input.targetAudience || settings.defaultAudience || '15+',
    durationMinutes,
    durationLabel,
    input.tone || 'Emotional & Suspenseful',
    input.emotionalIntensity ?? 8,
    input.suspenseLevel ?? 7,
    input.moralMessage || '',
    input.language || 'Hindi (Devanagari)',
    input.status || 'Configured',
    input.currentStep ?? 2,
    now,
    now
  );

  return getProjectById(id)!;
}

function parseDurationMinutes(label: string): number {
  const match = label.match(/(\d+)/);
  if (!match) return 22;
  const first = Number(match[1]);
  const secondMatch = label.match(/\d+\s*-\s*(\d+)/);
  if (secondMatch) {
    return Math.round((first + Number(secondMatch[1])) / 2);
  }
  return first;
}

export function updateProject(id: string, patch: Partial<StoryProject>): StoryProject | null {
  const existing = getProjectById(id);
  if (!existing) return null;

  const durationLabel = patch.durationLabel ?? existing.durationLabel;
  const durationMinutes =
    patch.durationMinutes ??
    (patch.durationLabel ? parseDurationMinutes(patch.durationLabel) : existing.durationMinutes);

  db.prepare(`
    UPDATE projects
    SET title = ?, topic = ?, topic_description = ?, genre = ?, target_audience = ?,
        duration_minutes = ?, duration_label = ?, tone = ?, emotional_intensity = ?,
        suspense_level = ?, moral_message = ?, language = ?, status = ?, current_step = ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    patch.title !== undefined ? patch.title.trim() : existing.title,
    patch.topic ?? existing.topic,
    patch.topicDescription ?? existing.topicDescription,
    patch.genre ?? existing.genre,
    patch.targetAudience ?? existing.targetAudience,
    durationMinutes,
    durationLabel,
    patch.tone ?? existing.tone,
    patch.emotionalIntensity ?? existing.emotionalIntensity,
    patch.suspenseLevel ?? existing.suspenseLevel,
    patch.moralMessage ?? existing.moralMessage,
    patch.language ?? existing.language,
    patch.status ?? existing.status,
    patch.currentStep ?? existing.currentStep,
    nowIso(),
    id
  );

  return getProjectById(id);
}

export function deleteProject(id: string): boolean {
  const res = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function touchProject(id: string, status?: ProjectStatus, minStep?: number): void {
  const existing = getProjectById(id);
  if (!existing) return;
  const nextStep = minStep !== undefined ? Math.max(existing.currentStep, minStep) : existing.currentStep;
  db.prepare('UPDATE projects SET status = ?, current_step = ?, updated_at = ? WHERE id = ?').run(
    status ?? existing.status,
    nextStep,
    nowIso(),
    id
  );
}

export function getBlueprint(projectId: string): StoryBlueprint | null {
  const row = db
    .prepare('SELECT * FROM blueprints WHERE project_id = ?')
    .get(projectId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    projectId: String(row.project_id),
    mainConcept: String(row.main_concept || ''),
    centralConflict: String(row.central_conflict || ''),
    characters: safeJsonParse<CharacterProfile[]>(row.characters_json, []),
    relationships: safeJsonParse<CharacterRelationship[]>(row.relationships_json, []),
    settingEnvironment: String(row.setting_environment || ''),
    beginning: String(row.beginning || ''),
    conflictDevelopment: String(row.conflict_development || ''),
    majorTwists: safeJsonParse<string[]>(row.major_twists_json, []),
    climax: String(row.climax || ''),
    resolution: String(row.resolution || ''),
    moralEnding: String(row.moral_ending || ''),
    updatedAt: String(row.updated_at),
  };
}

export function upsertBlueprint(blueprint: Omit<StoryBlueprint, 'updatedAt'>): StoryBlueprint {
  const now = nowIso();
  db.prepare(`
    INSERT INTO blueprints (
      project_id, main_concept, central_conflict, characters_json, relationships_json,
      setting_environment, beginning, conflict_development, major_twists_json,
      climax, resolution, moral_ending, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(project_id) DO UPDATE SET
      main_concept = excluded.main_concept,
      central_conflict = excluded.central_conflict,
      characters_json = excluded.characters_json,
      relationships_json = excluded.relationships_json,
      setting_environment = excluded.setting_environment,
      beginning = excluded.beginning,
      conflict_development = excluded.conflict_development,
      major_twists_json = excluded.major_twists_json,
      climax = excluded.climax,
      resolution = excluded.resolution,
      moral_ending = excluded.moral_ending,
      updated_at = excluded.updated_at
  `).run(
    blueprint.projectId,
    blueprint.mainConcept,
    blueprint.centralConflict,
    JSON.stringify(blueprint.characters || []),
    JSON.stringify(blueprint.relationships || []),
    blueprint.settingEnvironment,
    blueprint.beginning,
    blueprint.conflictDevelopment,
    JSON.stringify(blueprint.majorTwists || []),
    blueprint.climax,
    blueprint.resolution,
    blueprint.moralEnding,
    now
  );

  const project = getProjectById(blueprint.projectId);
  if (project && (project.status === 'Draft' || project.status === 'Configured')) {
    touchProject(blueprint.projectId, 'Blueprint Ready', 3);
  } else {
    touchProject(blueprint.projectId, undefined, 3);
  }

  return getBlueprint(blueprint.projectId)!;
}

function hydratePartRow(row: Record<string, unknown>): StoryPart {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    partNumber: Number(row.part_number),
    title: String(row.title),
    mainEvents: String(row.main_events || ''),
    emotionalObjective: String(row.emotional_objective || ''),
    suspenseElements: String(row.suspense_elements || ''),
    importantRevelations: String(row.important_revelations || ''),
    endingHook: String(row.ending_hook || ''),
    continuityNotes: String(row.continuity_notes || ''),
    scriptContent: String(row.script_content || ''),
    wordCount: Number(row.word_count || 0),
    narrationRatio: Number(row.narration_ratio ?? 65),
    dialogueRatio: Number(row.dialogue_ratio ?? 35),
    estimatedMinutes: Number(row.estimated_minutes || 0),
    status: (row.status as PartStatus) || 'Planned',
    updatedAt: String(row.updated_at),
  };
}

export function listParts(projectId: string): StoryPart[] {
  const rows = db
    .prepare('SELECT * FROM story_parts WHERE project_id = ? ORDER BY part_number ASC')
    .all(projectId) as Record<string, unknown>[];
  return rows.map(hydratePartRow);
}

export function getPartById(partId: string): StoryPart | null {
  const row = db
    .prepare('SELECT * FROM story_parts WHERE id = ?')
    .get(partId) as Record<string, unknown> | undefined;
  return row ? hydratePartRow(row) : null;
}

export function replacePartsForProject(
  projectId: string,
  parts: Array<Partial<StoryPart> & { title: string; partNumber: number }>
): StoryPart[] {
  const now = nowIso();
  const existingParts = listParts(projectId);
  const existingById = new Map(existingParts.map((p) => [p.id, p]));
  const existingByNum = new Map(existingParts.map((p) => [p.partNumber, p]));

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM story_parts WHERE project_id = ?').run(projectId);
    const insertStmt = db.prepare(`
      INSERT INTO story_parts (
        id, project_id, part_number, title, main_events, emotional_objective,
        suspense_elements, important_revelations, ending_hook, continuity_notes,
        script_content, word_count, narration_ratio, dialogue_ratio,
        estimated_minutes, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    parts.forEach((p, idx) => {
      const prior = (p.id && existingById.get(p.id)) || existingByNum.get(p.partNumber);
      const id = p.id || prior?.id || crypto.randomUUID();
      const scriptContent = p.scriptContent !== undefined ? p.scriptContent : (prior?.scriptContent || '');
      const metrics = computeScriptMetrics(scriptContent);
      const status: PartStatus =
        p.status ||
        (metrics.wordCount >= 150 ? 'Written' : metrics.wordCount > 0 ? 'Drafting' : 'Planned');

      insertStmt.run(
        id,
        projectId,
        idx + 1,
        p.title,
        p.mainEvents ?? '',
        p.emotionalObjective ?? '',
        p.suspenseElements ?? '',
        p.importantRevelations ?? '',
        p.endingHook ?? '',
        p.continuityNotes ?? '',
        scriptContent,
        metrics.wordCount,
        metrics.narrationRatio,
        metrics.dialogueRatio,
        metrics.estimatedMinutes,
        status,
        now
      );
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const project = getProjectById(projectId);
  if (project && ['Draft', 'Configured', 'Blueprint Ready'].includes(project.status)) {
    touchProject(projectId, 'Parts Planned', 4);
  } else {
    touchProject(projectId, undefined, 4);
  }

  return listParts(projectId);
}

export function updatePart(
  partId: string,
  patch: Partial<StoryPart>
): StoryPart | null {
  const existing = getPartById(partId);
  if (!existing) return null;

  const nextScript = patch.scriptContent !== undefined ? patch.scriptContent : existing.scriptContent;
  const metrics = computeScriptMetrics(nextScript);

  let nextStatus: PartStatus = patch.status ?? existing.status;
  if (patch.scriptContent !== undefined && !patch.status) {
    if (metrics.wordCount >= 400) nextStatus = 'Written';
    else if (metrics.wordCount > 0) nextStatus = 'Drafting';
    else nextStatus = 'Planned';
  }

  db.prepare(`
    UPDATE story_parts
    SET title = ?, main_events = ?, emotional_objective = ?, suspense_elements = ?,
        important_revelations = ?, ending_hook = ?, continuity_notes = ?,
        script_content = ?, word_count = ?, narration_ratio = ?, dialogue_ratio = ?,
        estimated_minutes = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(
    patch.title ?? existing.title,
    patch.mainEvents ?? existing.mainEvents,
    patch.emotionalObjective ?? existing.emotionalObjective,
    patch.suspenseElements ?? existing.suspenseElements,
    patch.importantRevelations ?? existing.importantRevelations,
    patch.endingHook ?? existing.endingHook,
    patch.continuityNotes ?? existing.continuityNotes,
    nextScript,
    metrics.wordCount,
    metrics.narrationRatio,
    metrics.dialogueRatio,
    metrics.estimatedMinutes,
    nextStatus,
    nowIso(),
    partId
  );

  // Recalculate project status
  const parts = listParts(existing.projectId);
  const allWritten = parts.length > 0 && parts.every((p) => p.wordCount >= 250 || p.status === 'Written' || p.status === 'Polished');
  const anyWritten = parts.some((p) => p.wordCount > 0);
  const project = getProjectById(existing.projectId);

  if (project) {
    if (allWritten && project.latestAuditScore !== null) {
      touchProject(existing.projectId, 'Completed', 6);
    } else if (anyWritten && !['Audited', 'Completed'].includes(project.status)) {
      touchProject(existing.projectId, 'In Production', 5);
    } else {
      touchProject(existing.projectId);
    }
  }

  return getPartById(partId);
}

function hydrateAuditRow(row: Record<string, unknown>): ScriptAudit {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    scores: safeJsonParse<AuditScores>(row.scores_json, {
      openingHook: 0,
      audienceRetention: 0,
      emotionalConnection: 0,
      suspense: 0,
      storyOriginality: 0,
      characterDevelopment: 0,
      dialogueQuality: 0,
      logicalConsistency: 0,
      pacing: 0,
      climax: 0,
      ending: 0,
      overallQuality: 0,
    }),
    overallScore: Number(row.overall_score || 0),
    summary: String(row.summary || ''),
    weaknesses: safeJsonParse<string[]>(row.weaknesses_json, []),
    suggestions: safeJsonParse<AuditSuggestion[]>(row.suggestions_json, []),
    suggestedRewrites: safeJsonParse<AuditRewrite[]>(row.suggested_rewrites_json, []),
    createdAt: String(row.created_at),
  };
}

export function listAudits(projectId: string): ScriptAudit[] {
  const rows = db
    .prepare('SELECT * FROM script_audits WHERE project_id = ? ORDER BY created_at DESC')
    .all(projectId) as Record<string, unknown>[];
  return rows.map(hydrateAuditRow);
}

export function saveAudit(audit: Omit<ScriptAudit, 'id' | 'createdAt'>): ScriptAudit {
  const id = crypto.randomUUID();
  const createdAt = nowIso();
  db.prepare(`
    INSERT INTO script_audits (
      id, project_id, scores_json, overall_score, summary,
      weaknesses_json, suggestions_json, suggested_rewrites_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    audit.projectId,
    JSON.stringify(audit.scores),
    audit.overallScore,
    audit.summary,
    JSON.stringify(audit.weaknesses),
    JSON.stringify(audit.suggestions),
    JSON.stringify(audit.suggestedRewrites),
    createdAt
  );

  const parts = listParts(audit.projectId);
  const allWritten = parts.length > 0 && parts.every((p) => p.wordCount >= 200);
  touchProject(audit.projectId, allWritten && audit.overallScore >= 8 ? 'Completed' : 'Audited', 6);

  const row = db.prepare('SELECT * FROM script_audits WHERE id = ?').get(id) as Record<string, unknown>;
  return hydrateAuditRow(row);
}

export function markRewriteApplied(auditId: string, rewriteId: string): ScriptAudit | null {
  const row = db.prepare('SELECT * FROM script_audits WHERE id = ?').get(auditId) as Record<string, unknown> | undefined;
  if (!row) return null;
  const audit = hydrateAuditRow(row);
  const updatedRewrites = audit.suggestedRewrites.map((rw) =>
    rw.id === rewriteId ? { ...rw, applied: true } : rw
  );
  db.prepare('UPDATE script_audits SET suggested_rewrites_json = ? WHERE id = ?').run(
    JSON.stringify(updatedRewrites),
    auditId
  );
  const updatedRow = db.prepare('SELECT * FROM script_audits WHERE id = ?').get(auditId) as Record<string, unknown>;
  return hydrateAuditRow(updatedRow);
}

export function getFullProjectContext(projectId: string): FullProjectContext | null {
  const project = getProjectById(projectId);
  if (!project) return null;
  return {
    project,
    blueprint: getBlueprint(projectId),
    parts: listParts(projectId),
    audits: listAudits(projectId),
  };
}

export function listSavedTopics(): TopicIdea[] {
  const rows = db
    .prepare('SELECT * FROM topics_catalog ORDER BY created_at DESC LIMIT 60')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    description: String(r.description),
    category: String(r.category),
    originalityScore: Number(r.originality_score),
    potentialScore: Number(r.potential_score),
    hookPreview: String(r.hook_preview || ''),
    isCustom: Number(r.is_custom || 0) === 1,
    createdAt: String(r.created_at),
  }));
}

export function saveTopics(topics: Array<Omit<TopicIdea, 'id' | 'createdAt'>>): TopicIdea[] {
  const now = nowIso();
  const findByTitle = db.prepare('SELECT id FROM topics_catalog WHERE title = ? LIMIT 1');
  const updateStmt = db.prepare(`
    UPDATE topics_catalog
    SET description = ?, category = ?, originality_score = ?, potential_score = ?,
        hook_preview = ?, is_custom = ?, created_at = ?
    WHERE id = ?
  `);
  const insert = db.prepare(`
    INSERT INTO topics_catalog (
      id, title, description, category, originality_score, potential_score,
      hook_preview, is_custom, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const saved: TopicIdea[] = [];
  for (const t of topics) {
    const cleanTitle = t.title.trim();
    const existing = findByTitle.get(cleanTitle) as { id?: string } | undefined;
    const id = existing?.id || crypto.randomUUID();
    if (existing?.id) {
      updateStmt.run(
        t.description,
        t.category,
        t.originalityScore,
        t.potentialScore,
        t.hookPreview || '',
        t.isCustom ? 1 : 0,
        now,
        id
      );
    } else {
      insert.run(
        id,
        cleanTitle,
        t.description,
        t.category,
        t.originalityScore,
        t.potentialScore,
        t.hookPreview || '',
        t.isCustom ? 1 : 0,
        now
      );
    }
    saved.push({
      id,
      ...t,
      title: cleanTitle,
      createdAt: now,
    });
  }
  return saved;
}
