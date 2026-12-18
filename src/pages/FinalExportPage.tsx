import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Printer,
  Share2,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { useStudio } from '../context/StudioContext';
import { EmptyProjectState, LoadingProjectState, StatusBadge } from '../components/common/CommonUi';
import { analyzeScriptClient } from '../utils/scriptUtils';

export function FinalExportPage() {
  const { activeContext, loadingProjects, loadingActiveProject, notify } = useStudio();
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);

  const project = activeContext?.project;
  const parts = activeContext?.parts || [];
  const blueprint = activeContext?.blueprint;

  const fullTextDocument = useMemo(() => {
    if (!project) return '';
    const header = [
      `TOONY EXPRESS — HINDI ANIMATED STORY SCRIPT`,
      `==================================================`,
      `Title: ${project.title}`,
      `Genre: ${project.genre} | Audience: ${project.targetAudience} | Tone: ${project.tone}`,
      `Total Words: ${project.totalWords} | Est. Duration: ${project.estimatedMinutes} min`,
      project.moralMessage ? `Moral: ${project.moralMessage}` : '',
      `==================================================`,
      '',
    ]
      .filter(Boolean)
      .join('\n');

    const body = parts
      .map(
        (p) =>
          `\n--- भाग ${p.partNumber}: ${p.title} (${p.wordCount} words) ---\n\n${p.scriptContent.trim() || '[अभी स्क्रिप्ट नहीं लिखी गई है]'}`
      )
      .join('\n\n');

    return `${header}\n${body}\n`;
  }, [project, parts]);

  const metrics = useMemo(() => analyzeScriptClient(fullTextDocument), [fullTextDocument]);

  if (!project) {
    return (
      <div className="flex flex-col gap-6">
        <header className="pb-4 border-b border-dark-outline-variant/40">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 7 · Final Export
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface mt-1">
            Final Script Preview & Export
          </h1>
        </header>
        {loadingProjects || loadingActiveProject ? (
          <LoadingProjectState label="Loading script export..." />
        ) : (
          <EmptyProjectState />
        )}
      </div>
    );
  }

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(fullTextDocument);
      setCopied(true);
      notify('Complete Hindi script copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('Clipboard permission blocked. Please select and copy manually.', 'error');
    }
  };

  const handleDownloadTxt = () => {
    const safeName = project.title.replace(/[^\w\u0900-\u097F-]+/g, '_').slice(0, 50) || 'story';
    const blob = new Blob(['\uFEFF' + fullTextDocument], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}_toony_express.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Downloaded UTF-8 Hindi script (.txt).', 'success');
  };

  const handleDownloadPdf = async () => {
    if (!pdfContainerRef.current) return;
    setExportingPdf(true);
    try {
      const blocks = Array.from(
        pdfContainerRef.current.querySelectorAll<HTMLElement>('[data-pdf-block]')
      );
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const printableWidth = pageWidth - margin * 2;
      const printableHeight = pageHeight - margin * 2;

      let cursorMm = margin;

      for (const block of blocks) {
        const blockCanvas = await html2canvas(block, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
        });

        const pxPerMm = blockCanvas.width / printableWidth;
        const blockHeightMm = blockCanvas.height / pxPerMm;

        if (cursorMm > margin && cursorMm + blockHeightMm > pageHeight - margin && blockHeightMm <= printableHeight) {
          pdf.addPage();
          cursorMm = margin;
        }

        let srcY = 0;
        while (srcY < blockCanvas.height) {
          const remainingMm = pageHeight - margin - cursorMm;
          if (remainingMm < 14) {
            pdf.addPage();
            cursorMm = margin;
          }
          const availMm = pageHeight - margin - cursorMm;
          const sliceHeightPx = Math.min(
            blockCanvas.height - srcY,
            Math.max(1, Math.floor(availMm * pxPerMm))
          );

          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = blockCanvas.width;
          sliceCanvas.height = sliceHeightPx;
          const ctx = sliceCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              blockCanvas,
              0,
              srcY,
              blockCanvas.width,
              sliceHeightPx,
              0,
              0,
              blockCanvas.width,
              sliceHeightPx
            );
          }

          const sliceMm = sliceHeightPx / pxPerMm;
          pdf.addImage(
            sliceCanvas.toDataURL('image/png'),
            'PNG',
            margin,
            cursorMm,
            printableWidth,
            sliceMm
          );

          srcY += sliceHeightPx;
          cursorMm += sliceMm;

          if (srcY < blockCanvas.height) {
            pdf.addPage();
            cursorMm = margin;
          }
        }

        cursorMm += 4;
      }

      const safeName = project.title.replace(/[^\w\u0900-\u097F-]+/g, '_').slice(0, 50) || 'story';
      pdf.save(`${safeName}_toony_express.pdf`);
      notify('Exported Devanagari-preserved PDF!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'PDF export failed', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const jumpToPart = (partNumber: number) => {
    const el = document.getElementById(`export-part-${partNumber}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-dark-outline-variant/40">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-secondary uppercase tracking-wide">
            Step 7 · Final Export
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-script text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
              {project.title}
            </h1>
            <StatusBadge status={project.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-dark-on-surface-variant tabular-nums">
            <span>
              Total Words: <strong className="text-dark-primary">{project.totalWords}</strong>
            </span>
            <span>
              Est. Duration:{' '}
              <strong className="text-dark-on-surface">{project.estimatedMinutes} min</strong>
            </span>
            <span>
              Balance:{' '}
              <strong className="text-dark-on-surface">
                {metrics.narrationRatio}% Narration / {metrics.dialogueRatio}% Dialogue
              </strong>
            </span>
            <span>
              Audit:{' '}
              <strong className="text-success">
                {project.latestAuditScore !== null ? `${project.latestAuditScore} / 10` : 'Pending'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyAll}
            className="px-4 py-2.5 rounded-md bg-dark-surface-container-high text-dark-on-surface font-label text-label-md hover:bg-dark-surface-bright flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Complete Script'}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-4 py-2.5 rounded-md bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-md hover:opacity-90 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Download TXT
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleDownloadPdf}
            className="px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-dark-primary-container flex items-center gap-2 disabled:opacity-60"
          >
            {exportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exportingPdf ? 'Rendering PDF...' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print Script"
            className="p-2.5 rounded-md bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface border border-dark-outline-variant/50"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </header>

      {parts.length === 0 ? (
        <div className="p-8 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 text-center flex flex-col items-center gap-3">
          <Share2 className="w-8 h-8 text-dark-secondary" />
          <p className="font-body text-body-md text-dark-on-surface-variant">
            No script parts exist for this project yet. Write your script in Script Studio first.
          </p>
          <Link
            to="/studio"
            className="px-4 py-2 rounded-md bg-dark-primary text-dark-on-primary font-label text-label-md"
          >
            Open Script Studio
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mobile Horizontal Part Jump Bar */}
          <div className="no-print lg:hidden flex items-center gap-2 overflow-x-auto pb-1">
            {parts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => jumpToPart(p.partNumber)}
                className="px-3 py-1.5 rounded-md bg-dark-surface-container-low border border-dark-outline-variant/50 text-dark-on-surface font-script text-body-sm shrink-0"
              >
                P{p.partNumber}: {p.title}
              </button>
            ))}
          </div>

          {/* Part-Wise Jump Navigation */}
          <aside className="no-print lg:col-span-3 lg:sticky lg:top-6 p-4 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant/60 flex flex-col gap-3">
            <h2 className="font-label text-label-md text-dark-secondary uppercase tracking-wider">
              Part Navigation
            </h2>
            <nav className="flex flex-col gap-1.5">
              {parts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => jumpToPart(p.partNumber)}
                  className="text-left px-3 py-2 rounded-md bg-dark-surface-container hover:bg-dark-surface-container-high border border-dark-outline-variant/40 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="font-script text-body-sm text-dark-on-surface truncate">
                    {p.partNumber}. {p.title}
                  </span>
                  <span className="font-mono text-[11px] text-dark-on-surface-variant shrink-0 tabular-nums">
                    {p.wordCount}w
                  </span>
                </button>
              ))}
            </nav>

            {blueprint && blueprint.characters.length > 0 && (
              <div className="pt-3 border-t border-dark-outline-variant/40 flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-dark-outline uppercase">
                  Cast List
                </span>
                {blueprint.characters.map((c) => (
                  <span key={c.id} className="font-script text-body-sm text-dark-on-surface-variant">
                    • {c.name} ({c.role})
                  </span>
                ))}
              </div>
            )}
          </aside>

          {/* Complete Formatted Script Preview */}
          <article className="print-only-script lg:col-span-9 p-6 md:p-10 rounded-lg bg-dark-surface-container-lowest border border-dark-outline-variant/60 flex flex-col gap-8">
            <div className="pb-6 border-b border-dark-outline-variant/40 flex flex-col gap-2">
              <span className="font-label text-label-sm text-dark-secondary uppercase tracking-widest">
                Toony Express Production Script
              </span>
              <h2 className="font-script text-headline-lg text-dark-on-surface">{project.title}</h2>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                {project.genre} · Audience {project.targetAudience} · {project.language} ·{' '}
                {project.totalWords.toLocaleString()} words (~{project.estimatedMinutes} min)
              </p>
            </div>

            {parts.map((part) => (
              <section
                key={part.id}
                id={`export-part-${part.partNumber}`}
                className="flex flex-col gap-4 pb-8 border-b border-dark-outline-variant/30 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-script text-headline-sm text-dark-primary">
                    भाग {part.partNumber}: {part.title}
                  </h3>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                    {part.wordCount} words · ~{part.estimatedMinutes} min
                  </span>
                </div>

                {part.scriptContent.trim() ? (
                  <div className="whitespace-pre-wrap font-script text-script-lg leading-[1.9] text-dark-on-surface">
                    {part.scriptContent}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-dark-on-surface-variant italic">
                    This part has not been drafted yet.{' '}
                    <Link to={`/studio?part=${part.partNumber}`} className="text-dark-primary underline">
                      Write in Script Studio →
                    </Link>
                  </p>
                )}
              </section>
            ))}
          </article>
        </div>
      )}

      {/* Offscreen White Paper Container for Clean Devanagari PDF Export */}
      <div
        aria-hidden="true"
        style={{ position: 'fixed', left: '-99999px', top: 0, width: '794px' }}
      >
        <div
          ref={pdfContainerRef}
          style={{
            backgroundColor: '#ffffff',
            color: '#111827',
            padding: '36px 42px',
            fontFamily: '"Noto Sans Devanagari", "Recursive", sans-serif',
            lineHeight: 1.8,
          }}
        >
          <div
            data-pdf-block="header"
            style={{ borderBottom: '2px solid #e5e7eb', paddingBottom: '14px', marginBottom: '18px' }}
          >
            <div style={{ fontSize: '11px', color: '#4b5563', letterSpacing: '1px', textTransform: 'uppercase' }}>
              Toony Express — AI Hindi Story Creation Studio
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: 700, margin: '6px 0', color: '#111827' }}>
              {project.title}
            </h1>
            <div style={{ fontSize: '12px', color: '#374151' }}>
              Genre: {project.genre} | Audience: {project.targetAudience} | Words: {project.totalWords} |
              Duration: ~{project.estimatedMinutes} min
            </div>
          </div>

          {parts.map((part) => (
            <div key={part.id} data-pdf-block={`part-${part.partNumber}`} style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#92400e', marginBottom: '10px' }}>
                भाग {part.partNumber}: {part.title}
              </h2>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: '13.5px', color: '#111827' }}>
                {part.scriptContent}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
