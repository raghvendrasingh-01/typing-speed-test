import { useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

import type {
  LessonState,
  SessionStats,
  TestConfig,
  TestMode,
  WpmSample,
  SessionRecord,
  CaretStyle,
  GhostWpmOption,
  KeyboardMode,
} from "./typing/types";
import { THEMES, getTheme } from "./typing/themes";
import {
  loadState,
  saveState,
  resetState,
  loadPrefs,
  savePrefs,
  CHAR_PROGRESSION,
  type Prefs,
} from "./typing/storage";
import {
  generateTest,
  generateDrillLesson,
  checkForUnlock,
  getWeakChars,
  computeConsistency,
  getKeyAccuracy,
} from "./typing/engine";
import { playKey, playError, playUnlock, type SoundProfile } from "./typing/sound";
import WpmChart from "./components/WpmChart";
import KeyHeatmap from "./components/KeyHeatmap";
import KeybrKeyboard from "./components/KeybrKeyboard";

const Pill: React.FC<{
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  accent: string;
  sub?: string;
}> = ({ active, onClick, children, accent, sub }) => (
  <button
    type="button"
    onClick={onClick}
    className="px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-all"
    style={{
      background: active ? accent : "rgba(255,255,255,0.06)",
      color: active ? "#09090B" : sub || "rgba(245,240,230,0.68)",
    }}
  >
    {children}
  </button>
);

const StatBlock: React.FC<{
  value: string | number;
  label: string;
  color: string;
  subColor?: string;
  big?: boolean;
}> = ({ value, label, color, subColor, big }) => (
  <div className="text-center">
    <motion.div
      key={value}
      initial={{ scale: 1.08, opacity: 0.7 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.14 }}
      className={`font-mono font-bold tabular-nums ${big ? "text-5xl md:text-6xl" : "text-2xl md:text-3xl"}`}
      style={{ color }}
    >
      {value}
    </motion.div>
    <div
      className="text-[11px] font-mono uppercase tracking-wider mt-0.5"
      style={{ color: subColor || "rgba(245,240,230,0.45)" }}
    >
      {label}
    </div>
  </div>
);

const ALL_KEYS = "abcdefghijklmnopqrstuvwxyz,.;'-=[]\\/`1234567890 ".split("");

const SWITCH_OPTIONS: { id: SoundProfile; label: string }[] = [
  { id: "thock", label: "Thock" },
  { id: "tactile", label: "Tactile" },
  { id: "clicky", label: "Clicky" },
  { id: "off", label: "Off" },
];

const CARET_OPTIONS: { id: CaretStyle; label: string }[] = [
  { id: "line", label: "Line" },
  { id: "block", label: "Block" },
  { id: "underline", label: "Under" },
];

const GHOST_OPTIONS: { id: GhostWpmOption; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "pb", label: "PB" },
  { id: 60, label: "60" },
  { id: 80, label: "80" },
  { id: 100, label: "100" },
];

const Speed: React.FC = () => {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [lessonState, setLessonState] = useState<LessonState>(loadState);

  const [currentText, setCurrentText] = useState("");
  const [quoteSource, setQuoteSource] = useState<string | undefined>();
  const [typedText, setTypedText] = useState("");
  const [timeLeft, setTimeLeft] = useState(prefs.config.timeSec);
  const [isStarted, setIsStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [sessionStats, setSessionStats] = useState<SessionStats | null>(null);
  const [pressedKey, setPressedKey] = useState("");
  const [lastKeyError, setLastKeyError] = useState(false);
  const [newCharUnlocked, setNewCharUnlocked] = useState<string | null>(null);
  const [view, setView] = useState<"practice" | "progress">("practice");
  const [heatMetric, setHeatMetric] = useState<"speed" | "accuracy">("speed");
  const [liveSamples, setLiveSamples] = useState<WpmSample[]>([]);
  const [focusMode, setFocusMode] = useState(false);
  const [zenDimmed, setZenDimmed] = useState(false);
  const [tabArmed, setTabArmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [drillChars, setDrillChars] = useState<string[] | null>(null);

  const [caretPos, setCaretPos] = useState({ x: 0, y: 0, h: 32, w: 16 });
  const [ghostIndex, setGhostIndex] = useState<number | null>(null);
  const [ghostPos, setGhostPos] = useState({ x: 0, y: 0, h: 32, w: 16 });

  const theme = useMemo(() => getTheme(prefs.themeId), [prefs.themeId]);
  const { config } = prefs;

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const textBoxRef = useRef<HTMLDivElement>(null);
  const textInnerRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sampleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tabTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionErrorsRef = useRef<Record<string, number>>({});
  const sessionAttemptsRef = useRef<Record<string, number>>({});
  const sessionTimeRef = useRef<Record<string, number>>({});
  const lastKeyTimeRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const samplesRef = useRef<WpmSample[]>([]);
  const lastSampleStateRef = useRef<{ correct: number; errors: number }>({ correct: 0, errors: 0 });
  const typedRef = useRef("");
  const textRef = useRef("");

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  const updateConfig = (patch: Partial<TestConfig>) => {
    setDrillChars(null);
    setPrefs((p) => ({ ...p, config: { ...p.config, ...patch } }));
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
  };

  const buildTest = useCallback(
    (overrideDrill?: string[] | null) => {
      const activeDrill = overrideDrill !== undefined ? overrideDrill : drillChars;
      if (activeDrill && activeDrill.length > 0) {
        const text = generateDrillLesson(activeDrill, lessonState.activeChars);
        setCurrentText(text);
        textRef.current = text;
        setQuoteSource(`Drill: ${activeDrill.map((c) => c.toUpperCase()).join(" ")}`);
        return;
      }
      const { text, source } = generateTest(config.mode, lessonState, {
        wordCount: config.wordCount,
        punctuation: config.punctuation,
        numbers: config.numbers,
      });
      setCurrentText(text);
      textRef.current = text;
      setQuoteSource(source);
    },
    [config.mode, config.wordCount, config.punctuation, config.numbers, lessonState, drillChars]
  );

  useEffect(() => {
    buildTest();
  }, [config.mode, config.wordCount, config.punctuation, config.numbers, lessonState.activeChars]);

  useEffect(() => {
    setTimeLeft(config.timeSec);
  }, [config.timeSec]);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
    return () => clearTimeout(t);
  }, []);

  const resetSession = useCallback(
    (overrideDrill?: string[] | null) => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (sampleRef.current) clearInterval(sampleRef.current);
      if (tabTimeoutRef.current) clearTimeout(tabTimeoutRef.current);
      setTabArmed(false);
      setZenDimmed(false);
      setTypedText("");
      typedRef.current = "";
      setTimeLeft(config.timeSec);
      setIsStarted(false);
      setIsFinished(false);
      setSessionStats(null);
      setNewCharUnlocked(null);
      setLiveSamples([]);
      setGhostIndex(null);
      setLastKeyError(false);
      samplesRef.current = [];
      sessionErrorsRef.current = {};
      sessionAttemptsRef.current = {};
      sessionTimeRef.current = {};
      startTimeRef.current = 0;
      if (overrideDrill !== undefined) {
        setDrillChars(overrideDrill);
      }
      buildTest(overrideDrill);
      if (textBoxRef.current) textBoxRef.current.scrollTop = 0;
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
    },
    [config.timeSec, buildTest]
  );

  useEffect(() => {
    const handleMouseMove = () => {
      if (isStarted && !isFinished) {
        setZenDimmed(false);
      }
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [isStarted, isFinished]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        resetSession();
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        setTabArmed(true);
        if (tabTimeoutRef.current) clearTimeout(tabTimeoutRef.current);
        tabTimeoutRef.current = setTimeout(() => setTabArmed(false), 2500);
        return;
      }
      if (e.key === "Enter" && tabArmed) {
        e.preventDefault();
        resetSession();
        return;
      }
      if (tabArmed) {
        setTabArmed(false);
      }
      setPressedKey(e.key);
      if (
        view === "practice" &&
        !isFinished &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        (e.key.length === 1 || e.key === "Backspace")
      ) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    const handleKeyUp = () => setPressedKey("");
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isFinished, tabArmed, view, resetSession]);

  const liveStats = useMemo(() => {
    let correct = 0;
    let errors = 0;
    for (let i = 0; i < typedText.length; i++) {
      if (i < currentText.length) {
        if (typedText[i] === currentText[i]) correct++;
        else errors++;
      }
    }
    const elapsedMin =
      isStarted && startTimeRef.current > 0 ? (Date.now() - startTimeRef.current) / 60000 : 0;
    const wpm = elapsedMin > 0 ? Math.round(correct / 5 / elapsedMin) : 0;
    const rawWpm = elapsedMin > 0 ? Math.round(typedText.length / 5 / elapsedMin) : 0;
    const accuracy = typedText.length > 0 ? Math.round((correct / typedText.length) * 100) : 100;
    return { wpm, rawWpm, accuracy, correct, errors };
  }, [typedText, currentText, isStarted, timeLeft]);

  const startSampler = useCallback(() => {
    if (sampleRef.current) clearInterval(sampleRef.current);
    samplesRef.current = [];
    lastSampleStateRef.current = { correct: 0, errors: 0 };
    setLiveSamples([]);
    sampleRef.current = setInterval(() => {
      const typed = typedRef.current;
      const text = textRef.current;
      let correct = 0;
      let errors = 0;
      for (let i = 0; i < typed.length; i++) {
        if (i < text.length) {
          if (typed[i] === text[i]) correct++;
          else errors++;
        }
      }
      const elapsedSec = (Date.now() - startTimeRef.current) / 1000;
      if (elapsedSec <= 0) return;
      const elapsedMin = elapsedSec / 60;
      const wpm = Math.round(correct / 5 / elapsedMin);
      const raw = Math.round(typed.length / 5 / elapsedMin);
      const prev = lastSampleStateRef.current;
      const newErrors = Math.max(0, errors - prev.errors);
      lastSampleStateRef.current = { correct, errors };
      const sample: WpmSample = { time: Math.round(elapsedSec), wpm, raw, errors: newErrors };
      samplesRef.current = [...samplesRef.current, sample];
      setLiveSamples(samplesRef.current);
    }, 1000);
  }, []);

  const endSession = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (sampleRef.current) clearInterval(sampleRef.current);
    setIsFinished(true);
    setZenDimmed(false);

    const typed = typedRef.current;
    const text = textRef.current;
    let correct = 0;
    let errors = 0;
    for (let i = 0; i < typed.length; i++) {
      if (i < text.length) {
        if (typed[i] === text[i]) correct++;
        else errors++;
      }
    }
    const elapsedMin = Math.max(0.001, (Date.now() - startTimeRef.current) / 60000);
    const wpm = Math.round(correct / 5 / elapsedMin);
    const rawWpm = Math.round(typed.length / 5 / elapsedMin);
    const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;

    let samples = samplesRef.current;
    if (samples.length === 0) {
      samples = [{ time: Math.max(1, Math.round(elapsedMin * 60)), wpm, raw: rawWpm, errors }];
    }
    const consistency = computeConsistency(samples);

    const newCharStats = { ...lessonState.charStats };
    Object.entries(sessionAttemptsRef.current).forEach(([char, attempts]) => {
      if (!newCharStats[char]) {
        newCharStats[char] = { attempts: 0, errors: 0, totalTime: 0, lastPracticed: Date.now() };
      }
      newCharStats[char] = {
        ...newCharStats[char],
        attempts: newCharStats[char].attempts + attempts,
        errors: newCharStats[char].errors + (sessionErrorsRef.current[char] || 0),
        totalTime: newCharStats[char].totalTime + (sessionTimeRef.current[char] || 0),
        lastPracticed: Date.now(),
      };
    });

    const weakChars = getWeakChars(newCharStats, lessonState.activeChars);

    const stats: SessionStats = {
      wpm,
      rawWpm,
      accuracy,
      consistency,
      charsTyped: typed.length,
      errors,
      weakChars,
      samples,
      durationSec: Math.round(elapsedMin * 60),
    };
    setSessionStats(stats);

    const today = new Date().toISOString().split("T")[0];
    const newStreak =
      lessonState.lastSessionDate === today
        ? lessonState.currentStreak
        : lessonState.currentStreak + 1;

    const record: SessionRecord = {
      date: Date.now(),
      mode: config.mode,
      wpm,
      rawWpm,
      accuracy,
      consistency,
      charsTyped: typed.length,
    };

    const newState: LessonState = {
      ...lessonState,
      charStats: newCharStats,
      totalSessions: lessonState.totalSessions + 1,
      totalCharsTyped: lessonState.totalCharsTyped + typed.length,
      totalCorrect: lessonState.totalCorrect + correct,
      bestWpm: Math.max(lessonState.bestWpm, wpm),
      currentStreak: newStreak,
      lastSessionDate: today,
      history: [...lessonState.history, record],
    };

    if (config.mode === "adaptive" && !drillChars) {
      const unlocked = checkForUnlock(newState);
      if (unlocked) {
        newState.activeChars = [...newState.activeChars, unlocked];
        newState.charStats[unlocked] = {
          attempts: 0,
          errors: 0,
          totalTime: 0,
          lastPracticed: Date.now(),
        };
        setNewCharUnlocked(unlocked);
        playUnlock(prefs.soundProfile);
      }
    }

    setLessonState(newState);
    saveState(newState);
  }, [lessonState, config.mode, prefs.soundProfile, drillChars]);

  useEffect(() => {
    if (isStarted && !isFinished && config.mode === "time") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            endSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isStarted, isFinished, config.mode, endSession]);

  const effectiveGhostWpm = useMemo(() => {
    if (prefs.ghostWpm === "off") return 0;
    if (prefs.ghostWpm === "pb") return lessonState.bestWpm > 0 ? lessonState.bestWpm : 60;
    return prefs.ghostWpm;
  }, [prefs.ghostWpm, lessonState.bestWpm]);

  useEffect(() => {
    if (!isStarted || isFinished || effectiveGhostWpm <= 0 || currentText.length === 0) {
      setGhostIndex(null);
      return;
    }
    let rafId = 0;
    const charsPerSec = (effectiveGhostWpm * 5) / 60;
    const tick = () => {
      const elapsedSec = (Date.now() - startTimeRef.current) / 1000;
      const idx = Math.min(currentText.length - 1, Math.floor(elapsedSec * charsPerSec));
      setGhostIndex(idx);
      if (idx < currentText.length - 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isStarted, isFinished, effectiveGhostWpm, currentText.length]);

  const measureCaretAt = useCallback((index: number) => {
    if (currentText.length === 0) return { x: 0, y: 0, h: 32, w: 16 };
    const atEnd = index >= currentText.length;
    const targetIdx = atEnd ? currentText.length - 1 : index;
    const el = charRefs.current[targetIdx];
    if (!el) return { x: 0, y: 0, h: 32, w: 16 };
    return {
      x: atEnd ? el.offsetLeft + el.offsetWidth : el.offsetLeft,
      y: el.offsetTop,
      h: el.offsetHeight || 32,
      w: el.offsetWidth || 16,
    };
  }, [currentText.length]);

  useLayoutEffect(() => {
    const pos = measureCaretAt(typedText.length);
    setCaretPos(pos);
    if (textBoxRef.current) {
      const box = textBoxRef.current;
      const visibleBottom = box.scrollTop + box.clientHeight - 48;
      if (pos.y > visibleBottom || pos.y < box.scrollTop) {
        box.scrollTo({ top: Math.max(0, pos.y - 48), behavior: "smooth" });
      }
    }
  }, [typedText.length, currentText, prefs.caretStyle, measureCaretAt]);

  useLayoutEffect(() => {
    if (ghostIndex === null) return;
    setGhostPos(measureCaretAt(ghostIndex));
  }, [ghostIndex, measureCaretAt]);

  useEffect(() => {
    const onResize = () => {
      setCaretPos(measureCaretAt(typedText.length));
      if (ghostIndex !== null) setGhostPos(measureCaretAt(ghostIndex));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [typedText.length, ghostIndex, measureCaretAt]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isFinished) return;
    const newValue = e.target.value;
    if (newValue.length > typedText.length + 1) return;

    const now = Date.now();
    if (!isStarted) {
      setIsStarted(true);
      startTimeRef.current = now;
      lastKeyTimeRef.current = now;
      startSampler();
    }
    setZenDimmed(true);

    if (newValue.length > typedText.length) {
      const idx = newValue.length - 1;
      const typedRaw = newValue[idx];
      const expectedRaw = currentText[idx];
      const expectedKey = expectedRaw?.toLowerCase();
      const delta = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      const isCorrect = expectedRaw !== undefined && typedRaw === expectedRaw;
      setLastKeyError(!isCorrect);

      if (expectedKey && expectedKey !== " ") {
        sessionAttemptsRef.current[expectedKey] = (sessionAttemptsRef.current[expectedKey] || 0) + 1;
        if (!isCorrect) {
          sessionErrorsRef.current[expectedKey] = (sessionErrorsRef.current[expectedKey] || 0) + 1;
          playError(prefs.soundProfile);
        } else {
          if (delta > 0 && delta < 2000) {
            sessionTimeRef.current[expectedKey] = (sessionTimeRef.current[expectedKey] || 0) + delta;
          }
          playKey(prefs.soundProfile, typedRaw);
        }
      } else {
        if (!isCorrect) playError(prefs.soundProfile);
        else playKey(prefs.soundProfile, typedRaw);
      }
    } else {
      setLastKeyError(false);
    }

    setTypedText(newValue);
    typedRef.current = newValue;

    if (config.mode !== "time" && newValue.length >= currentText.length) {
      endSession();
    }
  };

  const handleResetProgress = () => {
    setLessonState(resetState());
    resetSession(null);
  };

  const handleDrillWeakKeys = () => {
    const fallbackWeak = getWeakChars(lessonState.charStats, lessonState.activeChars);
    const targets =
      sessionStats && sessionStats.weakChars.length > 0
        ? sessionStats.weakChars
        : fallbackWeak.length > 0
          ? fallbackWeak
          : lessonState.activeChars.slice(0, 4);
    resetSession(targets);
  };

  const handleCopyResult = async () => {
    if (!sessionStats) return;
    const summary = `KeyPulse • ${sessionStats.wpm} WPM • ${sessionStats.accuracy}% Acc • ${sessionStats.consistency}% Consistency`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const progressPercent = (lessonState.activeChars.length / CHAR_PROGRESSION.length) * 100;
  const nextKey = currentText[typedText.length] ?? "";
  const keyboardActiveChars = config.mode === "adaptive" && !drillChars ? lessonState.activeChars : ALL_KEYS;

  const modeLabels: Record<TestMode, string> = {
    adaptive: "adaptive",
    words: "words",
    time: "time",
    quote: "quote",
    code: "code",
  };

  const chromeOpacityClass = focusMode || zenDimmed ? "opacity-15 hover:opacity-100" : "opacity-100";

  return (
    <div
      className="relative min-h-screen overflow-x-hidden transition-colors duration-300"
      style={{ background: theme.bg, color: theme.text }}
    >
      <div className="relative z-10 min-h-screen flex flex-col items-center pt-5 px-4 pb-8">
        <header
          className={`w-full max-w-4xl flex items-center justify-between mb-4 transition-opacity duration-300 ${chromeOpacityClass}`}
        >
          <a
            href="https://raghvendrasingh-01.github.io/"
            className="text-xs sm:text-sm font-mono transition-opacity hover:opacity-80"
            style={{ color: theme.accent }}
          >
            ← Portfolio
          </a>

          <div className="text-center">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: theme.text }}>
              Key<span style={{ color: theme.accent }}>Pulse</span>
            </h1>
            <p className="text-[10px] font-mono uppercase tracking-[0.22em]" style={{ color: theme.sub }}>
              Adaptive Typing Studio
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusMode((f) => !f)}
              className="text-xs font-mono px-2.5 py-1 rounded-md transition-colors"
              style={{
                background: focusMode ? theme.accent + "22" : theme.bgAccent,
                color: focusMode ? theme.accent : theme.sub,
                border: `1px solid ${focusMode ? theme.accent + "66" : "rgba(245,240,230,0.08)"}`,
              }}
              title="Toggle zen focus mode"
            >
              {focusMode ? "◉ zen" : "○ zen"}
            </button>
          </div>
        </header>

        <div className={`flex gap-2 mb-4 transition-opacity duration-300 ${chromeOpacityClass}`}>
          <Pill active={view === "practice"} onClick={() => setView("practice")} accent={theme.accent} sub={theme.sub}>
            Practice
          </Pill>
          <Pill active={view === "progress"} onClick={() => setView("progress")} accent={theme.accent} sub={theme.sub}>
            Progress
          </Pill>
        </div>

        <AnimatePresence mode="wait">
          {view === "practice" ? (
            <motion.div
              key="practice"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-4xl"
            >
              <div
                className={`flex flex-wrap items-center justify-center gap-2 mb-4 p-2 rounded-xl transition-opacity duration-300 ${chromeOpacityClass}`}
                style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
              >
                {(["adaptive", "words", "time", "quote", "code"] as TestMode[]).map((m) => (
                  <Pill
                    key={m}
                    active={config.mode === m && !drillChars}
                    onClick={() => updateConfig({ mode: m })}
                    accent={theme.accent}
                    sub={theme.sub}
                  >
                    {modeLabels[m]}
                  </Pill>
                ))}

                {config.mode === "time" && (
                  <>
                    <div className="w-px h-4 mx-1" style={{ background: theme.sub + "44" }} />
                    {[15, 30, 60, 120].map((t) => (
                      <Pill
                        key={t}
                        active={config.timeSec === t}
                        onClick={() => updateConfig({ timeSec: t })}
                        accent={theme.accent}
                        sub={theme.sub}
                      >
                        {t}s
                      </Pill>
                    ))}
                  </>
                )}

                {config.mode === "words" && (
                  <>
                    <div className="w-px h-4 mx-1" style={{ background: theme.sub + "44" }} />
                    {[10, 25, 50, 100].map((w) => (
                      <Pill
                        key={w}
                        active={config.wordCount === w}
                        onClick={() => updateConfig({ wordCount: w })}
                        accent={theme.accent}
                        sub={theme.sub}
                      >
                        {w}
                      </Pill>
                    ))}
                  </>
                )}

                {(config.mode === "words" || config.mode === "time") && (
                  <>
                    <div className="w-px h-4 mx-1" style={{ background: theme.sub + "44" }} />
                    <Pill
                      active={config.punctuation}
                      onClick={() => updateConfig({ punctuation: !config.punctuation })}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      @ punct
                    </Pill>
                    <Pill
                      active={config.numbers}
                      onClick={() => updateConfig({ numbers: !config.numbers })}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      # num
                    </Pill>
                  </>
                )}

                <div className="w-px h-4 mx-1" style={{ background: theme.sub + "44" }} />

                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-mono px-1" style={{ color: theme.sub }}>
                    ghost
                  </span>
                  {GHOST_OPTIONS.map((g) => (
                    <Pill
                      key={String(g.id)}
                      active={prefs.ghostWpm === g.id}
                      onClick={() => setPrefs((p) => ({ ...p, ghostWpm: g.id }))}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      {g.label}
                    </Pill>
                  ))}
                </div>
              </div>

              <div className="flex justify-center gap-8 md:gap-12 mb-4">
                {config.mode === "time" && (
                  <StatBlock value={timeLeft} label="time" color={theme.accent} subColor={theme.sub} />
                )}
                <StatBlock value={liveStats.wpm} label="wpm" color={theme.text} subColor={theme.sub} />
                <StatBlock value={`${liveStats.accuracy}%`} label="acc" color={theme.text} subColor={theme.sub} />
                {config.mode === "adaptive" && (
                  <StatBlock
                    value={lessonState.currentStreak}
                    label="streak"
                    color={theme.accent}
                    subColor={theme.sub}
                  />
                )}
              </div>

              {isStarted && !isFinished && liveSamples.length > 1 && (
                <div
                  className="mb-3 rounded-xl p-2"
                  style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
                >
                  <WpmChart samples={liveSamples} theme={theme} height={110} />
                </div>
              )}

              {config.mode === "adaptive" && !drillChars && !isStarted && (
                <div className={`flex items-center gap-1.5 flex-wrap justify-center mb-3 transition-opacity duration-300 ${chromeOpacityClass}`}>
                  <span className="text-xs font-mono mr-1" style={{ color: theme.sub }}>
                    Active keys:
                  </span>
                  {lessonState.activeChars.map((char) => {
                    const acc = getKeyAccuracy(lessonState.charStats[char]);
                    const c =
                      acc < 0 ? theme.sub : acc >= 0.9 ? theme.correct : acc >= 0.7 ? "#F59E0B" : theme.error;
                    return (
                      <span
                        key={char}
                        className="w-7 h-7 rounded-md flex items-center justify-center font-mono text-xs font-bold"
                        style={{ border: `1px solid ${c}`, color: c, background: theme.bgAccent }}
                      >
                        {char.toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              )}

              {drillChars && (
                <div className="flex items-center justify-center gap-2 mb-2.5">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold"
                    style={{ background: theme.accent + "22", color: theme.accent, border: `1px solid ${theme.accent}55` }}
                  >
                    Focused Drill: {drillChars.map((c) => c.toUpperCase()).join(" · ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => resetSession(null)}
                    className="text-xs font-mono underline opacity-75 hover:opacity-100"
                    style={{ color: theme.sub }}
                  >
                    exit drill
                  </button>
                </div>
              )}

              <div
                ref={textBoxRef}
                onClick={() => inputRef.current?.focus({ preventScroll: true })}
                className="relative p-5 sm:p-6 mb-4 rounded-2xl cursor-text max-h-[210px] overflow-y-auto"
                style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.08)" }}
              >
                <div
                  ref={textInnerRef}
                  className={`relative font-mono leading-relaxed tracking-wide break-words ${
                    config.mode === "code" ? "text-lg sm:text-xl" : "text-xl sm:text-2xl md:text-[26px]"
                  }`}
                >
                  {ghostIndex !== null && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 rounded-sm opacity-40"
                      style={{
                        width: 2,
                        height: ghostPos.h,
                        background: theme.correct,
                        transform: `translate3d(${ghostPos.x}px, ${ghostPos.y}px, 0)`,
                        transition: "transform 90ms linear",
                      }}
                    />
                  )}

                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 left-0 rounded-sm ${
                      !isStarted ? "kp-caret-blink" : ""
                    }`}
                    style={{
                      width:
                        prefs.caretStyle === "line"
                          ? 2
                          : caretPos.w,
                      height:
                        prefs.caretStyle === "underline"
                          ? 3
                          : caretPos.h,
                      background:
                        prefs.caretStyle === "block"
                          ? theme.caret + "40"
                          : theme.caret,
                      border:
                        prefs.caretStyle === "block"
                          ? `1px solid ${theme.caret}`
                          : "none",
                      transform: `translate3d(${caretPos.x}px, ${
                        prefs.caretStyle === "underline"
                          ? caretPos.y + caretPos.h - 3
                          : caretPos.y
                      }px, 0)`,
                      transition: "transform 75ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />

                  {currentText.split("").map((char, index) => {
                    let color = theme.sub;
                    let bg = "transparent";
                    if (index < typedText.length) {
                      if (typedText[index] === char) {
                        color = theme.text;
                      } else {
                        color = theme.error;
                        bg = char === " " ? theme.errorExtra + "44" : theme.error + "28";
                      }
                    }
                    return (
                      <span
                        key={index}
                        ref={(el) => {
                          charRefs.current[index] = el;
                        }}
                        className="relative rounded-[2px]"
                        style={{ color, background: bg }}
                      >
                        {char}
                      </span>
                    );
                  })}
                </div>

                {quoteSource && (
                  <p className="mt-3 text-right text-xs font-mono" style={{ color: theme.sub }}>
                    — {quoteSource}
                  </p>
                )}
              </div>

              <textarea
                ref={inputRef}
                value={typedText}
                onChange={handleInput}
                disabled={isFinished}
                className="fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                onPaste={(e) => e.preventDefault()}
              />

              <div className="text-center mb-5">
                {!isStarted && !isFinished && (
                  <p className="mb-2.5 text-xs font-mono" style={{ color: theme.sub }}>
                    start typing ·{" "}
                    <kbd className="px-1.5 py-0.5 rounded" style={{ background: theme.bgAccent }}>
                      Tab
                    </kbd>{" "}
                    +{" "}
                    <kbd className="px-1.5 py-0.5 rounded" style={{ background: theme.bgAccent }}>
                      Enter
                    </kbd>{" "}
                    or{" "}
                    <kbd className="px-1.5 py-0.5 rounded" style={{ background: theme.bgAccent }}>
                      Esc
                    </kbd>{" "}
                    to restart
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => resetSession()}
                  className="px-5 py-2 rounded-xl font-mono text-sm font-semibold transition-all hover:opacity-90"
                  style={{
                    background: tabArmed ? theme.text : theme.accent,
                    color: "#09090B",
                    boxShadow: tabArmed ? `0 0 0 2px ${theme.accent}` : "none",
                  }}
                >
                  {tabArmed ? "Press Enter to Restart" : isFinished ? "Next Test" : "Restart"}
                </button>
              </div>

              <KeybrKeyboard
                charStats={lessonState.charStats}
                activeChars={keyboardActiveChars}
                theme={theme}
                nextKey={nextKey}
                pressedKey={pressedKey}
                lastKeyError={lastKeyError}
                showFingerZones={prefs.showFingerZones}
                mode={prefs.keyboardMode}
                onModeChange={(keyboardMode: KeyboardMode) => setPrefs((p) => ({ ...p, keyboardMode }))}
                onToggleFingerZones={() => setPrefs((p) => ({ ...p, showFingerZones: !p.showFingerZones }))}
              />

              <div
                className={`mt-5 flex items-center justify-center gap-3 flex-wrap transition-opacity duration-300 ${chromeOpacityClass}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: theme.sub }}>
                    theme
                  </span>
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, themeId: t.id }))}
                      className="w-5 h-5 rounded-full transition-transform hover:scale-110"
                      title={t.name}
                      style={{
                        background: t.accent,
                        outline: prefs.themeId === t.id ? `2px solid ${theme.text}` : "none",
                        outlineOffset: 2,
                      }}
                    />
                  ))}
                </div>

                <div className="w-px h-4" style={{ background: theme.sub + "44" }} />

                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider mr-1" style={{ color: theme.sub }}>
                    switch
                  </span>
                  {SWITCH_OPTIONS.map((sw) => (
                    <Pill
                      key={sw.id}
                      active={prefs.soundProfile === sw.id}
                      onClick={() => {
                        setPrefs((p) => ({ ...p, soundProfile: sw.id }));
                        if (sw.id !== "off") playKey(sw.id, "a");
                      }}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      {sw.label}
                    </Pill>
                  ))}
                </div>

                <div className="w-px h-4" style={{ background: theme.sub + "44" }} />

                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider mr-1" style={{ color: theme.sub }}>
                    caret
                  </span>
                  {CARET_OPTIONS.map((c) => (
                    <Pill
                      key={c.id}
                      active={prefs.caretStyle === c.id}
                      onClick={() => setPrefs((p) => ({ ...p, caretStyle: c.id }))}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      {c.label}
                    </Pill>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="progress"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-4xl space-y-4"
            >
              <div
                className="p-6 rounded-2xl"
                style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
              >
                <h2 className="font-display text-lg font-bold mb-4" style={{ color: theme.text }}>
                  Your Progress
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatBlock value={lessonState.totalSessions} label="sessions" color={theme.accent} subColor={theme.sub} />
                  <StatBlock value={lessonState.bestWpm} label="best wpm" color={theme.text} subColor={theme.sub} />
                  <StatBlock
                    value={`${
                      lessonState.totalCharsTyped > 0
                        ? Math.round((lessonState.totalCorrect / lessonState.totalCharsTyped) * 100)
                        : 0
                    }%`}
                    label="avg acc"
                    color={theme.text}
                    subColor={theme.sub}
                  />
                  <StatBlock value={lessonState.currentStreak} label="streak" color={theme.accent} subColor={theme.sub} />
                </div>
              </div>

              <div
                className="p-6 rounded-2xl"
                style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold" style={{ color: theme.text }}>
                    Keyboard Heatmap
                  </h2>
                  <div className="flex gap-2">
                    <Pill
                      active={heatMetric === "speed"}
                      onClick={() => setHeatMetric("speed")}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      speed
                    </Pill>
                    <Pill
                      active={heatMetric === "accuracy"}
                      onClick={() => setHeatMetric("accuracy")}
                      accent={theme.accent}
                      sub={theme.sub}
                    >
                      accuracy
                    </Pill>
                  </div>
                </div>
                <KeyHeatmap
                  charStats={lessonState.charStats}
                  activeChars={lessonState.activeChars}
                  theme={theme}
                  metric={heatMetric}
                />
                <p className="mt-3 text-center text-xs font-mono" style={{ color: theme.sub }}>
                  {Math.round(progressPercent)}% of adaptive keys unlocked
                </p>
              </div>

              {lessonState.history.length > 1 && (
                <div
                  className="p-6 rounded-2xl"
                  style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
                >
                  <h2 className="font-display text-lg font-bold mb-3" style={{ color: theme.text }}>
                    WPM History
                  </h2>
                  <WpmChart
                    theme={theme}
                    samples={lessonState.history.slice(-30).map((h, i) => ({
                      time: i + 1,
                      wpm: h.wpm,
                      raw: h.rawWpm,
                      errors: 0,
                    }))}
                    height={160}
                  />
                </div>
              )}

              {getWeakChars(lessonState.charStats, lessonState.activeChars).length > 0 && (
                <div
                  className="p-6 rounded-2xl"
                  style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
                >
                  <h2 className="font-display text-lg font-bold mb-3" style={{ color: theme.text }}>
                    Focus on These Keys
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {getWeakChars(lessonState.charStats, lessonState.activeChars).map((char) => {
                      const acc = Math.round(getKeyAccuracy(lessonState.charStats[char]) * 100);
                      return (
                        <div
                          key={char}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg font-mono"
                          style={{ background: theme.error + "20", border: `1px solid ${theme.error}44` }}
                        >
                          <span className="text-base font-bold" style={{ color: theme.text }}>
                            {char.toUpperCase()}
                          </span>
                          <span className="text-xs" style={{ color: theme.error }}>
                            {acc}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="px-4 py-2 rounded-lg text-xs font-mono transition-all hover:opacity-80"
                  style={{ background: theme.error + "22", color: theme.error }}
                >
                  Reset All Progress
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {sessionStats && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              style={{ background: "rgba(0,0,0,0.72)" }}
            >
              <motion.div
                initial={{ scale: 0.96, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.96, y: 16 }}
                className="w-full max-w-2xl rounded-2xl p-6 md:p-7"
                style={{ background: theme.bg, border: `1px solid ${theme.sub}44` }}
              >
                <div className="flex items-start gap-6 mb-5 flex-wrap">
                  <div className="flex flex-col gap-3">
                    <StatBlock value={sessionStats.wpm} label="wpm" color={theme.accent} subColor={theme.sub} big />
                    <StatBlock value={`${sessionStats.accuracy}%`} label="acc" color={theme.text} subColor={theme.sub} />
                  </div>
                  <div className="flex-1 min-w-[260px]">
                    <WpmChart samples={sessionStats.samples} theme={theme} height={170} />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 font-mono">
                  <div className="text-center p-3 rounded-xl" style={{ background: theme.bgAccent }}>
                    <div className="text-xl font-bold" style={{ color: theme.text }}>
                      {sessionStats.rawWpm}
                    </div>
                    <div className="text-[11px] uppercase" style={{ color: theme.sub }}>
                      raw
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl" style={{ background: theme.bgAccent }}>
                    <div className="text-xl font-bold" style={{ color: theme.text }}>
                      {sessionStats.consistency}%
                    </div>
                    <div className="text-[11px] uppercase" style={{ color: theme.sub }}>
                      consistency
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl" style={{ background: theme.bgAccent }}>
                    <div className="text-xl font-bold" style={{ color: theme.text }}>
                      {sessionStats.charsTyped}
                    </div>
                    <div className="text-[11px] uppercase" style={{ color: theme.sub }}>
                      chars
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl" style={{ background: theme.bgAccent }}>
                    <div className="text-xl font-bold" style={{ color: theme.error }}>
                      {sessionStats.errors}
                    </div>
                    <div className="text-[11px] uppercase" style={{ color: theme.sub }}>
                      errors
                    </div>
                  </div>
                </div>

                {sessionStats.weakChars.length > 0 && (
                  <div
                    className="mb-4 px-3.5 py-2.5 rounded-xl flex items-center justify-between flex-wrap gap-2"
                    style={{ background: theme.bgAccent, border: "1px solid rgba(245,240,230,0.06)" }}
                  >
                    <span className="text-xs font-mono" style={{ color: theme.sub }}>
                      Weak Keys:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {sessionStats.weakChars.map((ch) => (
                        <span
                          key={ch}
                          className="px-2 py-0.5 rounded font-mono text-xs font-bold"
                          style={{ background: theme.error + "22", color: theme.error }}
                        >
                          {ch.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {newCharUnlocked && (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="text-center mb-4 p-3 rounded-xl font-mono"
                    style={{ background: theme.accent + "22", border: `1px solid ${theme.accent}` }}
                  >
                    <span className="text-sm" style={{ color: theme.text }}>
                      New key unlocked:{" "}
                    </span>
                    <span className="text-xl font-bold" style={{ color: theme.accent }}>
                      {newCharUnlocked.toUpperCase()}
                    </span>
                  </motion.div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={handleDrillWeakKeys}
                    className="px-3 py-2.5 rounded-xl font-semibold transition-all hover:opacity-90"
                    style={{
                      background: theme.error + "22",
                      color: theme.error,
                      border: `1px solid ${theme.error}44`,
                    }}
                  >
                    Drill Weak Keys
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyResult}
                    className="px-3 py-2.5 rounded-xl font-semibold transition-all hover:opacity-90"
                    style={{
                      background: copied ? theme.correct + "22" : theme.bgAccent,
                      color: copied ? theme.correct : theme.text,
                      border: `1px solid ${copied ? theme.correct + "55" : "rgba(245,240,230,0.08)"}`,
                    }}
                  >
                    {copied ? "Copied!" : "Copy Result"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionStats(null);
                      setView("progress");
                    }}
                    className="px-3 py-2.5 rounded-xl transition-all hover:opacity-85"
                    style={{ background: theme.bgAccent, color: theme.text }}
                  >
                    View Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => resetSession(null)}
                    className="px-3 py-2.5 rounded-xl font-semibold transition-all hover:opacity-90"
                    style={{ background: theme.accent, color: "#09090B" }}
                  >
                    Next (Esc)
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Speed;
