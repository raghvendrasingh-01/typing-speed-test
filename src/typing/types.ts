export interface CharStats {
  attempts: number;
  errors: number;
  totalTime: number;
  lastPracticed: number;
}

export type TestMode = "adaptive" | "words" | "time" | "quote" | "code";

export type CaretStyle = "line" | "block" | "underline";

export type GhostWpmOption = "off" | "pb" | 60 | 80 | 100;

export type KeyboardMode = "full" | "minimal" | "hidden";

export interface LessonState {
  activeChars: string[];
  charStats: Record<string, CharStats>;
  totalSessions: number;
  totalCharsTyped: number;
  totalCorrect: number;
  bestWpm: number;
  currentStreak: number;
  lastSessionDate: string;
  history: SessionRecord[];
}

export interface SessionRecord {
  date: number;
  mode: TestMode;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  charsTyped: number;
}

export interface WpmSample {
  time: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface SessionStats {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  charsTyped: number;
  errors: number;
  weakChars: string[];
  samples: WpmSample[];
  durationSec: number;
}

export interface TestConfig {
  mode: TestMode;
  timeSec: number;
  wordCount: number;
  punctuation: boolean;
  numbers: boolean;
}
