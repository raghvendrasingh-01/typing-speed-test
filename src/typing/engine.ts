import type { LessonState, CharStats, WpmSample } from "./types";
import { CHAR_PROGRESSION } from "./storage";
import { generateWords, getRandomQuote, getRandomCodeSnippet } from "./words";

export const ACCURACY_THRESHOLD = 0.85;
export const MIN_ATTEMPTS_TO_UNLOCK = 20;

export const generateAdaptiveLesson = (state: LessonState, length = 220): string => {
  const { activeChars, charStats } = state;
  const words: string[] = [];

  const charWeights: Record<string, number> = {};
  let totalWeight = 0;

  activeChars.forEach((char) => {
    const stats = charStats[char] || { attempts: 0, errors: 0 };
    const accuracy = stats.attempts > 0 ? 1 - stats.errors / stats.attempts : 0.5;
    const weight = Math.max(0.2, 1.5 - accuracy);
    charWeights[char] = weight;
    totalWeight += weight;
  });

  const selectChar = (r: number): string => {
    let threshold = r * totalWeight;
    for (const char of activeChars) {
      threshold -= charWeights[char];
      if (threshold <= 0) return char;
    }
    return activeChars[0];
  };

  let charCount = 0;
  while (charCount < length) {
    const wordLength = 3 + Math.floor(Math.random() * 5);
    let word = "";
    for (let i = 0; i < wordLength && charCount + word.length < length; i++) {
      word += selectChar(Math.random());
    }
    words.push(word);
    charCount += word.length + 1;
  }

  return words.join(" ");
};

export const generateDrillLesson = (
  weakChars: string[],
  activeChars: string[],
  length = 180
): string => {
  const targets = weakChars.length > 0 ? weakChars : activeChars;
  const support = activeChars.length > 0 ? activeChars : targets;
  const pool = Array.from(new Set([...targets, ...support]));
  const weights: Record<string, number> = {};
  let totalWeight = 0;

  pool.forEach((ch) => {
    const w = targets.includes(ch) ? 4.2 : 0.7;
    weights[ch] = w;
    totalWeight += w;
  });

  const pick = (r: number): string => {
    let threshold = r * totalWeight;
    for (const ch of pool) {
      threshold -= weights[ch];
      if (threshold <= 0) return ch;
    }
    return pool[0];
  };

  const words: string[] = [];
  let charCount = 0;
  while (charCount < length) {
    const wordLength = 3 + Math.floor(Math.random() * 4);
    let word = "";
    for (let i = 0; i < wordLength && charCount + word.length < length; i++) {
      word += pick(Math.random());
    }
    words.push(word);
    charCount += word.length + 1;
  }

  return words.join(" ");
};

export interface GeneratedTest {
  text: string;
  source?: string;
}

export const generateTest = (
  mode: string,
  state: LessonState,
  opts: { wordCount: number; punctuation: boolean; numbers: boolean }
): GeneratedTest => {
  switch (mode) {
    case "words":
      return { text: generateWords({ count: opts.wordCount, punctuation: opts.punctuation, numbers: opts.numbers }) };
    case "time":
      return { text: generateWords({ count: 200, punctuation: opts.punctuation, numbers: opts.numbers }) };
    case "quote": {
      const q = getRandomQuote();
      return { text: q.text, source: q.source };
    }
    case "code": {
      const snippet = getRandomCodeSnippet();
      return { text: snippet.text, source: snippet.source };
    }
    case "adaptive":
    default:
      return { text: generateAdaptiveLesson(state) };
  }
};

export const checkForUnlock = (state: LessonState): string | null => {
  const { activeChars, charStats } = state;
  for (const char of activeChars) {
    const stats = charStats[char];
    if (!stats || stats.attempts < MIN_ATTEMPTS_TO_UNLOCK) return null;
    const accuracy = 1 - stats.errors / stats.attempts;
    if (accuracy < ACCURACY_THRESHOLD) return null;
  }
  for (const char of CHAR_PROGRESSION) {
    if (!activeChars.includes(char)) return char;
  }
  return null;
};

export const getWeakChars = (
  charStats: Record<string, CharStats>,
  activeChars: string[]
): string[] => {
  return activeChars
    .filter((char) => {
      const stats = charStats[char];
      if (!stats || stats.attempts < 5) return false;
      return 1 - stats.errors / stats.attempts < ACCURACY_THRESHOLD;
    })
    .sort((a, b) => {
      const aAcc = charStats[a] ? 1 - charStats[a].errors / charStats[a].attempts : 1;
      const bAcc = charStats[b] ? 1 - charStats[b].errors / charStats[b].attempts : 1;
      return aAcc - bAcc;
    })
    .slice(0, 5);
};

export const computeConsistency = (samples: WpmSample[]): number => {
  const raws = samples.map((s) => s.raw).filter((r) => r > 0);
  if (raws.length < 2) return 100;
  const mean = raws.reduce((a, b) => a + b, 0) / raws.length;
  if (mean === 0) return 0;
  const variance = raws.reduce((a, b) => a + (b - mean) ** 2, 0) / raws.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
};

export const getKeySpeed = (stats: CharStats | undefined): number => {
  if (!stats || stats.totalTime <= 0) return 0;
  const correct = Math.max(1, stats.attempts - stats.errors);
  const avgMs = stats.totalTime / correct;
  if (avgMs <= 0) return 0;
  return Math.round(60000 / avgMs);
};

export const getKeyAccuracy = (stats: CharStats | undefined): number => {
  if (!stats || stats.attempts === 0) return -1;
  return 1 - stats.errors / stats.attempts;
};
