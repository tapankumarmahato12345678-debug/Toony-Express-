import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AiProviderType } from '../../shared/types';
import { api } from '../api/client';
import { useStudio } from '../context/StudioContext';
import { DURATION_OPTIONS } from '../utils/scriptUtils';

export function SettingsPage() {
  const { settings, refreshSettings, notify } = useStudio();

  const [aiProvider, setAiProvider] = useState<AiProviderType>('demo');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState('https://api.openai.com/v1');
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState('');
  const [openaiApiKeyInput, setOpenaiApiKeyInput] = useState('');
  const [defaultAudience, setDefaultAudience] = useState('15+');
  const [defaultDurationLabel, setDefaultDurationLabel] = useState('20-25 minutes');
  const [defaultWordTargetMin, setDefaultWordTargetMin] = useState(3500);
  const [defaultWordTargetMax, setDefaultWordTargetMax] = useState(4500);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    mode: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!settings) return;
    setAiProvider(settings.aiProvider);
    setModel(settings.model);
    setOpenaiBaseUrl(settings.openaiBaseUrl);
    setDefaultAudience(settings.defaultAudience);
    setDefaultDurationLabel(settings.defaultDurationLabel);
    setDefaultWordTargetMin(settings.defaultWordTargetMin);
    setDefaultWordTargetMax(settings.defaultWordTargetMax);
    setAutoSaveEnabled(settings.autoSaveEnabled);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings({
        aiProvider,
        model,
        openaiBaseUrl,
        geminiApiKey: geminiApiKeyInput.trim() || undefined,
        openaiApiKey: openaiApiKeyInput.trim() || undefined,
        defaultAudience,
        defaultDurationLabel,
        defaultWordTargetMin,
        defaultWordTargetMax,
        autoSaveEnabled,
      });
      setGeminiApiKeyInput('');
      setOpenaiApiKeyInput('');
      await refreshSettings();
      notify('Studio settings saved securely on server.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async (which: 'gemini' | 'openai') => {
    try {
      await api.updateSettings(
        which === 'gemini' ? { clearGeminiKey: true } : { clearOpenaiKey: true }
      );
      await refreshSettings();
      notify(`Cleared stored ${which.toUpperCase()} API key.`, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to clear key', 'error');
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Persist current form configuration first so newly entered keys/provider are tested
      await api.updateSettings({
        aiProvider,
        model,
        openaiBaseUrl,
        geminiApiKey: geminiApiKeyInput.trim() || undefined,
        openaiApiKey: openaiApiKeyInput.trim() || undefined,
        defaultAudience,
        defaultDurationLabel,
        defaultWordTargetMin,
        defaultWordTargetMax,
        autoSaveEnabled,
      });
      setGeminiApiKeyInput('');
      setOpenaiApiKeyInput('');
      await refreshSettings();
      const res = await api.testAiConnection();
      setTestResult(res);
      notify(res.message, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection test failed';
      setTestResult({ ok: false, mode: aiProvider, message: msg });
      notify(msg, 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Studio Settings
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            AI Provider & Production Defaults
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
            Configure your server-side AI credentials and default storytelling targets. Secret API
            keys are stored exclusively on the backend and never exposed to client code.
          </p>
        </div>

        <button
          type="button"
          disabled={testing}
          onClick={handleTestConnection}
          className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright flex items-center gap-2 self-start lg:self-auto"
        >
          {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-dark-secondary" />}
          Test AI Connection
        </button>
      </header>

      {testResult && (
        <div
          className={`p-4 rounded-md border flex items-center gap-3 ${
            testResult.ok
              ? 'bg-success/10 border-success/40 text-dark-on-surface'
              : 'bg-dark-error-container/30 border-dark-error/50 text-dark-error'
          }`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="font-body text-body-md">{testResult.message}</p>
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* AI Provider Settings */}
        <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-dark-primary" />
              <h2 className="font-headline text-headline-sm text-dark-on-surface">
                AI Generation Engine
              </h2>
            </div>
            {settings && (
              <span className="px-3 py-1 rounded-full bg-dark-secondary-container/20 text-dark-secondary font-label text-label-sm">
                Active Mode: {settings.effectiveMode.toUpperCase()}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'demo',
                  title: 'Demonstration Mode',
                  desc: 'Built-in Hindi story synthesizer. Zero API key needed.',
                },
                {
                  id: 'gemini',
                  title: 'Google Gemini API',
                  desc: 'Live Hindi story generation via Gemini models.',
                },
                {
                  id: 'openai',
                  title: 'OpenAI-Compatible API',
                  desc: 'Works with OpenAI, OpenRouter, Groq, or local LLM endpoints.',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAiProvider(opt.id);
                  if (opt.id === 'gemini' && model.startsWith('gpt')) setModel('gemini-2.5-flash');
                  if (opt.id === 'openai' && model.startsWith('gemini')) setModel('gpt-4o-mini');
                }}
                className={`p-4 rounded-md border text-left transition-colors flex flex-col gap-1 ${
                  aiProvider === opt.id
                    ? 'bg-dark-primary/15 border-dark-primary text-dark-on-surface'
                    : 'bg-dark-surface-container border-dark-outline-variant/50 text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                <span className="font-label text-label-lg text-dark-on-surface">{opt.title}</span>
                <span className="font-body text-body-sm">{opt.desc}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Model Name</span>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="gemini-2.5-flash or gpt-4o-mini"
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                OpenAI-Compatible Base URL
              </span>
              <input
                type="url"
                value={openaiBaseUrl}
                onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                placeholder="https://api.openai.com/v1"
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </label>
          </div>

          {/* API Key Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-dark-outline-variant/30">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-dark-on-surface">
                  Gemini API Key (Server-Side)
                </span>
                {settings?.hasGeminiKey && (
                  <button
                    type="button"
                    onClick={() => handleClearKey('gemini')}
                    className="text-dark-error font-label text-label-sm flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </div>
              <input
                type="password"
                autoComplete="off"
                value={geminiApiKeyInput}
                onChange={(e) => setGeminiApiKeyInput(e.target.value)}
                placeholder={
                  settings?.hasGeminiKey
                    ? `Stored: ${settings.geminiKeyMasked} (enter new key to replace)`
                    : 'Enter Gemini API key...'
                }
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-dark-on-surface">
                  OpenAI API Key (Server-Side)
                </span>
                {settings?.hasOpenaiKey && (
                  <button
                    type="button"
                    onClick={() => handleClearKey('openai')}
                    className="text-dark-error font-label text-label-sm flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </div>
              <input
                type="password"
                autoComplete="off"
                value={openaiApiKeyInput}
                onChange={(e) => setOpenaiApiKeyInput(e.target.value)}
                placeholder={
                  settings?.hasOpenaiKey
                    ? `Stored: ${settings.openaiKeyMasked} (enter new key to replace)`
                    : 'Enter OpenAI-compatible API key...'
                }
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 flex items-start gap-2.5 text-body-sm text-dark-on-surface-variant">
            <ShieldCheck className="w-4 h-4 text-success mt-0.5 shrink-0" />
            <span>
              You can also configure <code className="font-mono text-dark-primary">GEMINI_API_KEY</code>{' '}
              or <code className="font-mono text-dark-primary">OPENAI_API_KEY</code> inside a server{' '}
              <code className="font-mono text-dark-primary">.env</code> file (see{' '}
              <code className="font-mono">.env.example</code>).
            </span>
          </div>
        </section>

        {/* Story Production Defaults */}
        <section className="p-5 md:p-6 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-5">
          <h2 className="font-headline text-headline-sm text-dark-on-surface">
            Default Story Configuration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                Default Audience
              </span>
              <select
                value={defaultAudience}
                onChange={(e) => setDefaultAudience(e.target.value)}
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5"
              >
                <option value="All Ages (Family)">All Ages (Family)</option>
                <option value="13+">13+</option>
                <option value="15+">15+</option>
                <option value="18+ Mature Drama">18+ Mature Drama</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                Default Duration
              </span>
              <select
                value={defaultDurationLabel}
                onChange={(e) => setDefaultDurationLabel(e.target.value)}
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3.5 py-2.5"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                Target Min Words
              </span>
              <input
                type="number"
                min={500}
                max={10000}
                value={defaultWordTargetMin}
                onChange={(e) => setDefaultWordTargetMin(Number(e.target.value))}
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">
                Target Max Words
              </span>
              <input
                type="number"
                min={1000}
                max={15000}
                value={defaultWordTargetMax}
                onChange={(e) => setDefaultWordTargetMax(Number(e.target.value))}
                className="rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-3.5 py-2.5"
              />
            </label>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSaveEnabled}
              onChange={(e) => setAutoSaveEnabled(e.target.checked)}
              className="rounded border-dark-outline-variant bg-dark-surface-container-lowest text-dark-primary focus:ring-0"
            />
            <span className="font-body text-body-md text-dark-on-surface">
              Automatically save Script Studio drafts while typing (recommended)
            </span>
          </label>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
