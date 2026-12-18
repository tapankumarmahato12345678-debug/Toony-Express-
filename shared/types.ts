export type ProjectStatus =
  | 'Draft'
  | 'Configured'
  | 'Blueprint Ready'
  | 'Parts Planned'
  | 'In Production'
  | 'Audited'
  | 'Completed';

export type PartStatus = 'Planned' | 'Drafting' | 'Written' | 'Polished';

export type AiProviderType = 'demo' | 'gemini' | 'openai';

export interface TopicIdea {
  id: string;
  title: string;
  description: string;
  category: string;
  originalityScore: number;
  potentialScore: number;
  hookPreview: string;
  isCustom: boolean;
  createdAt: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  ageOrType: string;
  personality: string;
  motivation: string;
  secretOrFlaw: string;
}

export interface CharacterRelationship {
  id: string;
  fromCharacter: string;
  toCharacter: string;
  dynamic: string;
  tension: string;
}

export interface StoryBlueprint {
  projectId: string;
  mainConcept: string;
  centralConflict: string;
  characters: CharacterProfile[];
  relationships: CharacterRelationship[];
  settingEnvironment: string;
  beginning: string;
  conflictDevelopment: string;
  majorTwists: string[];
  climax: string;
  resolution: string;
  moralEnding: string;
  updatedAt: string;
}

export interface StoryPart {
  id: string;
  projectId: string;
  partNumber: number;
  title: string;
  mainEvents: string;
  emotionalObjective: string;
  suspenseElements: string;
  importantRevelations: string;
  endingHook: string;
  continuityNotes: string;
  scriptContent: string;
  wordCount: number;
  narrationRatio: number;
  dialogueRatio: number;
  estimatedMinutes: number;
  status: PartStatus;
  updatedAt: string;
}

export interface AuditScores {
  openingHook: number;
  audienceRetention: number;
  emotionalConnection: number;
  suspense: number;
  storyOriginality: number;
  characterDevelopment: number;
  dialogueQuality: number;
  logicalConsistency: number;
  pacing: number;
  climax: number;
  ending: number;
  overallQuality: number;
}

export interface AuditSuggestion {
  id: string;
  criterion: string;
  partNumber: number;
  issue: string;
  suggestion: string;
}

export interface AuditRewrite {
  id: string;
  partNumber: number;
  targetExcerpt: string;
  improvedHindiText: string;
  reason: string;
  applied: boolean;
}

export interface ScriptAudit {
  id: string;
  projectId: string;
  scores: AuditScores;
  overallScore: number;
  summary: string;
  weaknesses: string[];
  suggestions: AuditSuggestion[];
  suggestedRewrites: AuditRewrite[];
  createdAt: string;
}

export interface StoryProject {
  id: string;
  title: string;
  topic: string;
  topicDescription: string;
  genre: string;
  targetAudience: string;
  durationMinutes: number;
  durationLabel: string;
  tone: string;
  emotionalIntensity: number;
  suspenseLevel: number;
  moralMessage: string;
  language: string;
  status: ProjectStatus;
  currentStep: number;
  totalWords: number;
  estimatedMinutes: number;
  latestAuditScore: number | null;
  partsCount: number;
  completedPartsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FullProjectContext {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  parts: StoryPart[];
  audits: ScriptAudit[];
}

export interface PublicAppSettings {
  aiProvider: AiProviderType;
  effectiveMode: AiProviderType;
  model: string;
  openaiBaseUrl: string;
  hasGeminiKey: boolean;
  geminiKeyMasked: string;
  hasOpenaiKey: boolean;
  openaiKeyMasked: string;
  envConfiguredProvider: AiProviderType | null;
  defaultAudience: string;
  defaultDurationLabel: string;
  defaultWordTargetMin: number;
  defaultWordTargetMax: number;
  autoSaveEnabled: boolean;
  updatedAt: string;
}

export interface UpdateSettingsPayload {
  aiProvider?: AiProviderType;
  model?: string;
  openaiBaseUrl?: string;
  geminiApiKey?: string;
  openaiApiKey?: string;
  clearGeminiKey?: boolean;
  clearOpenaiKey?: boolean;
  defaultAudience?: string;
  defaultDurationLabel?: string;
  defaultWordTargetMin?: number;
  defaultWordTargetMax?: number;
  autoSaveEnabled?: boolean;
}
