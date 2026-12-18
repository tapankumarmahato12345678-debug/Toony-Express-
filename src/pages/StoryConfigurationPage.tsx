import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2, Plus, Save, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { DURATION_OPTIONS, GENRE_OPTIONS, TONE_OPTIONS } from '../utils/scriptUtils';

const AUDIENCE_OPTIONS = ['All Ages (Family)', '13+', '15+', '18+ Mature Drama'];
const LANGUAGE_OPTIONS = ['Hindi (Devanagari)', 'Hindi + Light Urdu', 'Bilingual Hindi/Hinglish'];

function resolveGenreOption(rawCategory?: string): string {
  if (!rawCategory) return 'Emotional Stories';
  const exact = GENRE_OPTIONS.find((g) => g.toLowerCase() === rawCategory.trim().toLowerCase());
  if (exact) return exact;
  const partial = GENRE_OPTIONS.find((g) =>
    g.toLowerCase().includes(rawCategory.trim().toLowerCase()) ||
    rawCategory.trim().toLowerCase().includes(g.toLowerCase().split(' ')[0])
  );
  if (partial) return partial;
  if (/mystery|suspense/i.test(rawCategory)) return 'Suspense & Mystery';
  if (/moral/i.test(rawCategory)) return 'Moral Stories';
  if (/family/i.test(rawCategory)) return 'Family Drama';
  if (/thriller/i.test(rawCategory)) return 'Thriller';
  if (/inspir/i.test(rawCategory)) return 'Inspirational Stories';
  if (/heart/i.test(rawCategory)) return 'Heart-Touching Stories';
  return 'Emotional Stories';
}

export function StoryConfigurationPage() {
  const [searchParams] = useSearchParams();
  const isNewMode = searchParams.get('new') === '1';
  const fromTopic = searchParams.get('fromTopic') === '1';

  const {
    activeContext,
    pendingTopic,
    settings,
    setPendingTopic,
    setActiveContext,
    syncProjectInList,
    notify,
  } = useStudio();
  const navigate = useNavigate();

  const editingExisting = Boolean(activeContext?.project && !isNewMode && !fromTopic);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [topicDescription, setTopicDescription] = useState('');
  const [genre, setGenre] = useState<string>('Emotional Stories');
  const [targetAudience, setTargetAudience] = useState<string>('15+');
  const [durationLabel, setDurationLabel] = useState<string>('20-25 minutes');
  const [tone, setTone] = useState<string>('Emotional & Suspenseful');
  const [emotionalIntensity, setEmotionalIntensity] = useState<number>(8);
  const [suspenseLevel, setSuspenseLevel] = useState<number>(7);
  const [moralMessage, setMoralMessage] = useState('');
  const [language, setLanguage] = useState<string>('Hindi (Devanagari)');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (fromTopic && pendingTopic) {
      setTitle(pendingTopic.title);
      setTopic(pendingTopic.title);
      setTopicDescription(pendingTopic.description);
      setGenre(resolveGenreOption(pendingTopic.category));
      setTargetAudience(settings?.defaultAudience || '15+');
      setDurationLabel(settings?.defaultDurationLabel || '20-25 minutes');
      setTone(
        /suspense|thriller|mystery/i.test(pendingTopic.category)
          ? 'Dark & Mysterious'
          : 'Emotional & Suspenseful'
      );
      setEmotionalIntensity(8);
      setSuspenseLevel(/suspense|thriller|mystery/i.test(pendingTopic.category) ? 9 : 7);
      setMoralMessage('');
      setLanguage('Hindi (Devanagari)');
      return;
    }

    if (isNewMode) {
      setTitle('');
      setTopic('');
      setTopicDescription('');
      setGenre('Emotional Stories');
      setTargetAudience(settings?.defaultAudience || '15+');
      setDurationLabel(settings?.defaultDurationLabel || '20-25 minutes');
      setTone('Emotional & Suspenseful');
      setEmotionalIntensity(8);
      setSuspenseLevel(7);
      setMoralMessage('');
      setLanguage('Hindi (Devanagari)');
      return;
    }

    if (activeContext?.project) {
      const p = activeContext.project;
      setTitle(p.title);
      setTopic(p.topic);
      setTopicDescription(p.topicDescription);
      setGenre(p.genre);
      setTargetAudience(p.targetAudience);
      setDurationLabel(p.durationLabel);
      setTone(p.tone);
      setEmotionalIntensity(p.emotionalIntensity);
      setSuspenseLevel(p.suspenseLevel);
      setMoralMessage(p.moralMessage);
      setLanguage(p.language);
    }
  }, [activeContext?.project, fromTopic, isNewMode, pendingTopic, settings]);

  const handleSave = async (proceedToBlueprint: boolean) => {
    if (!title.trim()) {
      notify('Please enter a story title before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        topic: topic.trim() || title.trim(),
        topicDescription: topicDescription.trim(),
        genre,
        targetAudience,
        durationLabel,
        tone,
        emotionalIntensity,
        suspenseLevel,
        moralMessage: moralMessage.trim(),
        language,
      };

      const ctx = editingExisting && activeContext
        ? await api.updateProject(activeContext.project.id, payload)
        : await api.createProject(payload);

      setActiveContext(ctx);
      syncProjectInList(ctx.project);
      setPendingTopic(null);
      notify(
        editingExisting
          ? 'Story configuration updated.'
          : 'New story project created and saved!',
        'success'
      );

      if (proceedToBlueprint) {
        navigate('/blueprint');
      } else if (isNewMode || fromTopic) {
        navigate('/configuration');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save configuration', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 2 · Story Configuration
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            {editingExisting ? 'Configure Story Parameters' : 'Create New Story Project'}
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
            Define audience, tone, emotional depth, suspense level, and core moral message. Every
            downstream AI module inherits these settings automatically.
          </p>
        </div>

        {editingExisting && (
          <button
            type="button"
            onClick={() => navigate('/configuration?new=1')}
            className="px-4 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-2 self-start lg:self-auto"
          >
            <Plus className="w-4 h-4 text-dark-primary" />
            Start Fresh Story
          </button>
        )}
      </header>

      {fromTopic && pendingTopic && (
        <div className="p-4 rounded-lg bg-dark-primary/10 border border-dark-primary/40 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-dark-primary mt-0.5 shrink-0" />
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-dark-primary">
              Topic Imported From Discovery
            </span>
            <p className="font-script text-body-md text-dark-on-surface">{pendingTopic.title}</p>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave(true);
        }}
        className="p-5 md:p-7 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-6"
      >
        {/* Title & Topic */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Story Title (Hindi Devanagari or Bilingual) *
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="उदा. मिट्टी का दीया और सुनहरी घड़ी"
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-title-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Core Topic / Theme
            </span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="उदा. एक पुराने लॉकर से खुला 18 साल पुराना पारिवारिक सच"
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-on-surface">
            Premise & Context Notes
          </span>
          <textarea
            rows={3}
            value={topicDescription}
            onChange={(e) => setTopicDescription(e.target.value)}
            placeholder="कहानी की मुख्य पृष्ठभूमि, पात्रों की स्थिति या कोई विशेष दृश्य विचार..."
            className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
          />
        </label>

        {/* Genre, Audience, Duration, Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Genre</span>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Target Audience</span>
            <select
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            >
              {AUDIENCE_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Video Duration</span>
            <select
              value={durationLabel}
              onChange={(e) => setDurationLabel(e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            >
              {DURATION_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Tone & Intensities */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2 border-t border-dark-outline-variant/30">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Story Tone</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5 focus:border-dark-primary focus:ring-0"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-2 p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-dark-on-surface">
                Emotional Intensity
              </span>
              <span className="font-mono text-mono-md text-dark-primary tabular-nums">
                {emotionalIntensity} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={emotionalIntensity}
              onChange={(e) => setEmotionalIntensity(Number(e.target.value))}
              className="w-full accent-[#FFC174]"
            />
          </div>

          <div className="flex flex-col gap-2 p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-dark-on-surface">Suspense Level</span>
              <span className="font-mono text-mono-md text-dark-secondary tabular-nums">
                {suspenseLevel} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={suspenseLevel}
              onChange={(e) => setSuspenseLevel(Number(e.target.value))}
              className="w-full accent-[#7BD0FF]"
            />
          </div>
        </div>

        {/* Moral / Message */}
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-on-surface">
            Core Moral / Ending Message
          </span>
          <input
            type="text"
            value={moralMessage}
            onChange={(e) => setMoralMessage(e.target.value)}
            placeholder="उदा. सच्चाई और अपनों का त्याग चाहे कितनी भी देर से सामने आए, वह हर गलतफहमी को मिटा देता है।"
            className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
          />
        </label>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-dark-outline-variant/40">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            Save Draft
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            {editingExisting ? 'Save & Open Blueprint' : 'Create Story & Open Blueprint'}
          </button>
        </div>
      </form>
    </div>
  );
}
