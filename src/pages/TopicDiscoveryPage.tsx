import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Loader2, PenLine, Sparkles, Star } from 'lucide-react';
import type { TopicIdea } from '../../shared/types';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { GENRE_OPTIONS } from '../utils/scriptUtils';

const CATEGORIES = ['All', ...GENRE_OPTIONS];

export function TopicDiscoveryPage() {
  const [topics, setTopics] = useState<TopicIdea[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom topic form state
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<string>('Emotional Stories');
  const [customDescription, setCustomDescription] = useState('');
  const [customHook, setCustomHook] = useState('');

  const { setPendingTopic, notify } = useStudio();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await api.listTopics();
        if (active) {
          if (res.topics.length > 0) {
            setTopics(res.topics);
          } else {
            const gen = await api.generateTopics({ category: 'All', count: 6 });
            if (active) setTopics(gen.topics);
          }
        }
      } catch (err) {
        if (active) notify(err instanceof Error ? err.message : 'Failed to load topics', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [notify]);

  const handleGenerateTopics = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setGenerating(true);
    try {
      const res = await api.generateTopics({
        category: selectedCategory,
        keyword: keyword.trim(),
        count: 6,
      });
      setTopics((prev) => {
        const seenTitles = new Set<string>();
        const merged: TopicIdea[] = [];
        for (const t of [...res.topics, ...prev]) {
          const key = t.title.trim().toLowerCase();
          if (!seenTitles.has(key)) {
            seenTitles.add(key);
            merged.push(t);
          }
        }
        return merged.slice(0, 40);
      });
      notify(
        `Generated ${res.topics.length} Hindi story topics (${res.modeUsed === 'demo' ? 'Demo Mode' : res.modeUsed.toUpperCase()}).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Topic generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectTopic = (topic: TopicIdea) => {
    setPendingTopic(topic);
    navigate('/configuration?fromTopic=1');
  };

  const handleCreateCustomTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) {
      notify('Please enter your story topic title.', 'error');
      return;
    }
    try {
      const res = await api.createCustomTopic({
        title: customTitle.trim(),
        description: customDescription.trim(),
        category: customCategory,
        hookPreview: customHook.trim(),
      });
      setTopics((prev) => [res.topic, ...prev]);
      setPendingTopic(res.topic);
      notify('Custom topic saved! Proceeding to Story Configuration.', 'success');
      navigate('/configuration?fromTopic=1');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save custom topic', 'error');
    }
  };

  const visibleTopics =
    selectedCategory === 'All'
      ? topics
      : topics.filter((t) => t.category.toLowerCase().includes(selectedCategory.toLowerCase()));

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 1 · Topic Discovery
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            Discover High-Retention Story Ideas
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
            Generate original Hindi animated story concepts across high-engagement genres or enter
            your own premise to launch a new studio project.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomForm((s) => !s)}
          className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2 self-start lg:self-auto transition-colors"
        >
          <PenLine className="w-4 h-4 text-dark-primary" />
          {showCustomForm ? 'Hide Custom Topic Form' : 'Enter Own Topic'}
        </button>
      </header>

      {/* Custom Topic Form */}
      {showCustomForm && (
        <form
          onSubmit={handleCreateCustomTopic}
          className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-primary/40 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Create Your Custom Story Topic
            </h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Write your own Hindi or English concept and carry it straight into Story Configuration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                Story Title / Core Idea *
              </span>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="उदा. पुराना पोस्ट बॉक्स और अधूरा खत"
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Category</span>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Short Premise / Conflict Description
            </span>
            <textarea
              rows={3}
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder="कहानी के मुख्य किरदार, रहस्य और भावनात्मक मोड़ का संक्षिप्त विवरण लिखें..."
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Opening Hook Idea (Optional)
            </span>
            <input
              type="text"
              value={customHook}
              onChange={(e) => setCustomHook(e.target.value)}
              placeholder="पहले 15 सेकंड में दर्शकों को बांधने वाला शुरुआती सवाल या दृश्य..."
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="px-4 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2"
            >
              Use Topic & Configure
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Generator Controls + Category Filters */}
      <section className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-4">
        <form onSubmit={handleGenerateTopics} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Optional theme or seed (e.g., पुरानी हवेली, माँ का त्याग, रेलवे स्टेशन, खोया बटुआ)..."
            className="flex-1 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
          />
          <button
            type="submit"
            disabled={generating}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {generating ? 'Generating Ideas...' : 'Generate AI Topics'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${
                  active
                    ? 'bg-dark-secondary-container text-dark-on-secondary-container font-semibold'
                    : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface border border-dark-outline-variant/40'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Topics Grid */}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-3 text-dark-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-dark-primary" />
          <span className="font-body text-body-md">Loading story ideas...</span>
        </div>
      ) : visibleTopics.length === 0 ? (
        <div className="p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/50 text-center flex flex-col items-center gap-3">
          <p className="font-body text-body-md text-dark-on-surface-variant">
            No topics in "{selectedCategory}" yet. Click Generate AI Topics to create fresh ideas for
            this genre.
          </p>
          <button
            type="button"
            onClick={() => handleGenerateTopics()}
            className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md"
          >
            Generate for {selectedCategory}
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleTopics.map((topic) => (
            <article
              key={topic.id}
              className="p-5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col justify-between gap-4 hover:border-dark-outline/80 transition-colors"
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-dark-secondary-container/20 text-dark-secondary font-label text-label-sm">
                    {topic.category}
                  </span>
                  <div className="flex items-center gap-3 text-body-sm tabular-nums">
                    <span className="flex items-center gap-1 text-dark-primary">
                      <Star className="w-3.5 h-3.5" />
                      Orig: <strong>{topic.originalityScore.toFixed(1)}</strong>
                    </span>
                    <span className="flex items-center gap-1 text-success">
                      <Flame className="w-3.5 h-3.5" />
                      Potential: <strong>{topic.potentialScore.toFixed(1)}</strong>
                    </span>
                  </div>
                </div>

                <h2 className="font-script text-title-lg text-dark-on-surface leading-snug">
                  {topic.title}
                </h2>
                <p className="font-script text-body-md text-dark-on-surface-variant leading-relaxed">
                  {topic.description}
                </p>

                {topic.hookPreview && (
                  <div className="p-3 rounded-md bg-dark-surface-container border border-dark-outline-variant/40">
                    <span className="font-label text-label-sm text-dark-secondary uppercase tracking-wider block mb-1">
                      Opening Hook Preview
                    </span>
                    <p className="font-script text-body-sm text-dark-on-surface">
                      “{topic.hookPreview}”
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-dark-outline-variant/30">
                <button
                  type="button"
                  onClick={() => handleSelectTopic(topic)}
                  className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container flex items-center gap-2 transition-colors"
                >
                  Select & Configure Story
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
