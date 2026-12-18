export interface ScriptMetrics {
  wordCount: number;
  narrationWords: number;
  dialogueWords: number;
  narrationRatio: number;
  dialogueRatio: number;
  estimatedMinutes: number;
}

const NON_DIALOGUE_LINE_PREFIXES = [
  '[दृश्य',
  '[संगीत',
  '[कैमरा',
  '[ध्वनि',
  '[विराम',
  'दृश्य',
  'भाग',
  'नोट',
  '---',
];

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/**
 * Computes script metrics following Toony Express formatting rules:
 * - Character name appears on its own short line (often ending with ':' or standalone <= 4 words without punctuation)
 * - Dialogue appears on the immediate line(s) underneath until an empty line or narration cue
 */
export function computeScriptMetrics(scriptContent: string): ScriptMetrics {
  const content = scriptContent.trim();
  if (!content) {
    return {
      wordCount: 0,
      narrationWords: 0,
      dialogueWords: 0,
      narrationRatio: 65,
      dialogueRatio: 35,
      estimatedMinutes: 0,
    };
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

    const isStageOrCue = NON_DIALOGUE_LINE_PREFIXES.some((prefix) =>
      line.startsWith(prefix)
    );

    if (isStageOrCue) {
      expectingDialogue = false;
      narrationWords += countWords(line);
      continue;
    }

    // Detect character speaker cue line:
    // Either "नैरेटर:" / "राघव (धीमी आवाज में):" or short standalone name line followed by dialogue line
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
    const isNarratorLabel =
      /^(नैरेटर|कथावाचक|सूत्रधार|Narrator)\s*[:：]?$/i.test(line);

    if (isNarratorLabel) {
      expectingDialogue = false;
      continue;
    }

    const wordsInLine = countWords(line);
    const endsWithDialoguePunctuation = /[।?!.,'"”’]$/.test(line);
    const looksLikeSpeakerHeader =
      !expectingDialogue &&
      nextLine.length > 0 &&
      wordsInLine <= 4 &&
      (!endsWithDialoguePunctuation || /[:：]$/.test(line)) &&
      !/^(\(|\[|—|-)/.test(line);

    if (looksLikeSpeakerHeader) {
      expectingDialogue = true;
      continue;
    }

    if (expectingDialogue) {
      dialogueWords += wordsInLine;
    } else {
      narrationWords += wordsInLine;
    }
  }

  const totalBodyWords = narrationWords + dialogueWords;
  const wordCount = countWords(content);

  if (totalBodyWords === 0) {
    return {
      wordCount,
      narrationWords: wordCount,
      dialogueWords: 0,
      narrationRatio: 100,
      dialogueRatio: 0,
      estimatedMinutes: Number((wordCount / 165).toFixed(1)),
    };
  }

  const narrationRatio = Math.round((narrationWords / totalBodyWords) * 100);
  const dialogueRatio = 100 - narrationRatio;
  // Animated Hindi narration pace ~ 165 words per minute including dramatic pauses
  const estimatedMinutes = Number((wordCount / 165).toFixed(1));

  return {
    wordCount,
    narrationWords,
    dialogueWords,
    narrationRatio,
    dialogueRatio,
    estimatedMinutes,
  };
}
