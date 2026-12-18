import type {
  AiProviderType,
  FullProjectContext,
  PublicAppSettings,
  ScriptAudit,
  StoryBlueprint,
  StoryPart,
  StoryProject,
  TopicIdea,
  UpdateSettingsPayload,
} from '../../shared/types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Settings
  getSettings: () => request<{ settings: PublicAppSettings }>('/api/settings'),
  updateSettings: (payload: UpdateSettingsPayload) =>
    request<{ settings: PublicAppSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  testAiConnection: () =>
    request<{ ok: boolean; mode: AiProviderType; message: string }>('/api/settings/test-ai', {
      method: 'POST',
    }),

  // Topics
  listTopics: () => request<{ topics: TopicIdea[] }>('/api/topics'),
  generateTopics: (params: { category?: string; keyword?: string; count?: number }) =>
    request<{ topics: TopicIdea[]; modeUsed: AiProviderType }>('/api/topics/generate', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  createCustomTopic: (payload: {
    title: string;
    description: string;
    category: string;
    hookPreview?: string;
  }) =>
    request<{ topic: TopicIdea }>('/api/topics/custom', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Projects
  listProjects: () => request<{ projects: StoryProject[] }>('/api/projects'),
  getProject: (id: string) => request<FullProjectContext>(`/api/projects/${id}`),
  createProject: (payload: Partial<StoryProject> & { title: string }) =>
    request<FullProjectContext>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProject: (id: string, payload: Partial<StoryProject>) =>
    request<FullProjectContext>(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/projects/${id}`, {
      method: 'DELETE',
    }),

  // Blueprint
  generateBlueprint: (projectId: string) =>
    request<{ blueprint: StoryBlueprint; project: StoryProject; modeUsed: AiProviderType }>(
      `/api/projects/${projectId}/blueprint/generate`,
      { method: 'POST' }
    ),
  saveBlueprint: (projectId: string, blueprint: Omit<StoryBlueprint, 'projectId' | 'updatedAt'>) =>
    request<{ blueprint: StoryBlueprint; project: StoryProject }>(
      `/api/projects/${projectId}/blueprint`,
      {
        method: 'PUT',
        body: JSON.stringify(blueprint),
      }
    ),

  // Part Planner
  generateParts: (projectId: string, partCount = 5) =>
    request<{ parts: StoryPart[]; project: StoryProject; modeUsed: AiProviderType }>(
      `/api/projects/${projectId}/parts/generate`,
      {
        method: 'POST',
        body: JSON.stringify({ partCount }),
      }
    ),
  saveParts: (
    projectId: string,
    parts: Array<Partial<StoryPart> & { title: string; partNumber: number }>
  ) =>
    request<{ parts: StoryPart[]; project: StoryProject }>(`/api/projects/${projectId}/parts`, {
      method: 'PUT',
      body: JSON.stringify({ parts }),
    }),

  // Script Studio
  updatePart: (partId: string, patch: Partial<StoryPart>) =>
    request<{ part: StoryPart; project: StoryProject }>(`/api/parts/${partId}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  generatePartScript: (partId: string, targetWordsPerPart?: number) =>
    request<{ part: StoryPart; project: StoryProject; modeUsed: AiProviderType }>(
      `/api/parts/${partId}/generate-script`,
      {
        method: 'POST',
        body: JSON.stringify({ targetWordsPerPart }),
      }
    ),
  continuePartScript: (partId: string, existingContent: string, instruction?: string) =>
    request<{ part: StoryPart; project: StoryProject; modeUsed: AiProviderType }>(
      `/api/parts/${partId}/continue-script`,
      {
        method: 'POST',
        body: JSON.stringify({ existingContent, instruction }),
      }
    ),
  regenerateSection: (partId: string, selectedText: string, instruction?: string) =>
    request<{ rewrittenText: string; modeUsed: AiProviderType }>(
      `/api/parts/${partId}/regenerate-section`,
      {
        method: 'POST',
        body: JSON.stringify({ selectedText, instruction }),
      }
    ),

  // Script Audit
  runAudit: (projectId: string) =>
    request<{
      audit: ScriptAudit;
      audits: ScriptAudit[];
      project: StoryProject;
      modeUsed: AiProviderType;
    }>(`/api/projects/${projectId}/audit`, { method: 'POST' }),
  applyRewrite: (
    projectId: string,
    auditId: string,
    payload: {
      rewriteId: string;
      partNumber: number;
      targetExcerpt: string;
      improvedHindiText: string;
      reason?: string;
    }
  ) =>
    request<{
      part: StoryPart;
      audit: ScriptAudit;
      audits: ScriptAudit[];
      project: StoryProject;
      modeUsed: AiProviderType;
    }>(`/api/projects/${projectId}/audits/${auditId}/apply-rewrite`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  improvePartWithFeedback: (
    projectId: string,
    payload: { partId: string; feedbackInstruction: string }
  ) =>
    request<{ part: StoryPart; project: StoryProject; modeUsed: AiProviderType }>(
      `/api/projects/${projectId}/improve-part`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
};
