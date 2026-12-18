import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  FullProjectContext,
  PublicAppSettings,
  StoryProject,
  TopicIdea,
} from '../../shared/types';
import { api } from '../api/client';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export type SaveIndicator = 'saved' | 'saving' | 'unsaved';

interface StudioContextValue {
  projects: StoryProject[];
  activeContext: FullProjectContext | null;
  pendingTopic: TopicIdea | null;
  settings: PublicAppSettings | null;
  loadingProjects: boolean;
  loadingActiveProject: boolean;
  saveIndicator: SaveIndicator;
  toasts: ToastMessage[];
  setSaveIndicator: (s: SaveIndicator) => void;
  setPendingTopic: (topic: TopicIdea | null) => void;
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  refreshProjects: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  loadProjectContext: (projectId: string) => Promise<FullProjectContext | null>;
  setActiveContext: React.Dispatch<React.SetStateAction<FullProjectContext | null>>;
  syncProjectInList: (project: StoryProject) => void;
  removeProject: (projectId: string) => Promise<void>;
}

const ACTIVE_PROJECT_KEY = 'toony_express_active_project_id';

const StudioContext = createContext<StudioContextValue | undefined>(undefined);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<StoryProject[]>([]);
  const [activeContext, setActiveContext] = useState<FullProjectContext | null>(null);
  const [pendingTopic, setPendingTopic] = useState<TopicIdea | null>(null);
  const [settings, setSettings] = useState<PublicAppSettings | null>(null);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);
  const [loadingActiveProject, setLoadingActiveProject] = useState<boolean>(false);
  const [saveIndicator, setSaveIndicator] = useState<SaveIndicator>('saved');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.getSettings();
      setSettings(res.settings);
    } catch {
      // Ignore silent settings init error
    }
  }, []);

  const loadProjectContext = useCallback(
    async (projectId: string): Promise<FullProjectContext | null> => {
      setLoadingActiveProject(true);
      try {
        const ctx = await api.getProject(projectId);
        setActiveContext(ctx);
        localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
        setProjects((prev) => {
          const exists = prev.some((p) => p.id === ctx.project.id);
          if (!exists) return [ctx.project, ...prev];
          return prev.map((p) => (p.id === ctx.project.id ? ctx.project : p));
        });
        return ctx;
      } catch (err) {
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
        notify(err instanceof Error ? err.message : 'Failed to load story project', 'error');
        return null;
      } finally {
        setLoadingActiveProject(false);
      }
    },
    [notify]
  );

  const refreshProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const res = await api.listProjects();
      setProjects(res.projects);
      const savedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
      if (savedId && res.projects.some((p) => p.id === savedId)) {
        const ctx = await api.getProject(savedId);
        setActiveContext(ctx);
      } else if (res.projects.length > 0) {
        const firstId = res.projects[0].id;
        const ctx = await api.getProject(firstId);
        setActiveContext(ctx);
        localStorage.setItem(ACTIVE_PROJECT_KEY, firstId);
      } else {
        setActiveContext(null);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load saved stories', 'error');
    } finally {
      setLoadingProjects(false);
    }
  }, [notify]);

  useEffect(() => {
    refreshProjects();
    refreshSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncProjectInList = useCallback((project: StoryProject) => {
    localStorage.setItem(ACTIVE_PROJECT_KEY, project.id);
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === project.id);
      if (!exists) return [project, ...prev];
      return prev.map((p) => (p.id === project.id ? project : p));
    });
  }, []);

  const removeProject = useCallback(
    async (projectId: string) => {
      await api.deleteProject(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (activeContext?.project.id === projectId) {
        setActiveContext(null);
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
      }
      notify('Story project permanently deleted.', 'info');
    },
    [activeContext?.project.id, notify]
  );

  return (
    <StudioContext.Provider
      value={{
        projects,
        activeContext,
        pendingTopic,
        settings,
        loadingProjects,
        loadingActiveProject,
        saveIndicator,
        toasts,
        setSaveIndicator,
        setPendingTopic,
        notify,
        dismissToast,
        refreshProjects,
        refreshSettings,
        loadProjectContext,
        setActiveContext,
        syncProjectInList,
        removeProject,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
