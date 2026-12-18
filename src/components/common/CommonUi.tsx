import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, Loader2, Sparkles, XCircle } from 'lucide-react';
import type { ProjectStatus } from '../../../shared/types';
import { useStudio } from '../../context/StudioContext';

export function StatusBadge({ status }: { status: ProjectStatus | string }) {
  const isSuccess = status === 'Completed' || status === 'Polished' || status === 'Audited';
  const isInfo = status === 'Blueprint Ready' || status === 'Parts Planned' || status === 'Written';
  const cls = isSuccess
    ? 'bg-success/15 text-success'
    : isInfo
      ? 'bg-dark-secondary-container/20 text-dark-secondary'
      : 'bg-warning/15 text-warning';

  return (
    <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}

export function AiModeBanner() {
  const { settings } = useStudio();
  if (!settings || settings.effectiveMode !== 'demo') return null;

  return (
    <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-md bg-dark-surface-container border border-dark-secondary/30 text-body-sm">
      <div className="flex items-center gap-2.5 text-dark-on-surface-variant">
        <Sparkles className="w-4 h-4 text-dark-secondary shrink-0" />
        <span>
          <strong className="text-dark-on-surface">AI Demonstration Mode:</strong> Full Hindi story
          synthesis works offline without an API key. Connect Gemini or OpenAI in Settings for live
          cloud LLM generation.
        </span>
      </div>
      <Link
        to="/settings"
        className="font-label text-label-md text-dark-secondary hover:underline shrink-0"
      >
        Configure API →
      </Link>
    </div>
  );
}

export function LoadingProjectState({ label = 'Loading story workspace...' }: { label?: string }) {
  return (
    <div className="py-16 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex items-center justify-center gap-3 text-dark-on-surface-variant">
      <Loader2 className="w-5 h-5 animate-spin text-dark-primary" />
      <span className="font-body text-body-md">{label}</span>
    </div>
  );
}

export function EmptyProjectState({
  title = 'No Active Story Selected',
  description = 'Select a saved story from your library, discover a fresh Hindi topic, or configure a new story project to begin.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="p-8 md:p-10 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col items-center text-center gap-4">
      <div className="w-12 h-12 rounded-full bg-dark-primary/15 text-dark-primary flex items-center justify-center">
        <Sparkles className="w-6 h-6" />
      </div>
      <div className="max-w-lg flex flex-col gap-1.5">
        <h2 className="font-headline text-headline-sm text-dark-on-surface">{title}</h2>
        <p className="font-body text-body-md text-dark-on-surface-variant">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/topics"
          className="px-4 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container transition-colors"
        >
          Discover Topics
        </Link>
        <Link
          to="/configuration"
          className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright transition-colors"
        >
          New Story Setup
        </Link>
        <Link
          to="/library"
          className="px-4 py-2.5 rounded-md border border-dark-outline-variant text-dark-on-surface-variant font-label text-label-lg hover:text-dark-on-surface transition-colors"
        >
          Open Story Library
        </Link>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-scrim/75 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-lg bg-dark-surface-container border border-dark-outline-variant p-6 flex flex-col gap-4 shadow-2xl">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="w-9 h-9 rounded-full bg-dark-error-container/40 text-dark-error flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-dark-on-surface">{title}</h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">{message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md font-label text-label-md flex items-center gap-2 transition-colors ${
              destructive
                ? 'bg-dark-error text-dark-on-error hover:opacity-90'
                : 'bg-dark-primary text-dark-on-primary hover:bg-dark-primary-container'
            }`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useStudio();
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error' ? XCircle : toast.type === 'info' ? Info : CheckCircle2;
        const borderCls =
          toast.type === 'error'
            ? 'border-dark-error/60 text-dark-error'
            : toast.type === 'info'
              ? 'border-dark-secondary/60 text-dark-secondary'
              : 'border-success/60 text-success';

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 px-4 py-3 rounded-md bg-dark-surface-container-high border shadow-xl ${borderCls}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-dark-on-surface flex-1">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-dark-on-surface-variant hover:text-dark-on-surface text-xs"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreBar({ label, score }: { label: string; score: number }) {
  const pct = Math.min(100, Math.max(0, (score / 10) * 100));
  const barColor =
    score >= 8.5 ? 'bg-success' : score >= 7 ? 'bg-dark-secondary' : 'bg-warning';

  return (
    <div className="flex flex-col gap-1.5 p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-md text-dark-on-surface">{label}</span>
        <span className="font-mono text-mono-md text-dark-primary tabular-nums">
          {score.toFixed(1)} / 10
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
