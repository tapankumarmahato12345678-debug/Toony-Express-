import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import {
  createProject,
  deleteProject,
  getBlueprint,
  getFullProjectContext,
  getPartById,
  getProjectById,
  getPublicSettings,
  listAudits,
  listParts,
  listProjects,
  listSavedTopics,
  markRewriteApplied,
  replacePartsForProject,
  saveAudit,
  saveTopics,
  updatePart,
  updateProject,
  updateSettings,
  upsertBlueprint,
} from './db.ts';
import { testAiConnection } from './ai/llmClient.ts';
import {
  auditScriptAI,
  continuePartScriptAI,
  generateBlueprintAI,
  generatePartScriptAI,
  generateTopicsAI,
  improveScriptAI,
  planPartsAI,
  regenerateSectionAI,
} from './ai/provider.ts';
import type { StoryBlueprint, StoryPart, UpdateSettingsPayload } from '../shared/types.ts';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '4mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, studio: 'Toony Express', timestamp: new Date().toISOString() });
});

// Settings (API keys stay strictly server-side; only masked indicator returned)
app.get('/api/settings', (_req, res) => {
  res.json({ settings: getPublicSettings() });
});

app.put('/api/settings', (req, res) => {
  const payload = req.body as UpdateSettingsPayload;
  const settings = updateSettings(payload);
  res.json({ settings });
});

app.post('/api/settings/test-ai', async (_req, res, next) => {
  try {
    const result = await testAiConnection();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Topics Discovery
app.get('/api/topics', (_req, res) => {
  const topics = listSavedTopics();
  res.json({ topics });
});

app.post('/api/topics/generate', async (req, res, next) => {
  try {
    const { category, keyword, count } = req.body as {
      category?: string;
      keyword?: string;
      count?: number;
    };
    const aiRes = await generateTopicsAI({ category, keyword, count });
    const saved = saveTopics(aiRes.data);
    res.json({ topics: saved, modeUsed: aiRes.modeUsed });
  } catch (err) {
    next(err);
  }
});

app.post('/api/topics/custom', (req, res) => {
  const { title, description, category, hookPreview } = req.body as {
    title?: string;
    description?: string;
    category?: string;
    hookPreview?: string;
  };
  if (!title || !title.trim()) {
    res.status(400).json({ error: 'Story topic title is required.' });
    return;
  }
  const [saved] = saveTopics([
    {
      title: title.trim(),
      description: description?.trim() || 'कस्टम विषय पर आधारित मौलिक हिंदी कहानी।',
      category: category?.trim() || 'Emotional Stories',
      originalityScore: 9.5,
      potentialScore: 9.2,
      hookPreview: hookPreview?.trim() || '',
      isCustom: true,
    },
  ]);
  res.status(201).json({ topic: saved });
});

// Projects CRUD & Full Context
app.get('/api/projects', (_req, res) => {
  const projects = listProjects();
  res.json({ projects });
});

app.post('/api/projects', (req, res) => {
  const body = req.body as Record<string, unknown>;
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    res.status(400).json({ error: 'Story title is required.' });
    return;
  }
  const project = createProject({ ...body, title });
  const context = getFullProjectContext(project.id);
  res.status(201).json(context);
});

app.get('/api/projects/:id', (req, res) => {
  const context = getFullProjectContext(req.params.id);
  if (!context) {
    res.status(404).json({ error: 'Story project not found.' });
    return;
  }
  res.json(context);
});

app.put('/api/projects/:id', (req, res) => {
  const updated = updateProject(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Story project not found.' });
    return;
  }
  res.json(getFullProjectContext(updated.id));
});

app.delete('/api/projects/:id', (req, res) => {
  const deleted = deleteProject(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Story project not found.' });
    return;
  }
  res.json({ ok: true, id: req.params.id });
});

// Blueprint
app.post('/api/projects/:id/blueprint/generate', async (req, res, next) => {
  try {
    const project = getProjectById(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const aiRes = await generateBlueprintAI(project);
    const blueprint = upsertBlueprint(aiRes.data);
    res.json({
      blueprint,
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/projects/:id/blueprint', (req, res) => {
  const project = getProjectById(req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Story project not found.' });
    return;
  }
  const body = req.body as Omit<StoryBlueprint, 'projectId' | 'updatedAt'>;
  const blueprint = upsertBlueprint({
    ...body,
    projectId: project.id,
  });
  res.json({ blueprint, project: getProjectById(project.id) });
});

// Part Planner
app.post('/api/projects/:id/parts/generate', async (req, res, next) => {
  try {
    const project = getProjectById(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const { partCount } = (req.body || {}) as { partCount?: number };
    const blueprint = getBlueprint(project.id);
    const aiRes = await planPartsAI(project, blueprint, partCount || 5);
    const parts = replacePartsForProject(project.id, aiRes.data);
    res.json({
      parts,
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/projects/:id/parts', (req, res) => {
  const project = getProjectById(req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Story project not found.' });
    return;
  }
  const { parts } = req.body as { parts: Array<Partial<StoryPart> & { title: string; partNumber: number }> };
  if (!Array.isArray(parts)) {
    res.status(400).json({ error: 'parts array is required.' });
    return;
  }
  const saved = replacePartsForProject(project.id, parts);
  res.json({ parts: saved, project: getProjectById(project.id) });
});

// Script Studio (part-level save, AI generate, continue, regenerate section)
app.put('/api/parts/:partId', (req, res) => {
  const updated = updatePart(req.params.partId, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Story part not found.' });
    return;
  }
  res.json({ part: updated, project: getProjectById(updated.projectId) });
});

app.post('/api/parts/:partId/generate-script', async (req, res, next) => {
  try {
    const part = getPartById(req.params.partId);
    if (!part) {
      res.status(404).json({ error: 'Story part not found.' });
      return;
    }
    const project = getProjectById(part.projectId);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const blueprint = getBlueprint(project.id);
    const allParts = listParts(project.id);
    const { targetWordsPerPart } = (req.body || {}) as { targetWordsPerPart?: number };

    const aiRes = await generatePartScriptAI({
      project,
      blueprint,
      part,
      allParts,
      targetWordsPerPart,
    });
    const updated = updatePart(part.id, { scriptContent: aiRes.data });
    res.json({
      part: updated,
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/parts/:partId/continue-script', async (req, res, next) => {
  try {
    const part = getPartById(req.params.partId);
    if (!part) {
      res.status(404).json({ error: 'Story part not found.' });
      return;
    }
    const project = getProjectById(part.projectId);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const { existingContent, instruction } = (req.body || {}) as {
      existingContent?: string;
      instruction?: string;
    };
    const blueprint = getBlueprint(project.id);
    const allParts = listParts(project.id);
    const previousParts = allParts.filter((p) => p.partNumber < part.partNumber);

    const aiRes = await continuePartScriptAI({
      project,
      blueprint,
      part,
      existingContent: existingContent ?? part.scriptContent,
      previousParts,
      instruction,
    });
    const updated = updatePart(part.id, { scriptContent: aiRes.data });
    res.json({
      part: updated,
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/parts/:partId/regenerate-section', async (req, res, next) => {
  try {
    const part = getPartById(req.params.partId);
    if (!part) {
      res.status(404).json({ error: 'Story part not found.' });
      return;
    }
    const project = getProjectById(part.projectId);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const { selectedText, instruction } = (req.body || {}) as {
      selectedText?: string;
      instruction?: string;
    };
    if (!selectedText || !selectedText.trim()) {
      res.status(400).json({ error: 'selectedText is required to regenerate a section.' });
      return;
    }
    const blueprint = getBlueprint(project.id);
    const aiRes = await regenerateSectionAI({
      project,
      blueprint,
      part,
      selectedText,
      instruction,
    });
    res.json({
      rewrittenText: aiRes.data,
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

// Script Audit & Improvements
app.post('/api/projects/:id/audit', async (req, res, next) => {
  try {
    const project = getProjectById(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const parts = listParts(project.id);
    const totalWords = parts.reduce((sum, p) => sum + p.wordCount, 0);
    if (parts.length === 0 || totalWords < 30) {
      res.status(400).json({
        error: 'Please write or generate at least one script part in Script Studio before running an audit.',
      });
      return;
    }
    const blueprint = getBlueprint(project.id);
    const aiRes = await auditScriptAI({ project, blueprint, parts });
    const savedAudit = saveAudit({
      projectId: project.id,
      ...aiRes.data,
    });
    res.json({
      audit: savedAudit,
      audits: listAudits(project.id),
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/projects/:id/audits/:auditId/apply-rewrite', async (req, res, next) => {
  try {
    const project = getProjectById(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const { rewriteId, partNumber, targetExcerpt, improvedHindiText, reason } = req.body as {
      rewriteId: string;
      partNumber: number;
      targetExcerpt: string;
      improvedHindiText: string;
      reason?: string;
    };
    const parts = listParts(project.id);
    const targetPart = parts.find((p) => p.partNumber === partNumber) || parts[0];
    if (!targetPart) {
      res.status(404).json({ error: 'Target story part not found.' });
      return;
    }
    const blueprint = getBlueprint(project.id);
    const aiRes = await improveScriptAI({
      project,
      blueprint,
      part: targetPart,
      targetExcerpt,
      improvedText: improvedHindiText,
      feedbackInstruction: reason || 'Apply suggested audit rewrite',
    });

    const updatedPart = updatePart(targetPart.id, {
      scriptContent: aiRes.data,
      status: 'Polished',
    });
    const updatedAudit = markRewriteApplied(req.params.auditId, rewriteId);

    res.json({
      part: updatedPart,
      audit: updatedAudit,
      audits: listAudits(project.id),
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/projects/:id/improve-part', async (req, res, next) => {
  try {
    const project = getProjectById(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Story project not found.' });
      return;
    }
    const { partId, feedbackInstruction } = req.body as {
      partId: string;
      feedbackInstruction: string;
    };
    const part = getPartById(partId);
    if (!part || part.projectId !== project.id) {
      res.status(404).json({ error: 'Story part not found.' });
      return;
    }
    const blueprint = getBlueprint(project.id);
    const aiRes = await improveScriptAI({
      project,
      blueprint,
      part,
      feedbackInstruction,
    });
    const updatedPart = updatePart(part.id, {
      scriptContent: aiRes.data,
      status: 'Polished',
    });
    res.json({
      part: updatedPart,
      project: getProjectById(project.id),
      modeUsed: aiRes.modeUsed,
    });
  } catch (err) {
    next(err);
  }
});

// Serve built frontend in production or when dist exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Toony Express API Error]:', err);
  res.status(500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Toony Express Studio API running on http://localhost:${PORT}`);
});
