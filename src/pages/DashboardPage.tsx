import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  PenTool,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { StatusBadge } from '../components/common/CommonUi';
import { formatShortDate } from '../utils/scriptUtils';

const WORKFLOW_STEPS = [
  { step: 1, label: 'Configuration', route: '/configuration' },
  { step: 2, label: 'Blueprint', route: '/blueprint' },
  { step: 3, label: 'Part Planner', route: '/planner' },
  { step: 4, label: 'Script Studio', route: '/studio' },
  { step: 5, label: 'Script Audit', route: '/audit' },
  { step: 6, label: 'Final Export', route: '/export' },
];

export function DashboardPage() {
  const { projects, activeContext, loadProjectContext, loadingProjects } = useStudio();
  const navigate = useNavigate();

  const activeProject = activeContext?.project;
  const totalWords = projects.reduce((sum, p) => sum + p.totalWords, 0);
  const completedCount = projects.filter((p) => p.status === 'Completed').length;
  const auditedProjects = projects.filter((p) => p.latestAuditScore !== null);
  const avgAudit =
    auditedProjects.length > 0
      ? (
          auditedProjects.reduce((sum, p) => sum + (p.latestAuditScore || 0), 0) /
          auditedProjects.length
        ).toFixed(1)
      : '—';

  const getNextRouteForProject = (step: number) => {
    if (step <= 2) return '/blueprint';
    if (step === 3) return '/planner';
    if (step === 4) return '/studio';
    if (step === 5) return '/audit';
    return '/export';
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Studio Workspace
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            Toony Express Studio
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
            Transform a simple story idea into a structured, suspense-driven, high-retention Hindi
            animated script in one connected workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/topics"
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-dark-secondary" />
            Discover Topics
          </Link>
          <Link
            to="/configuration?new=1"
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Story
          </Link>
        </div>
      </header>

      {/* Studio Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-dark-on-surface-variant">
            <span className="font-label text-label-md">Saved Stories</span>
            <BookOpen className="w-4 h-4 text-dark-secondary" />
          </div>
          <p className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            {loadingProjects ? '...' : projects.length}
          </p>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            {completedCount} completed
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-dark-on-surface-variant">
            <span className="font-label text-label-md">Hindi Words Written</span>
            <FileText className="w-4 h-4 text-dark-primary" />
          </div>
          <p className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            {totalWords.toLocaleString()}
          </p>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Across all saved scripts
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-dark-on-surface-variant">
            <span className="font-label text-label-md">Avg Audit Score</span>
            <Award className="w-4 h-4 text-success" />
          </div>
          <p className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            {avgAudit === '—' ? '—' : `${avgAudit} / 10`}
          </p>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            {auditedProjects.length} audited projects
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-dark-on-surface-variant">
            <span className="font-label text-label-md">Target Format</span>
            <Clock className="w-4 h-4 text-dark-secondary" />
          </div>
          <p className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            20–25 min
          </p>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            3500–4500 words (65/35)
          </span>
        </div>
      </section>

      {/* Active Story Continuity Card */}
      <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 p-5 md:p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-secondary uppercase tracking-wider">
              Active Project Context
            </span>
            {activeProject ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-script text-headline-sm text-dark-on-surface">
                    {activeProject.title}
                  </h2>
                  <StatusBadge status={activeProject.status} />
                </div>
                <p className="font-body text-body-sm text-dark-on-surface-variant">
                  {activeProject.genre} · Audience {activeProject.targetAudience} ·{' '}
                  {activeProject.totalWords.toLocaleString()} words ·{' '}
                  {activeProject.completedPartsCount}/{activeProject.partsCount || 0} parts written
                </p>
              </>
            ) : (
              <>
                <h2 className="font-headline text-headline-sm text-dark-on-surface">
                  Ready to Start a New Hindi Story
                </h2>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Start from Topic Discovery or configure your own story concept to unlock the
                  connected 6-stage studio pipeline.
                </p>
              </>
            )}
          </div>

          {activeProject ? (
            <button
              type="button"
              onClick={() => navigate(getNextRouteForProject(activeProject.currentStep))}
              className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 self-start md:self-auto shrink-0 transition-colors"
            >
              <PenTool className="w-4 h-4" />
              Resume Workflow
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              to="/topics"
              className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 self-start md:self-auto shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Start From Topic Discovery
            </Link>
          )}
        </div>

        {/* Connected Pipeline Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-dark-outline-variant/40">
          {WORKFLOW_STEPS.map((item) => {
            const current = activeProject?.currentStep || 0;
            const done = activeProject ? current > item.step : false;
            const isCurrent = activeProject ? current === item.step : false;

            return (
              <Link
                key={item.route}
                to={item.route}
                className={`p-3 rounded-md border transition-colors flex flex-col gap-1 ${
                  isCurrent
                    ? 'bg-dark-primary/15 border-dark-primary/60 text-dark-primary'
                    : done
                      ? 'bg-dark-surface-container border-success/40 text-dark-on-surface'
                      : 'bg-dark-surface-container border-dark-outline-variant/40 text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase">Step {item.step}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                </div>
                <span className="font-label text-label-md">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Projects */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-sm text-dark-on-surface">
            Recent Story Projects
          </h2>
          <Link
            to="/library"
            className="font-label text-label-md text-dark-secondary hover:underline flex items-center gap-1"
          >
            View All in Library
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="p-8 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Layers className="w-5 h-5 text-dark-secondary mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <p className="font-label text-label-lg text-dark-on-surface">
                  Your Story Library is Empty
                </p>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Discover an original Hindi animated story topic or create a custom story to begin
                  building your studio catalog.
                </p>
              </div>
            </div>
            <Link
              to="/topics"
              className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container shrink-0 self-start sm:self-auto"
            >
              Generate Story Ideas
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.slice(0, 4).map((p) => (
              <article
                key={p.id}
                className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col justify-between gap-4 hover:border-dark-outline/70 transition-colors"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-dark-secondary-container/20 text-dark-secondary font-label text-label-sm">
                      {p.genre}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <h3 className="font-script text-title-lg text-dark-on-surface">{p.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-dark-on-surface-variant tabular-nums">
                    <span>Updated: {formatShortDate(p.updatedAt)}</span>
                    <span>{p.totalWords.toLocaleString()} words</span>
                    <span>
                      Audit:{' '}
                      <strong className="text-dark-on-surface">
                        {p.latestAuditScore !== null ? `${p.latestAuditScore} / 10` : 'Pending'}
                      </strong>
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-dark-outline-variant/30">
                  <button
                    type="button"
                    onClick={async () => {
                      await loadProjectContext(p.id);
                      navigate('/configuration');
                    }}
                    className="px-3 py-1.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright"
                  >
                    Configure
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await loadProjectContext(p.id);
                      navigate('/studio');
                    }}
                    className="px-3.5 py-1.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container"
                  >
                    Open Studio
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
