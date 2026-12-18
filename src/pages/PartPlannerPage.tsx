import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Layers,
  Loader2,
  PenTool,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { StoryPart } from '../../shared/types';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { ConfirmDialog, EmptyProjectState, LoadingProjectState, StatusBadge } from '../components/common/CommonUi';

type EditablePart = Partial<StoryPart> & {
  partNumber: number;
  title: string;
  mainEvents: string;
  emotionalObjective: string;
  suspenseElements: string;
  importantRevelations: string;
  endingHook: string;
  continuityNotes: string;
};

export function PartPlannerPage() {
  const {
    activeContext,
    loadingProjects,
    loadingActiveProject,
    setActiveContext,
    syncProjectInList,
    setSaveIndicator,
    notify,
  } = useStudio();
  const navigate = useNavigate();

  const project = activeContext?.project;
  const [parts, setParts] = useState<EditablePart[]>([]);
  const [partCount, setPartCount] = useState<number>(5);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  useEffect(() => {
    if (!project) {
      setParts([]);
      return;
    }
    const existing = activeContext?.parts || [];
    setParts(existing);
    if (existing.length > 0) setPartCount(existing.length);
  }, [project?.id, activeContext?.parts]);

  if (!project) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 4 · Part Planner
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            Connected Story Episodes & Continuity
          </h1>
        </header>
        {loadingProjects || loadingActiveProject ? (
          <LoadingProjectState label="Loading part planner..." />
        ) : (
          <EmptyProjectState />
        )}
      </div>
    );
  }

  const runGeneratePlan = async () => {
    setGenerating(true);
    try {
      const res = await api.generateParts(project.id, partCount);
      setParts(res.parts);
      setActiveContext((prev) =>
        prev ? { ...prev, parts: res.parts, project: res.project } : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify(
        `Generated ${res.parts.length}-part connected story plan (${res.modeUsed === 'demo' ? 'Demo Mode' : res.modeUsed.toUpperCase()}).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to generate part plan', 'error');
    } finally {
      setGenerating(false);
      setConfirmRegenerate(false);
    }
  };

  const handleGeneratePlan = () => {
    const hasWrittenDrafts = parts.some((p) => (p.wordCount || 0) > 0);
    if (hasWrittenDrafts) {
      setConfirmRegenerate(true);
      return;
    }
    void runGeneratePlan();
  };

  const handleSaveParts = async (openStudio = false, focusPartIndex = 0) => {
    if (parts.length === 0) {
      notify('Add or generate at least one story part before saving.', 'error');
      return;
    }
    setSaving(true);
    setSaveIndicator('saving');
    try {
      const normalized = parts.map((p, idx) => ({
        ...p,
        partNumber: idx + 1,
        title: p.title.trim() || `भाग ${idx + 1}`,
      }));
      const res = await api.saveParts(project.id, normalized);
      setParts(res.parts);
      setActiveContext((prev) =>
        prev ? { ...prev, parts: res.parts, project: res.project } : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify('Part plan & continuity notes saved.', 'success');
      if (openStudio) {
        const targetPart = res.parts[focusPartIndex] || res.parts[0];
        navigate(targetPart ? `/studio?part=${targetPart.partNumber}` : '/studio');
      }
    } catch (err) {
      setSaveIndicator('unsaved');
      notify(err instanceof Error ? err.message : 'Failed to save parts', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (idx: number, field: keyof EditablePart, value: string) => {
    setSaveIndicator('unsaved');
    setParts((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const addEmptyPart = () => {
    setSaveIndicator('unsaved');
    setParts((prev) => [
      ...prev,
      {
        partNumber: prev.length + 1,
        title: `भाग ${prev.length + 1}: नया अध्याय`,
        mainEvents: '',
        emotionalObjective: '',
        suspenseElements: '',
        importantRevelations: '',
        endingHook: '',
        continuityNotes: '',
      },
    ]);
  };

  const movePart = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= parts.length) return;
    setSaveIndicator('unsaved');
    const copy = [...parts];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setParts(copy.map((p, i) => ({ ...p, partNumber: i + 1 })));
  };

  const removePart = (idx: number) => {
    setSaveIndicator('unsaved');
    setParts((prev) =>
      prev.filter((_, i) => i !== idx).map((p, i) => ({ ...p, partNumber: i + 1 }))
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 4 · Part Planner
          </span>
          <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            {project.title}
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Structure the story into connected parts with clear emotional goals, suspense beats,
            ending hooks, and continuity threads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-3 py-2 rounded-md bg-dark-surface-container border border-dark-outline-variant/50">
            <span className="font-label text-label-md text-dark-on-surface-variant">Parts:</span>
            <select
              value={partCount}
              onChange={(e) => setPartCount(Number(e.target.value))}
              className="bg-transparent border-0 text-dark-on-surface font-mono text-mono-md py-0 px-1 focus:ring-0"
            >
              {[3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n} className="bg-dark-surface-container">
                  {n}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={generating}
            onClick={handleGeneratePlan}
            className="px-4 py-2.5 rounded-md bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-lg hover:opacity-90 flex items-center gap-2 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {parts.length > 0 ? 'Regenerate Part Plan' : 'Generate AI Part Plan'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveParts(false)}
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Plan
          </button>

          <button
            type="button"
            disabled={saving || parts.length === 0}
            onClick={() => handleSaveParts(true)}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-60"
          >
            Open Script Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {parts.length === 0 ? (
        <div className="p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col items-center text-center gap-4">
          <Layers className="w-10 h-10 text-dark-secondary" />
          <div className="max-w-lg flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              No Story Parts Planned Yet
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Generate a {partCount}-part narrative roadmap directly from your Story Blueprint, or
              add parts manually.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={generating}
              className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Generate {partCount}-Part Plan
            </button>
            <button
              type="button"
              onClick={addEmptyPart}
              className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Part Manually
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {parts.map((part, idx) => (
            <article
              key={part.id || idx}
              className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-dark-outline-variant/30">
                <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                  <span className="px-3 py-1 rounded-md bg-dark-primary/15 text-dark-primary font-mono text-mono-md shrink-0">
                    PART {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={part.title}
                    onChange={(e) => updateField(idx, 'title', e.target.value)}
                    placeholder="Part Title (Hindi)"
                    className="flex-1 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-title-md px-3.5 py-1.5 focus:border-dark-primary focus:ring-0"
                  />
                  {part.status && <StatusBadge status={part.status} />}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePart(idx, -1)}
                    aria-label="Move part up"
                    className="p-2 rounded-md bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === parts.length - 1}
                    onClick={() => movePart(idx, 1)}
                    aria-label="Move part down"
                    className="p-2 rounded-md bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveParts(true, idx)}
                    className="px-3 py-1.5 rounded-md bg-dark-primary/15 text-dark-primary font-label text-label-md hover:bg-dark-primary/25 flex items-center gap-1.5"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    Write Script
                  </button>
                  <button
                    type="button"
                    onClick={() => removePart(idx)}
                    aria-label="Delete part"
                    className="p-2 rounded-md text-dark-error hover:bg-dark-error-container/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-on-surface">Main Events</span>
                  <textarea
                    rows={2}
                    value={part.mainEvents}
                    onChange={(e) => updateField(idx, 'mainEvents', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-on-surface">
                    Emotional Objective
                  </span>
                  <textarea
                    rows={2}
                    value={part.emotionalObjective}
                    onChange={(e) => updateField(idx, 'emotionalObjective', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-on-surface">
                    Suspense Elements
                  </span>
                  <textarea
                    rows={2}
                    value={part.suspenseElements}
                    onChange={(e) => updateField(idx, 'suspenseElements', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-on-surface">
                    Important Revelations
                  </span>
                  <textarea
                    rows={2}
                    value={part.importantRevelations}
                    onChange={(e) => updateField(idx, 'importantRevelations', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-primary">Ending Hook</span>
                  <textarea
                    rows={2}
                    value={part.endingHook}
                    onChange={(e) => updateField(idx, 'endingHook', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-primary/40 text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-secondary">
                    Continuity Notes (Bridge to Next Part)
                  </span>
                  <textarea
                    rows={2}
                    value={part.continuityNotes}
                    onChange={(e) => updateField(idx, 'continuityNotes', e.target.value)}
                    className="rounded-md bg-dark-surface-container-lowest border border-dark-secondary/40 text-dark-on-surface font-script text-body-md px-3.5 py-2"
                  />
                </label>
              </div>
            </article>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={addEmptyPart}
              className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Another Part
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveParts(true)}
              className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2"
            >
              Save & Start Writing in Script Studio
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRegenerate}
        title="Regenerate Part Plan?"
        message="This project already has drafted script content. Matching part numbers keep their scripts, but reducing the total part count or changing beats may affect alignment. Continue?"
        confirmLabel="Regenerate Plan"
        loading={generating}
        onCancel={() => setConfirmRegenerate(false)}
        onConfirm={() => void runGeneratePlan()}
      />
    </div>
  );
}
