import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { CharacterProfile, CharacterRelationship, StoryBlueprint } from '../../shared/types';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { EmptyProjectState, LoadingProjectState } from '../components/common/CommonUi';

function emptyBlueprint(projectId: string): Omit<StoryBlueprint, 'updatedAt'> {
  return {
    projectId,
    mainConcept: '',
    centralConflict: '',
    characters: [],
    relationships: [],
    settingEnvironment: '',
    beginning: '',
    conflictDevelopment: '',
    majorTwists: [''],
    climax: '',
    resolution: '',
    moralEnding: '',
  };
}

export function StoryBlueprintPage() {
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
  const [form, setForm] = useState<Omit<StoryBlueprint, 'updatedAt'> | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!project) {
      setForm(null);
      return;
    }
    if (activeContext?.blueprint) {
      setForm({
        ...activeContext.blueprint,
      });
    } else {
      setForm(emptyBlueprint(project.id));
    }
  }, [project?.id, activeContext?.blueprint]);

  if (!project || !form) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 3 · Story Blueprint
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            Story Architecture & Characters
          </h1>
        </header>
        {loadingProjects || loadingActiveProject ? (
          <LoadingProjectState label="Loading story blueprint..." />
        ) : (
          <EmptyProjectState />
        )}
      </div>
    );
  }

  const updateField = <K extends keyof Omit<StoryBlueprint, 'updatedAt'>>(
    key: K,
    value: Omit<StoryBlueprint, 'updatedAt'>[K]
  ) => {
    setSaveIndicator('unsaved');
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.generateBlueprint(project.id);
      setForm(res.blueprint);
      setActiveContext((prev) =>
        prev ? { ...prev, blueprint: res.blueprint, project: res.project } : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify(
        `Complete Story Blueprint generated (${res.modeUsed === 'demo' ? 'Demo Mode' : res.modeUsed.toUpperCase()}).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Blueprint generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (proceedToPlanner = false) => {
    setSaving(true);
    setSaveIndicator('saving');
    try {
      const res = await api.saveBlueprint(project.id, {
        ...form,
        majorTwists: form.majorTwists.filter((t) => t.trim().length > 0),
      });
      setActiveContext((prev) =>
        prev ? { ...prev, blueprint: res.blueprint, project: res.project } : prev
      );
      syncProjectInList(res.project);
      setSaveIndicator('saved');
      notify('Story Blueprint saved with full continuity.', 'success');
      if (proceedToPlanner) navigate('/planner');
    } catch (err) {
      setSaveIndicator('unsaved');
      notify(err instanceof Error ? err.message : 'Failed to save blueprint', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addCharacter = () => {
    const newChar: CharacterProfile = {
      id: `char-${Date.now()}`,
      name: '',
      role: 'Supporting Character',
      ageOrType: '',
      personality: '',
      motivation: '',
      secretOrFlaw: '',
    };
    updateField('characters', [...form.characters, newChar]);
  };

  const updateCharacter = (id: string, patch: Partial<CharacterProfile>) => {
    updateField(
      'characters',
      form.characters.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const removeCharacter = (id: string) => {
    updateField(
      'characters',
      form.characters.filter((c) => c.id !== id)
    );
  };

  const addRelationship = () => {
    const newRel: CharacterRelationship = {
      id: `rel-${Date.now()}`,
      fromCharacter: form.characters[0]?.name || '',
      toCharacter: form.characters[1]?.name || '',
      dynamic: '',
      tension: '',
    };
    updateField('relationships', [...form.relationships, newRel]);
  };

  const updateRelationship = (id: string, patch: Partial<CharacterRelationship>) => {
    updateField(
      'relationships',
      form.relationships.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const removeRelationship = (id: string) => {
    updateField(
      'relationships',
      form.relationships.filter((r) => r.id !== id)
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 3 · Story Blueprint
          </span>
          <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            {project.title}
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {project.genre} · {project.durationLabel} · Emotional {project.emotionalIntensity}/10 ·
            Suspense {project.suspenseLevel}/10
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="px-4 py-2.5 rounded-md bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-lg hover:opacity-90 flex items-center gap-2 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {form.mainConcept ? 'Regenerate AI Blueprint' : 'Generate AI Blueprint'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            Save
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-60"
          >
            Save & Plan Parts
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Concept, Conflict & Setting */}
      <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-dark-primary" />
          <h2 className="font-headline text-headline-sm text-dark-on-surface">
            Core Premise, Conflict & Setting
          </h2>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-on-surface">Main Concept</span>
          <textarea
            rows={3}
            value={form.mainConcept}
            onChange={(e) => updateField('mainConcept', e.target.value)}
            placeholder="कहानी की मुख्य अवधारणा..."
            className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
          />
        </label>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Central Conflict</span>
            <textarea
              rows={3}
              value={form.centralConflict}
              onChange={(e) => updateField('centralConflict', e.target.value)}
              placeholder="कहानी का केंद्रीय संघर्ष..."
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Setting & Visual Environment
            </span>
            <textarea
              rows={3}
              value={form.settingEnvironment}
              onChange={(e) => updateField('settingEnvironment', e.target.value)}
              placeholder="एनिमेटेड दृश्यों का वातावरण, समय और परिवेश..."
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5 focus:border-dark-primary focus:ring-0"
            />
          </label>
        </div>
      </section>

      {/* Character Profiles */}
      <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-dark-secondary" />
            <h2 className="font-headline text-headline-sm text-dark-on-surface">
              Character Profiles ({form.characters.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={addCharacter}
            className="px-3.5 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Character
          </button>
        </div>

        {form.characters.length === 0 ? (
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Click “Generate AI Blueprint” above or add characters manually to maintain consistent
            voices across all script parts.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {form.characters.map((char) => (
              <div
                key={char.id}
                className="p-4 rounded-md bg-dark-surface-container border border-dark-outline-variant/50 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={char.name}
                    onChange={(e) => updateCharacter(char.id, { name: e.target.value })}
                    placeholder="Character Name (Hindi)"
                    className="flex-1 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-title-md px-3 py-1.5 focus:border-dark-primary focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => removeCharacter(char.id)}
                    aria-label="Remove character"
                    className="p-1.5 rounded-sm text-dark-error hover:bg-dark-error-container/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={char.role}
                    onChange={(e) => updateCharacter(char.id, { role: e.target.value })}
                    placeholder="Role (e.g. Protagonist)"
                    className="rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={char.ageOrType}
                    onChange={(e) => updateCharacter(char.id, { ageOrType: e.target.value })}
                    placeholder="Age / Archetype"
                    className="rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-3 py-1.5"
                  />
                </div>

                <textarea
                  rows={2}
                  value={char.personality}
                  onChange={(e) => updateCharacter(char.id, { personality: e.target.value })}
                  placeholder="Personality traits..."
                  className="rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-3 py-1.5"
                />
                <textarea
                  rows={2}
                  value={char.motivation}
                  onChange={(e) => updateCharacter(char.id, { motivation: e.target.value })}
                  placeholder="Core motivation..."
                  className="rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-3 py-1.5"
                />
                <input
                  type="text"
                  value={char.secretOrFlaw}
                  onChange={(e) => updateCharacter(char.id, { secretOrFlaw: e.target.value })}
                  placeholder="Secret or inner flaw..."
                  className="rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-3 py-1.5"
                />
              </div>
            ))}
          </div>
        )}

        {/* Character Relationships */}
        <div className="pt-4 border-t border-dark-outline-variant/40 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-title text-title-md text-dark-on-surface">
              Character Relationships ({form.relationships.length})
            </h3>
            <button
              type="button"
              onClick={addRelationship}
              className="px-3 py-1.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Relationship
            </button>
          </div>

          <datalist id="blueprint-characters">
            {form.characters
              .filter((c) => c.name.trim())
              .map((c) => (
                <option key={c.id} value={c.name} />
              ))}
          </datalist>

          <div className="flex flex-col gap-2.5">
            {form.relationships.map((rel) => (
              <div
                key={rel.id}
                className="p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start"
              >
                <input
                  type="text"
                  list="blueprint-characters"
                  value={rel.fromCharacter}
                  onChange={(e) => updateRelationship(rel.id, { fromCharacter: e.target.value })}
                  placeholder="Character A"
                  className="md:col-span-2 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-2.5 py-1.5"
                />
                <input
                  type="text"
                  list="blueprint-characters"
                  value={rel.toCharacter}
                  onChange={(e) => updateRelationship(rel.id, { toCharacter: e.target.value })}
                  placeholder="Character B"
                  className="md:col-span-2 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={rel.dynamic}
                  onChange={(e) => updateRelationship(rel.id, { dynamic: e.target.value })}
                  placeholder="Relationship dynamic..."
                  className="md:col-span-3 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={rel.tension}
                  onChange={(e) => updateRelationship(rel.id, { tension: e.target.value })}
                  placeholder="Core tension or emotional bond..."
                  className="md:col-span-4 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/70 text-dark-on-surface font-script text-body-sm px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() => removeRelationship(rel.id)}
                  aria-label="Remove relationship"
                  className="md:col-span-1 p-1.5 rounded-sm text-dark-error hover:bg-dark-error-container/30 justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Narrative Structure & Twists */}
      <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-5">
        <h2 className="font-headline text-headline-sm text-dark-on-surface">
          Plot Arc, Twists & Moral Resolution
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Beginning & Opening Hook
            </span>
            <textarea
              rows={3}
              value={form.beginning}
              onChange={(e) => updateField('beginning', e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">
              Conflict Development
            </span>
            <textarea
              rows={3}
              value={form.conflictDevelopment}
              onChange={(e) => updateField('conflictDevelopment', e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5"
            />
          </label>
        </div>

        {/* Major Twists */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-dark-on-surface">Major Twists</span>
            <button
              type="button"
              onClick={() => updateField('majorTwists', [...form.majorTwists, ''])}
              className="px-3 py-1 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-sm flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Twist
            </button>
          </div>
          {form.majorTwists.map((twist, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="font-mono text-mono-md text-dark-primary w-8">#{idx + 1}</span>
              <input
                type="text"
                value={twist}
                onChange={(e) => {
                  const next = [...form.majorTwists];
                  next[idx] = e.target.value;
                  updateField('majorTwists', next);
                }}
                placeholder="अप्रत्याशित मोड़ लिखें..."
                className="flex-1 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-3.5 py-2"
              />
              <button
                type="button"
                onClick={() =>
                  updateField(
                    'majorTwists',
                    form.majorTwists.filter((_, i) => i !== idx)
                  )
                }
                aria-label="Remove twist"
                className="p-2 text-dark-error hover:bg-dark-error-container/30 rounded-md"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Climax</span>
            <textarea
              rows={3}
              value={form.climax}
              onChange={(e) => updateField('climax', e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Resolution</span>
            <textarea
              rows={3}
              value={form.resolution}
              onChange={(e) => updateField('resolution', e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Moral Ending</span>
            <textarea
              rows={3}
              value={form.moralEnding}
              onChange={(e) => updateField('moralEnding', e.target.value)}
              className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-script text-body-md px-4 py-2.5"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-dark-outline-variant/40">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2"
          >
            Save & Proceed to Part Planner
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
