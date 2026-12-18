export interface ClientScriptMetrics {
  wordCount: number;
  narrationRatio: number;
  dialogueRatio: number;
  estimatedMinutes: number;
}

const NON_DIALOGUE_PREFIXES = ['[दृश्य', '[संगीत', '[कैमरा', '[ध्वनि', '[विराम', 'दृश्य', 'भाग', 'नोट', '---'];

export function countHindiWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function analyzeScriptClient(scriptContent: string): ClientScriptMetrics {
  const content = scriptContent.trim();
  if (!content) {
    return { wordCount: 0, narrationRatio: 65, dialogueRatio: 35, estimatedMinutes: 0 };
  }

  const lines = content.split(/\r?\n/);
  let narrationWords = 0;
  let dialogueWords = 0;
  let expectingDialogue = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) {
      expectingDialogue = false;
      continue;
    }

    if (NON_DIALOGUE_PREFIXES.some((p) => line.startsWith(p))) {
      expectingDialogue = false;
      narrationWords += countHindiWords(line);
      continue;
    }

    if (/^(नैरेटर|कथावाचक|सूत्रधार|Narrator)\s*[:：]?$/i.test(line)) {
      expectingDialogue = false;
      continue;
    }

    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
    const wordsInLine = countHindiWords(line);
    const endsWithPunct = /[।?!.,'"”’]$/.test(line);
    const isSpeakerHeader =
      !expectingDialogue &&
      nextLine.length > 0 &&
      wordsInLine <= 4 &&
      (!endsWithPunct || /[:：]$/.test(line)) &&
      !/^(\(|\[|—|-)/.test(line);

    if (isSpeakerHeader) {
      expectingDialogue = true;
      continue;
    }

    if (expectingDialogue) dialogueWords += wordsInLine;
    else narrationWords += wordsInLine;
  }

  const totalBody = narrationWords + dialogueWords;
  const wordCount = countHindiWords(content);
  const narrationRatio = totalBody > 0 ? Math.round((narrationWords / totalBody) * 100) : 100;
  const dialogueRatio = 100 - narrationRatio;
  const estimatedMinutes = Number((wordCount / 165).toFixed(1));

  return { wordCount, narrationRatio, dialogueRatio, estimatedMinutes };
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export const GENRE_OPTIONS = [
  'Emotional Stories',
  'Suspense & Mystery',
  'Thriller',
  'Family Drama',
  'Moral Stories',
  'Heart-Touching Stories',
  'Inspirational Stories',
] as const;

export const DURATION_OPTIONS = [
  '10-15 minutes',
  '15-20 minutes',
  '20-25 minutes',
  '25-30 minutes',
  '30+ minutes',
] as const;

export const TONE_OPTIONS = [
  'Emotional & Suspenseful',
  'Dark & Mysterious',
  'Warm & Heart-Touching',
  'Gripping Thriller',
  'Moral & Reflective',
  'Uplifting & Inspirational',
] as const;
