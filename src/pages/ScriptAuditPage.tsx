import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  Lightbulb,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { EmptyProjectState, LoadingProjectState, ScoreBar } from '../components/common/CommonUi';
import { formatShortDate } from '../utils/scriptUtils';

const SCORE_LABELS: Array<{ key: keyof import('../../shared/types').AuditScores; label: string }> = [
  { key: 'openingHook', label: '1. Opening Hook' },
  { key: 'audienceRetention', label: '2. Audience Retention' },
  { key: 'emotionalConnection', label: '3. Emotional Connection' },
  { key: 'suspense', label: '4. Suspense' },
  { key: 'storyOriginality', label: '5. Story Originality' },
  { key: 'characterDevelopment', label: '6. Character Development' },
  { key: 'dialogueQuality', label: '7. Dialogue Quality' },
  { key: 'logicalConsistency', label: '8. Logical Consistency' },
  { key: 'pacing', label: '9. Pacing' },
  { key: 'climax', label: '10. Climax' },
  { key: 'ending', label: '11. Ending' },
  { key: 'overallQuality', label: '12. Overall Quality' },
];

export function ScriptAuditPage() {
  const {
    activeContext,
    loadingProjects,
    loadingActiveProject,
    setActiveContext,
    syncProjectInList,
    notify,
  } = useStudio();
  const navigate = useNavigate();

  const [auditing, setAuditing] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [improvingPartNum, setImprovingPartNum] = useState<number | null>(null);
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);

  const project = activeContext?.project;
  const parts = activeContext?.parts || [];
  const audits = activeContext?.audits || [];
  const latestAudit =
    (selectedAuditId ? audits.find((a) => a.id === selectedAuditId) : null) || audits[0] || null;

  if (!project) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 6 · Script Audit
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            12-Point Retention & Quality Audit
          </h1>
        </header>
        {loadingProjects || loadingActiveProject ? (
          <LoadingProjectState label="Loading script audit..." />
        ) : (
          <EmptyProjectState />
        )}
      </div>
    );
  }

  const handleRunAudit = async () => {
    setAuditing(true);
    try {
      const res = await api.runAudit(project.id);
      setSelectedAuditId(res.audit.id);
      setActiveContext((prev) =>
        prev ? { ...prev, audits: res.audits, project: res.project } : prev
      );
      syncProjectInList(res.project);
      notify(
        `Script audit completed: ${res.audit.overallScore.toFixed(1)} / 10 (${res.modeUsed === 'demo' ? 'Demo Mode' : res.modeUsed.toUpperCase()}).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Script audit failed', 'error');
    } finally {
      setAuditing(false);
    }
  };

  const handleApplyRewrite = async (rewriteId: string) => {
    if (!latestAudit) return;
    const rw = latestAudit.suggestedRewrites.find((r) => r.id === rewriteId);
    if (!rw) return;

    setApplyingId(rewriteId);
    try {
      const res = await api.applyRewrite(project.id, latestAudit.id, {
        rewriteId: rw.id,
        partNumber: rw.partNumber,
        targetExcerpt: rw.targetExcerpt,
        improvedHindiText: rw.improvedHindiText,
        reason: rw.reason,
      });
      setActiveContext((prev) =>
        prev
          ? {
              ...prev,
              project: res.project,
              audits: res.audits,
              parts: prev.parts.map((p) => (p.id === res.part.id ? res.part : p)),
            }
          : prev
      );
      syncProjectInList(res.project);
      notify(`Applied suggested rewrite to Part ${rw.partNumber}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to apply rewrite', 'error');
    } finally {
      setApplyingId(null);
    }
  };

  const handleImprovePart = async (partNumber: number, feedbackInstruction: string) => {
    const targetPart = parts.find((p) => p.partNumber === partNumber) || parts[0];
    if (!targetPart) return;
    setImprovingPartNum(partNumber);
    try {
      const res = await api.improvePartWithFeedback(project.id, {
        partId: targetPart.id,
        feedbackInstruction,
      });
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
      notify(`Improved Part ${targetPart.partNumber} based on audit suggestion.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to improve part', 'error');
    } finally {
      setImprovingPartNum(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 6 · Script Audit
          </span>
          <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            {project.title}
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Evaluate hook strength, retention, emotion, suspense, dialogue quality, and logical
            continuity across {project.totalWords.toLocaleString()} written words.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={auditing || project.totalWords < 30}
            onClick={handleRunAudit}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-50"
          >
            {auditing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckSquare className="w-4 h-4" />
            )}
            {latestAudit ? 'Re-Run 12-Point Audit' : 'Run 12-Point Script Audit'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/export')}
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2"
          >
            Final Export
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {project.totalWords < 30 ? (
        <div className="p-8 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col items-center text-center gap-4">
          <AlertCircle className="w-10 h-10 text-warning" />
          <div className="max-w-md flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Write Script Parts Before Auditing
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Generate or write at least one script part in Script Studio so the AI evaluator can
              score pacing, dialogue, hook, and continuity.
            </p>
          </div>
          <Link
            to="/studio"
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg"
          >
            Open Script Studio
          </Link>
        </div>
      ) : !latestAudit ? (
        <div className="p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col items-center text-center gap-4">
          <Award className="w-10 h-10 text-dark-secondary" />
          <div className="max-w-lg flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Ready for Quality Evaluation
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Your script currently has {project.totalWords.toLocaleString()} words across{' '}
              {parts.length} parts. Run a comprehensive 12-dimension audit to receive scores,
              weakness analysis, and one-click Hindi rewrites.
            </p>
          </div>
          <button
            type="button"
            disabled={auditing}
            onClick={handleRunAudit}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg flex items-center gap-2"
          >
            {auditing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Run 12-Point Script Audit
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Audit History Switcher (if multiple audits) */}
          {audits.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-label text-label-sm text-dark-on-surface-variant shrink-0">
                Audit History:
              </span>
              {audits.map((a, idx) => {
                const active = a.id === latestAudit.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAuditId(a.id)}
                    className={`px-3 py-1.5 rounded-md border text-body-sm font-mono shrink-0 transition-colors ${
                      active
                        ? 'bg-dark-primary/15 border-dark-primary text-dark-primary'
                        : 'bg-dark-surface-container-low border-dark-outline-variant/50 text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    #{audits.length - idx} · {a.overallScore.toFixed(1)}/10 ({formatShortDate(a.createdAt)})
                  </button>
                );
              })}
            </div>
          )}

          {/* Overall Score Hero */}
          <section className="p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <span className="font-label text-label-md text-dark-secondary uppercase tracking-wider">
                  Overall Audit Score
                </span>
                <span className="font-mono text-[12px] text-dark-on-surface-variant">
                  {formatShortDate(latestAudit.createdAt)}
                </span>
              </div>
              <p className="font-script text-body-lg text-dark-on-surface leading-relaxed">
                {latestAudit.summary}
              </p>
            </div>
            <div className="p-5 rounded-lg bg-dark-surface-container border border-dark-primary/40 flex flex-col items-center justify-center shrink-0 min-w-[160px]">
              <span className="font-display text-display-lg text-dark-primary tabular-nums leading-none">
                {latestAudit.overallScore.toFixed(1)}
              </span>
              <span className="font-label text-label-md text-dark-on-surface-variant mt-1">
                out of 10.0
              </span>
            </div>
          </section>

          {/* 12 Individual Score Bars */}
          <section className="flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              12-Criteria Breakdown
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SCORE_LABELS.map((item) => (
                <ScoreBar
                  key={item.key}
                  label={item.label}
                  score={latestAudit.scores[item.key] ?? 0}
                />
              ))}
            </div>
          </section>

          {/* Weaknesses & Detailed Suggestions */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-warning" />
                <h2 className="font-headline text-headline-sm text-dark-on-surface">
                  Identified Weaknesses
                </h2>
              </div>
              {latestAudit.weaknesses.length === 0 ? (
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  No major structural weaknesses detected.
                </p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {latestAudit.weaknesses.map((w, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-md bg-dark-surface-container border border-warning/30 font-script text-body-md text-dark-on-surface"
                    >
                      {w}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-dark-secondary" />
                <h2 className="font-headline text-headline-sm text-dark-on-surface">
                  Actionable Improvement Suggestions
                </h2>
              </div>
              <div className="flex flex-col gap-3">
                {latestAudit.suggestions.map((sg) => (
                  <div
                    key={sg.id}
                    className="p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-dark-secondary">
                        {sg.criterion} · Part {sg.partNumber}
                      </span>
                      <button
                        type="button"
                        disabled={improvingPartNum === sg.partNumber}
                        onClick={() =>
                          handleImprovePart(sg.partNumber, `${sg.issue} — ${sg.suggestion}`)
                        }
                        className="px-2.5 py-1 rounded-sm bg-dark-primary/15 text-dark-primary font-label text-label-sm hover:bg-dark-primary/25 flex items-center gap-1"
                      >
                        {improvingPartNum === sg.partNumber ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Wand2 className="w-3 h-3" />
                        )}
                        Improve Part {sg.partNumber}
                      </button>
                    </div>
                    <p className="font-script text-body-sm text-dark-on-surface-variant">
                      {sg.issue}
                    </p>
                    <p className="font-script text-body-md text-dark-on-surface">{sg.suggestion}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Suggested Rewrites */}
          <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Suggested Hindi Rewrites
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {latestAudit.suggestedRewrites.map((rw) => (
                <article
                  key={rw.id}
                  className="p-4 rounded-md bg-dark-surface-container border border-dark-outline-variant/50 flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-md text-dark-primary">
                        Target: Part {rw.partNumber}
                      </span>
                      {rw.applied && (
                        <span className="flex items-center gap-1 text-success font-label text-label-sm">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                        </span>
                      )}
                    </div>
                    <p className="font-script text-body-sm text-dark-on-surface-variant">
                      <strong>Reason:</strong> {rw.reason}
                    </p>
                    {rw.targetExcerpt && (
                      <div className="p-2.5 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/40">
                        <span className="font-label text-[11px] text-dark-outline uppercase block mb-1">
                          Original / Target Cue
                        </span>
                        <p className="font-script text-body-sm text-dark-on-surface-variant">
                          {rw.targetExcerpt}
                        </p>
                      </div>
                    )}
                    <div className="p-3 rounded-sm bg-dark-surface-container-lowest border border-success/30">
                      <span className="font-label text-[11px] text-success uppercase block mb-1">
                        Suggested Hindi Rewrite
                      </span>
                      <pre className="whitespace-pre-wrap font-script text-body-md text-dark-on-surface">
                        {rw.improvedHindiText}
                      </pre>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-dark-outline-variant/30">
                    <Link
                      to={`/studio?part=${rw.partNumber}`}
                      className="font-label text-label-sm text-dark-secondary hover:underline"
                    >
                      Open Part {rw.partNumber} in Studio →
                    </Link>
                    <button
                      type="button"
                      disabled={rw.applied || applyingId === rw.id}
                      onClick={() => handleApplyRewrite(rw.id)}
                      className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-50"
                    >
                      {applyingId === rw.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      {rw.applied ? 'Applied to Script' : 'Apply Improvement to Script'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
