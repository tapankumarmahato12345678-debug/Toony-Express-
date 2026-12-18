import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { EmptyProjectState, LoadingProjectState, StatusBadge } from '../components/common/CommonUi';
import { analyzeScriptClient } from '../utils/scriptUtils';

export function ScriptStudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    activeContext,
    loadingProjects,
    loadingActiveProject,
    settings,
    setActiveContext,
    syncProjectInList,
    setSaveIndicator,
    notify,
  } = useStudio();
  const navigate = useNavigate();

  const project = activeContext?.project;
  const parts = activeContext?.parts || [];
  const blueprint = activeContext?.blueprint;

  const requestedPartNum = Number(searchParams.get('part') || 1);
  const [selectedPartNum, setSelectedPartNum] = useState<number>(requestedPartNum || 1);
  const [draftText, setDraftText] = useState('');
  const [instruction, setInstruction] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [showContextPanel, setShowContextPanel] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [generatingAllProgress, setGeneratingAllProgress] = useState<string | null>(null);
  const [continuing, setContinuing] = useState(false);
  const [regeneratingSelection, setRegeneratingSelection] = useState(false);
  const [saving, setSaving] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastSavedTextRef = useRef<string>('');
  const draftTextRef = useRef<string>('');
  const activePartIdRef = useRef<string | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  draftTextRef.current = draftText;

  const activePart = useMemo(
    () => parts.find((p) => p.partNumber === selectedPartNum) || parts[0] || null,
    [parts, selectedPartNum]
  );

  activePartIdRef.current = activePart?.id || null;

  const prevPart = useMemo(
    () => (activePart ? parts.find((p) => p.partNumber === activePart.partNumber - 1) : undefined),
    [parts, activePart]
  );

  const nextPart = useMemo(
    () => (activePart ? parts.find((p) => p.partNumber === activePart.partNumber + 1) : undefined),
    [parts, activePart]
  );

  useEffect(() => {
    if (requestedPartNum && parts.some((p) => p.partNumber === requestedPartNum)) {
      setSelectedPartNum(requestedPartNum);
    }
  }, [requestedPartNum, parts]);

  useEffect(() => {
    if (activePart) {
      setDraftText(activePart.scriptContent || '');
      lastSavedTextRef.current = activePart.scriptContent || '';
      setSelectedText('');
    }
  }, [activePart?.id]);

  // Flush pending auto-save on unmount so no typed edits are lost on navigation
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
      const partId = activePartIdRef.current;
      const latestText = draftTextRef.current;
      if (partId && latestText !== lastSavedTextRef.current) {
        api
          .updatePart(partId, { scriptContent: latestText })
          .then((res) => {
            setActiveContext((prev) =>
              prev
                ? {
                    ...prev,
                    project: res.project,
                    parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
                  }
                : prev
            );
            syncProjectInList(res.project);
            setSaveIndicator('saved');
          })
          .catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-save when draftText diverges from lastSavedTextRef
  useEffect(() => {
    if (!activePart || !project) return;
    if (draftText === lastSavedTextRef.current) return;

    setSaveIndicator('unsaved');
    if (settings && !settings.autoSaveEnabled) return;

    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = window.setTimeout(async () => {
      try {
        setSaveIndicator('saving');
        const res = await api.updatePart(activePart.id, { scriptContent: draftText });
        lastSavedTextRef.current = draftText;
        setActiveContext((prev) =>
          prev
            ? {
                ...prev,
                project: res.project,
                parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
              }
            : prev
        );
        syncProjectInList(res.project);
        setSaveIndicator('saved');
      } catch {
        setSaveIndicator('unsaved');
      }
    }, 1400);

    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    };
  }, [draftText, activePart?.id, project?.id, settings?.autoSaveEnabled]);

  const liveMetrics = useMemo(() => analyzeScriptClient(draftText), [draftText]);

  const totalStoryWords = useMemo(() => {
    if (!activePart) return 0;
    return parts.reduce(
      (sum, p) => sum + (p.id === activePart.id ? liveMetrics.wordCount : p.wordCount),
      0
    );
  }, [parts, activePart, liveMetrics.wordCount]);

  const totalEstimatedMins = useMemo(() => Number((totalStoryWords / 165).toFixed(1)), [totalStoryWords]);

  if (!project) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 5 · Script Studio
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            Hindi Devanagari Script Workspace
          </h1>
        </header>
        {loadingProjects || loadingActiveProject ? (
          <LoadingProjectState label="Loading script studio..." />
        ) : (
          <EmptyProjectState />
        )}
      </div>
    );
  }

  if (parts.length === 0 || !activePart) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 5 · Script Studio
          </span>
          <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            {project.title}
          </h1>
        </header>
        <div className="p-8 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col items-center text-center gap-4">
          <Layers className="w-10 h-10 text-dark-secondary" />
          <div className="max-w-md flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Plan Story Parts First
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Create your part-by-part roadmap in Part Planner so Script Studio can maintain
              character and plot continuity across every scene.
            </p>
          </div>
          <Link
            to="/planner"
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container"
          >
            Go to Part Planner
          </Link>
        </div>
      </div>
    );
  }

  const flushCurrentPartIfDirty = async () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (!activePart || draftText === lastSavedTextRef.current) return;
    try {
      setSaveIndicator('saving');
      const res = await api.updatePart(activePart.id, { scriptContent: draftText });
      lastSavedTextRef.current = draftText;
      setActiveContext((prev) =>
        prev
          ? {
              ...prev,
              project: res.project,
              parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
            }
          : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
    } catch {
      setSaveIndicator('unsaved');
    }
  };

  const handleSwitchPart = async (partNumber: number) => {
    if (partNumber === activePart.partNumber) return;
    await flushCurrentPartIfDirty();
    setSelectedPartNum(partNumber);
    setSearchParams({ part: String(partNumber) });
  };

  const handleGenerateRemainingParts = async () => {
    const remaining = parts.filter((p) => p.wordCount < 150);
    if (remaining.length === 0) {
      notify('All parts already have drafted scripts.', 'info');
      return;
    }
    await flushCurrentPartIfDirty();
    setGenerating(true);
    try {
      const targetPerPart = Math.round(4000 / Math.max(parts.length, 4));
      for (let i = 0; i < remaining.length; i += 1) {
        const targetPart = remaining[i];
        setGeneratingAllProgress(`Part ${targetPart.partNumber} (${i + 1}/${remaining.length})`);
        const res = await api.generatePartScript(targetPart.id, targetPerPart);
        if (targetPart.id === activePart.id) {
          setDraftText(res.part.scriptContent);
          lastSavedTextRef.current = res.part.scriptContent;
        }
        setActiveContext((prev) =>
          prev
            ? {
                ...prev,
                project: res.project,
                parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
              }
            : prev
        );
        syncProjectInList(res.project);
      }
      setSaveIndicator('saved');
      notify(`Generated ${remaining.length} script part(s) with full continuity!`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Batch script generation failed', 'error');
    } finally {
      setGenerating(false);
      setGeneratingAllProgress(null);
    }
  };

  const handleManualSave = async () => {
    setSaving(true);
    setSaveIndicator('saving');
    try {
      const res = await api.updatePart(activePart.id, { scriptContent: draftText });
      lastSavedTextRef.current = draftText;
      setActiveContext((prev) =>
        prev
          ? {
              ...prev,
              project: res.project,
              parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
            }
          : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify(`Part ${activePart.partNumber} script saved.`, 'success');
    } catch (err) {
      setSaveIndicator('unsaved');
      notify(err instanceof Error ? err.message : 'Failed to save draft', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePartScript = async () => {
    setGenerating(true);
    try {
      const targetPerPart = Math.round(4000 / Math.max(parts.length, 4));
      const res = await api.generatePartScript(activePart.id, targetPerPart);
      setDraftText(res.part.scriptContent);
      lastSavedTextRef.current = res.part.scriptContent;
      setActiveContext((prev) =>
        prev
          ? {
              ...prev,
              project: res.project,
              parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
            }
          : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify(
        `Generated Part ${activePart.partNumber} (${res.part.wordCount} words, ${res.modeUsed === 'demo' ? 'Demo Mode' : res.modeUsed.toUpperCase()}).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Script generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleContinueScript = async () => {
    setContinuing(true);
    try {
      const res = await api.continuePartScript(activePart.id, draftText, instruction);
      setDraftText(res.part.scriptContent);
      lastSavedTextRef.current = res.part.scriptContent;
      setActiveContext((prev) =>
        prev
          ? {
              ...prev,
              project: res.project,
              parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
            }
          : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      setInstruction('');
      notify('Continued script seamlessly with story continuity.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not continue script', 'error');
    } finally {
      setContinuing(false);
    }
  };

  const captureTextareaSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (end > start) {
      setSelectedText(draftText.slice(start, end));
    }
  };

  const handleRegenerateSelection = async () => {
    if (!selectedText.trim()) {
      notify('Highlight a passage in the script editor first to regenerate it.', 'info');
      return;
    }
    setRegeneratingSelection(true);
    try {
      const res = await api.regenerateSection(activePart.id, selectedText, instruction);
      const updated = draftText.includes(selectedText)
        ? draftText.replace(selectedText, res.rewrittenText)
        : `${draftText}\n\n${res.rewrittenText}`;
      setDraftText(updated);
      setSelectedText('');
      notify('Selected section rewritten. Auto-saving draft...', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to regenerate selection', 'error');
    } finally {
      setRegeneratingSelection(false);
    }
  };

  const insertDialogueBlock = (charName: string) => {
    const el = textareaRef.current;
    const snippet = `\n${charName}\nसंवाद यहाँ लिखें...\n`;
    if (!el) {
      setDraftText((prev) => `${prev}${snippet}`);
      return;
    }
    const pos = el.selectionStart ?? draftText.length;
    const next = draftText.slice(0, pos) + snippet + draftText.slice(pos);
    setDraftText(next);
    setTimeout(() => {
      el.focus();
    }, 0);
  };

  const wordTargetMin = settings?.defaultWordTargetMin || 3500;
  const wordTargetMax = settings?.defaultWordTargetMax || 4500;
  const progressPct = Math.min(100, Math.round((totalStoryWords / wordTargetMax) * 100));
  const hasUnwrittenParts = parts.some((p) => p.wordCount < 150);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 5 · Script Studio
          </span>
          <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            {project.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-body-sm text-dark-on-surface-variant tabular-nums">
            <span>
              Total Words:{' '}
              <strong className="text-dark-primary">
                {totalStoryWords.toLocaleString()}
              </strong>{' '}
              / {wordTargetMin}–{wordTargetMax}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-dark-secondary" />
              Est. Duration: <strong className="text-dark-on-surface">{totalEstimatedMins} min</strong>
            </span>
            <span>·</span>
            <span>
              Part {activePart.partNumber}:{' '}
              <strong className="text-dark-on-surface">
                {liveMetrics.narrationRatio}% Narration / {liveMetrics.dialogueRatio}% Dialogue
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowContextPanel((s) => !s)}
            className="px-3.5 py-2 rounded-md bg-dark-surface-container text-dark-on-surface font-label text-label-md border border-dark-outline-variant/50 hover:bg-dark-surface-bright flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4 text-dark-secondary" />
            {showContextPanel ? 'Hide Continuity' : 'Show Continuity'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleManualSave}
            className="px-3.5 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => navigate('/audit')}
            className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container flex items-center gap-1.5"
          >
            <CheckSquare className="w-4 h-4" />
            Run Script Audit
          </button>

          {hasUnwrittenParts && (
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateRemainingParts}
              className="px-3.5 py-2 rounded-md bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-md hover:opacity-90 flex items-center gap-1.5 disabled:opacity-60"
            >
              {generatingAllProgress ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {generatingAllProgress
                ? `Generating ${generatingAllProgress}...`
                : 'Generate All Remaining Parts'}
            </button>
          )}
        </div>
      </header>

      {/* Story Length Progress Bar */}
      <div className="p-3.5 rounded-md bg-dark-surface-container-low border border-dark-outline-variant/50 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
          <span className="font-label text-label-md text-dark-on-surface">
            Full Script Target Progress (Hindi Devanagari · 65% Narration / 35% Dialogue)
          </span>
          <span className="font-mono text-mono-md text-dark-secondary tabular-nums">
            {totalStoryWords} / {wordTargetMax} words ({progressPct}%)
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              totalStoryWords >= wordTargetMin ? 'bg-success' : 'bg-dark-primary'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Part Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {parts.map((p) => {
          const isCurrent = p.partNumber === activePart.partNumber;
          const words = isCurrent ? liveMetrics.wordCount : p.wordCount;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => void handleSwitchPart(p.partNumber)}
              className={`px-3.5 py-2 rounded-md border text-left shrink-0 transition-colors flex items-center gap-2 ${
                isCurrent
                  ? 'bg-dark-primary/15 border-dark-primary text-dark-primary'
                  : 'bg-dark-surface-container-low border-dark-outline-variant/50 text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              <span className="font-mono text-[12px] font-semibold">P{p.partNumber}</span>
              <span className="font-script text-body-sm max-w-[140px] truncate">{p.title}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">({words}w)</span>
            </button>
          );
        })}
      </div>

      {/* Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Script Editor */}
        <div
          className={`${showContextPanel ? 'xl:col-span-8' : 'xl:col-span-12'} flex flex-col gap-4`}
        >
          {/* AI Action Bar */}
          <div className="p-4 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-mono-md text-dark-primary">
                  PART {activePart.partNumber}
                </span>
                <h2 className="font-script text-title-md text-dark-on-surface">
                  {activePart.title}
                </h2>
                <StatusBadge status={activePart.status} />
              </div>
              <span className="font-mono text-body-sm text-dark-on-surface-variant tabular-nums">
                {liveMetrics.wordCount} words · ~{liveMetrics.estimatedMinutes} min
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Optional AI direction (e.g. अधिक सस्पेंस जोड़ें / संवाद और भावुक बनाएं)..."
                className="flex-1 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-sm px-3.5 py-2 focus:border-dark-primary focus:ring-0"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGeneratePartScript}
                  className="px-3.5 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container flex items-center gap-1.5 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {draftText.trim() ? 'Regenerate Part' : 'Generate Part Script'}
                </button>

                <button
                  type="button"
                  disabled={continuing}
                  onClick={handleContinueScript}
                  className="px-3.5 py-2 rounded-md bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-md hover:opacity-90 flex items-center gap-1.5 disabled:opacity-60"
                >
                  {continuing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4" />
                  )}
                  Continue Writing
                </button>

                <button
                  type="button"
                  disabled={regeneratingSelection || !selectedText.trim()}
                  onClick={handleRegenerateSelection}
                  title="Select text inside editor below to rewrite only that passage"
                  className="px-3.5 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-1.5 disabled:opacity-40"
                >
                  {regeneratingSelection ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Regenerate Selected
                </button>
              </div>
            </div>

            {/* Quick Character Dialogue Insert Chips */}
            {blueprint && blueprint.characters.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-dark-outline-variant/30">
                <span className="font-label text-label-sm text-dark-on-surface-variant mr-1">
                  Insert Dialogue Line:
                </span>
                {blueprint.characters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => insertDialogueBlock(c.name)}
                    className="px-2.5 py-1 rounded-full bg-dark-surface-container text-dark-secondary font-script text-body-sm border border-dark-outline-variant/40 hover:border-dark-secondary/60"
                  >
                    + {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Devanagari Script Textarea */}
          <div className="rounded-lg bg-dark-surface-container-lowest border border-dark-outline-variant/70 overflow-hidden flex flex-col">
            <textarea
              ref={textareaRef}
              rows={22}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onMouseUp={captureTextareaSelection}
              onKeyUp={captureTextareaSelection}
              placeholder={`भाग ${activePart.partNumber} की हिंदी स्क्रिप्ट यहाँ लिखें या ऊपर 'Generate Part Script' दबाएं...\n\nफॉर्मेट नियम:\nनैरेशन दृश्य के अनुसार लगभग 65% रखें।\n\nपात्र का नाम\nउसके ठीक नीचे पात्र का संवाद लिखें।`}
              className="w-full min-h-[480px] p-5 md:p-6 bg-transparent border-0 text-dark-on-surface font-script text-script-lg leading-[1.9] focus:ring-0 resize-y"
            />
            <div className="px-4 py-2.5 bg-dark-surface-container-low border-t border-dark-outline-variant/40 flex flex-wrap items-center justify-between gap-2 text-body-sm text-dark-on-surface-variant">
              <span>
                {selectedText.trim()
                  ? `Selected ${selectedText.trim().split(/\s+/).length} words ready for AI rewrite`
                  : 'Tip: Highlight any paragraph above to regenerate just that section.'}
              </span>
              <div className="flex items-center gap-3">
                {prevPart && (
                  <button
                    type="button"
                    onClick={() => void handleSwitchPart(prevPart.partNumber)}
                    className="flex items-center gap-1 text-dark-secondary hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Part {prevPart.partNumber}
                  </button>
                )}
                {nextPart && (
                  <button
                    type="button"
                    onClick={() => void handleSwitchPart(nextPart.partNumber)}
                    className="flex items-center gap-1 text-dark-primary hover:underline"
                  >
                    Part {nextPart.partNumber}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Continuity & Context Panel */}
        {showContextPanel && (
          <aside className="xl:col-span-4 flex flex-col gap-4">
            {/* Current Part Plan */}
            <div className="p-4 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
              <h3 className="font-title text-title-md text-dark-primary">
                Part {activePart.partNumber} Beat Sheet
              </h3>
              <div className="flex flex-col gap-2 text-body-sm font-script">
                <div>
                  <span className="font-label text-label-sm text-dark-secondary uppercase block">
                    Main Events
                  </span>
                  <p className="text-dark-on-surface">{activePart.mainEvents || '—'}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-dark-secondary uppercase block">
                    Emotional Goal
                  </span>
                  <p className="text-dark-on-surface-variant">
                    {activePart.emotionalObjective || '—'}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-dark-secondary uppercase block">
                    Suspense & Revelations
                  </span>
                  <p className="text-dark-on-surface-variant">
                    {activePart.suspenseElements} {activePart.importantRevelations}
                  </p>
                </div>
                <div className="p-2.5 rounded-md bg-dark-surface-container border border-dark-primary/30">
                  <span className="font-label text-label-sm text-dark-primary uppercase block">
                    Target Ending Hook
                  </span>
                  <p className="text-dark-on-surface mt-0.5">{activePart.endingHook || '—'}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-dark-secondary uppercase block">
                    Continuity Notes
                  </span>
                  <p className="text-dark-on-surface-variant">
                    {activePart.continuityNotes || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Previous & Next Part Bridge */}
            <div className="p-4 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
              <h3 className="font-title text-title-md text-dark-on-surface">
                Previous & Next Continuity
              </h3>
              {prevPart ? (
                <div className="p-3 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-dark-secondary">
                    Previous: Part {prevPart.partNumber} — {prevPart.title}
                  </span>
                  <p className="font-script text-body-sm text-dark-on-surface-variant">
                    Hook: {prevPart.endingHook}
                  </p>
                  {prevPart.scriptContent && (
                    <p className="font-script text-[12px] text-dark-outline mt-1 line-clamp-3">
                      ...{prevPart.scriptContent.slice(-220)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="font-body text-body-sm text-dark-on-surface-variant">
                  This is Part 1 — focus on a gripping opening hook in the first 15 seconds.
                </p>
              )}

              {nextPart ? (
                <div className="p-3 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-dark-primary">
                    Up Next: Part {nextPart.partNumber} — {nextPart.title}
                  </span>
                  <p className="font-script text-body-sm text-dark-on-surface-variant">
                    Lead into: {nextPart.mainEvents}
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-md bg-dark-surface-container border border-success/30 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-success">Final Part</span>
                  <p className="font-script text-body-sm text-dark-on-surface-variant">
                    Moral Resolution: {blueprint?.moralEnding || project.moralMessage || 'Meaningful emotional ending'}
                  </p>
                </div>
              )}
            </div>

            {/* Active Characters Reference */}
            {blueprint && blueprint.characters.length > 0 && (
              <div className="p-4 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-dark-secondary" />
                  <h3 className="font-title text-title-md text-dark-on-surface">
                    Character Voices
                  </h3>
                </div>
                <div className="flex flex-col gap-2">
                  {blueprint.characters.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-script font-semibold text-body-md text-dark-on-surface">
                          {c.name}
                        </span>
                        <span className="font-label text-[11px] text-dark-secondary">{c.role}</span>
                      </div>
                      <p className="font-script text-[12px] text-dark-on-surface-variant mt-0.5">
                        {c.personality}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
