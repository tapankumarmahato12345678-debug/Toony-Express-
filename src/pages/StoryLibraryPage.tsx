import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import type { StoryProject } from '../../shared/types';
import { useStudio } from '../context/StudioContext';
import { ConfirmDialog, StatusBadge } from '../components/common/CommonUi';
import { formatShortDate, GENRE_OPTIONS } from '../utils/scriptUtils';

export function StoryLibraryPage() {
  const { projects, loadProjectContext, removeProject, loadingProjects } = useStudio();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pendingDelete, setPendingDelete] = useState<StoryProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((s) => {
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q) ||
        s.topic.toLowerCase().includes(q);
      const matchesGenre = genreFilter === 'All' || s.genre === genreFilter;
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      return matchesQuery && matchesGenre && matchesStatus;
    });
  }, [projects, searchQuery, genreFilter, statusFilter]);

  const getDisplayStatus = (s: StoryProject) => {
    if (s.status === 'In Production' && s.partsCount > 0) {
      return `Part ${s.completedPartsCount} / ${s.partsCount}`;
    }
    return s.status;
  };

  const handleOpenProject = async (project: StoryProject) => {
    const ctx = await loadProjectContext(project.id);
    if (!ctx) return;
    if (project.currentStep >= 6 && ctx.parts.length > 0) {
      navigate('/export');
    } else if (ctx.parts.length > 0) {
      navigate('/studio');
    } else if (ctx.blueprint) {
      navigate('/planner');
    } else {
      navigate('/blueprint');
    }
  };

  const handleContinueWriting = async (project: StoryProject) => {
    const ctx = await loadProjectContext(project.id);
    if (!ctx) return;
    if (ctx.parts.length > 0) {
      const nextPart =
        ctx.parts.find((p) => p.wordCount < 200) || ctx.parts[ctx.parts.length - 1];
      navigate(`/studio?part=${nextPart.partNumber}`);
    } else if (ctx.blueprint) {
      navigate('/planner');
    } else {
      navigate('/blueprint');
    }
  };

  const handleEditProject = async (project: StoryProject) => {
    await loadProjectContext(project.id);
    navigate('/configuration');
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await removeProject(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header matching story_library.html */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Story Library
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            Saved Stories &amp; Scripts
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Reopen any project with its complete blueprint, part plan, and continuity memory
            intact.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex items-center">
            <Search
              className="w-[18px] h-[18px] text-dark-outline absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved stories..."
              className="pl-10 pr-4 py-2 rounded-md bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant focus:border-dark-primary focus:ring-0 font-body text-body-md w-full sm:w-64"
            />
          </div>

          <Link
            to="/configuration?new=1"
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Story
          </Link>
        </div>
      </header>

      {/* Genre & Status Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by genre"
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant/60 text-dark-on-surface font-body text-body-sm px-3.5 py-2 focus:border-dark-primary focus:ring-0"
        >
          <option value="All">All Genres</option>
          {GENRE_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant/60 text-dark-on-surface font-body text-body-sm px-3.5 py-2 focus:border-dark-primary focus:ring-0"
        >
          <option value="All">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Configured">Configured</option>
          <option value="Blueprint Ready">Blueprint Ready</option>
          <option value="Parts Planned">Parts Planned</option>
          <option value="In Production">In Production</option>
          <option value="Audited">Audited</option>
          <option value="Completed">Completed</option>
        </select>

        <span className="font-mono text-body-sm text-dark-on-surface-variant ml-auto tabular-nums">
          {filteredStories.length} {filteredStories.length === 1 ? 'project' : 'projects'}
        </span>
      </div>

      {/* Story Library Cards */}
      <section className="flex flex-col gap-4">
        {loadingProjects ? (
          <div className="p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/50 text-center text-dark-on-surface-variant">
            Loading saved story projects...
          </div>
        ) : filteredStories.length === 0 ? (
          <div className="p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/50 text-center flex flex-col items-center gap-3">
            <p className="font-body text-body-md text-dark-on-surface-variant">
              {projects.length === 0
                ? 'No saved stories yet. Start from Topic Discovery or create a new story project.'
                : 'No stories match your search or filters. Try adjusting your filters or start a new story.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/topics"
                className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container"
              >
                Discover Story Topics
              </Link>
              <Link
                to="/configuration?new=1"
                className="px-4 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md"
              >
                New Story
              </Link>
            </div>
          </div>
        ) : (
          filteredStories.map((s) => (
            <article
              key={s.id}
              className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-dark-outline/70 transition-colors"
            >
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-dark-secondary-container/20 text-dark-secondary font-label text-label-sm">
                    {s.genre}
                  </span>
                  <StatusBadge status={getDisplayStatus(s)} />
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenProject(s)}
                  className="text-left font-script text-title-lg text-dark-on-surface hover:text-dark-primary transition-colors"
                >
                  {s.title}
                </button>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-dark-on-surface-variant tabular-nums">
                  <span>Created: {formatShortDate(s.createdAt)}</span>
                  <span>Duration: {s.durationLabel}</span>
                  <span>Words: {s.totalWords.toLocaleString()}</span>
                  <span>
                    Audit Score:{' '}
                    <strong className="text-dark-on-surface">
                      {s.latestAuditScore !== null ? `${s.latestAuditScore.toFixed(1)} / 10` : 'Pending'}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEditProject(s)}
                  className="px-3.5 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright transition-colors"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await loadProjectContext(s.id);
                    navigate('/export');
                  }}
                  className="px-3.5 py-2 rounded-md bg-dark-surface-container text-dark-secondary border border-dark-outline-variant/50 font-label text-label-md hover:bg-dark-surface-container-high transition-colors"
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => handleContinueWriting(s)}
                  className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container transition-colors"
                >
                  Continue Writing
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(s)}
                  className="px-3.5 py-2 rounded-md bg-dark-error-container/30 text-dark-error font-label text-label-md hover:bg-dark-error-container/50 transition-colors"
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Story Project?"
        message={`This will permanently remove "${pendingDelete?.title || ''}" along with its blueprint, part plans, script drafts, and audit history.`}
        confirmLabel="Delete Story"
        destructive
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
