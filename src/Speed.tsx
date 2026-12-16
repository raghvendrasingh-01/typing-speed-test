import { useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";

import type {
  LessonState,
  SessionStats,
  TestConfig,
  WpmSample,
  SessionRecord,
  CaretStyle,
  GhostWpmOption,
  KeyboardMode,
} from "./typing/types";
import { getTheme } from "./typing/themes";
import {
  loadState,
  saveState,
  resetState,
  loadPrefs,
  savePrefs,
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
import KeybrKeyboard from "./components/KeybrKeyboard";
import Masthead, { DatelineTicker } from "./components/Masthead";
import Hero from "./components/Hero";
import ControlBar from "./components/ControlBar";
import ConsoleBar from "./components/ConsoleBar";
import ProgressView from "./components/ProgressView";
import ResultCard from "./components/ResultCard";
import Counter from "./components/reactbits/Counter";
import Noise from "./components/reactbits/Noise";
import ClickSpark from "./components/reactbits/ClickSpark";
import { Kbd } from "./components/editorial";

const ALL_KEYS = "abcdefghijklmnopqrstuvwxyz,.;'-=[]\\/`1234567890 ".split("");

const STAGE_CELL_BORDERS = [
  "border-r border-b md:border-b-0",
  "border-b md:border-b-0 md:border-r",
  "border-r",
  "",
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
  const stageRef = useRef<HTMLDivElement>(null);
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
    if (isStarted && !isFinished) resetSession(null);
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
    // Touch-first devices should see the masthead before a keyboard covers it; the hero button
    // focuses the capture field inside a real gesture.
    if (window.matchMedia?.("(pointer: coarse)").matches) return;
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
    return () => clearTimeout(t);
  }, []);

  // Re-focus the capture field when returning to practice (it unmounts in the ledger view).
  useEffect(() => {
    if (view !== "practice") return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 280);
    return () => clearTimeout(t);
  }, [view]);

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

  // The hero leaves the page on the first keystroke; bring the instrument into view if it is not already.
  useEffect(() => {
    if (!isStarted) return;
    const t = window.setTimeout(() => {
      const stage = stageRef.current;
      if (!stage) return;
      if (stage.getBoundingClientRect().top > 72) {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
        stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    }, 90);
    return () => window.clearTimeout(t);
  }, [isStarted]);

  const handleViewChange = useCallback(
    (nextView: "practice" | "progress") => {
      if (nextView === view) return;
      if (isStarted && !isFinished) resetSession(null);
      setView(nextView);
    },
    [view, isStarted, isFinished, resetSession]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        resetSession();
        return;
      }
      if (e.key === "Tab") {
        const active = document.activeElement;
        const onControl =
          active instanceof HTMLElement && active.matches("button, a[href], [role='button']");
        // Let keyboard users tab through buttons/links; keep Tab + Enter as an in-stage reset shortcut.
        if (view !== "practice" || isFinished || e.shiftKey || onControl) {
          setTabArmed(false);
          if (tabTimeoutRef.current) clearTimeout(tabTimeoutRef.current);
          return;
        }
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
      const activeEl = document.activeElement;
      const onControl =
        activeEl instanceof HTMLElement &&
        activeEl.matches("button, a[href], [role='button'], select, input, textarea");
      // A focused control owns Space (button activation, page scroll). Any other printable key
      // still counts as "start typing" from wherever the user is.
      if (e.key === " " && onControl && activeEl !== inputRef.current) {
        return;
      }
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
    const elapsedSec =
      isStarted && startTimeRef.current > 0
        ? Math.max(1, (Date.now() - startTimeRef.current) / 1000)
        : 0;
    const elapsedMin = elapsedSec / 60;
    const wpm = elapsedMin > 0 ? Math.round(correct / 5 / elapsedMin) : 0;
    const rawWpm = elapsedMin > 0 ? Math.round(typedText.length / 5 / elapsedMin) : 0;
    const accuracy = typedText.length > 0 ? Math.round((correct / typedText.length) * 100) : 100;
    return { wpm, rawWpm, accuracy, correct, errors };
  }, [typedText, currentText, isStarted, liveSamples, timeLeft]);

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
    if (!isStarted || isFinished || config.mode !== "time") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isStarted, isFinished, config.mode]);

  // End exactly once when the clock runs out — kept out of the interval updater so React can
  // double-invoke updaters in development without logging a session twice.
  useEffect(() => {
    if (!isStarted || isFinished || config.mode !== "time" || timeLeft > 0) return;
    endSession();
  }, [timeLeft, isStarted, isFinished, config.mode, endSession]);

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

  const measureCaretAt = useCallback(
    (index: number) => {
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
    },
    [currentText.length]
  );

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

  const handleDrillWeakKeys = (targetsOverride?: string[]) => {
    let targets = targetsOverride;
    if (!targets || targets.length === 0) {
      const fallbackWeak = getWeakChars(lessonState.charStats, lessonState.activeChars);
      targets =
        sessionStats && sessionStats.weakChars.length > 0
          ? sessionStats.weakChars
          : fallbackWeak.length > 0
            ? fallbackWeak
            : lessonState.activeChars.slice(0, 4);
    }
    setView("practice");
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

  const handleSoundChange = (id: SoundProfile) => {
    setPrefs((p) => ({ ...p, soundProfile: id }));
    if (id !== "off") playKey(id, "a");
  };

  const handleBegin = () => {
    inputRef.current?.focus({ preventScroll: true });
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    stageRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const nextKey = currentText[typedText.length] ?? "";
  const keyboardActiveChars = config.mode === "adaptive" && !drillChars ? lessonState.activeChars : ALL_KEYS;

  const showHero =
    view === "practice" && !isStarted && !isFinished && !sessionStats && !drillChars;
  const chromeOpacityClass = focusMode || zenDimmed ? "opacity-15 hover:opacity-100" : "opacity-100";

  const stageProgress =
    config.mode === "time"
      ? config.timeSec > 0
        ? Math.max(0, Math.min(100, ((config.timeSec - timeLeft) / config.timeSec) * 100))
        : 0
      : currentText.length > 0
        ? Math.max(0, Math.min(100, (Math.min(typedText.length, currentText.length) / currentText.length) * 100))
        : 0;

  const stageStatus = isFinished ? "Session complete" : isStarted ? "Live session" : "Instrument ready";
  const stageDotColor = isStarted && !isFinished ? theme.accent : isFinished ? theme.correct : theme.sub;

  const stageStats: {
    label: string;
    value: number;
    color: string;
    suffix?: string;
    minDigits?: number;
  }[] = [
    { label: "WPM", value: liveStats.wpm, color: theme.accent },
    { label: "Accuracy", value: liveStats.accuracy, suffix: "%", color: theme.text },
  ];

  if (config.mode === "time") {
    stageStats.push({
      label: "Time left",
      value: timeLeft,
      color: theme.text,
      minDigits: Math.max(2, String(config.timeSec).length),
    });
    stageStats.push({ label: "Chars typed", value: typedText.length, color: theme.text });
  } else if (config.mode === "adaptive") {
    stageStats.push({ label: "Streak", value: lessonState.currentStreak, color: theme.text });
    stageStats.push({ label: "Keys unlocked", value: lessonState.activeChars.length, color: theme.text });
  } else {
    stageStats.push({ label: "Chars typed", value: typedText.length, color: theme.text });
    stageStats.push({
      label: "Chars left",
      value: Math.max(0, currentText.length - typedText.length),
      color: theme.text,
    });
  }

  const stageSource = quoteSource
    ? `— ${quoteSource}`
    : config.mode === "adaptive"
      ? "Adaptive engine · generated live"
      : config.mode === "words"
        ? "Word bank · shuffled fresh"
        : config.mode === "time"
          ? "Word bank · race the clock"
          : "Studio passage";

  const stageSourceMobile = quoteSource
    ? `— ${quoteSource}`
    : config.mode === "adaptive"
      ? "Adaptive engine"
      : config.mode === "words" || config.mode === "time"
        ? "Word bank"
        : "Studio passage";

  return (
    <MotionConfig reducedMotion="user">
      <ClickSpark
        sparkColor={["#eb4419", "#141311", "#d9f24b"]}
        sparkSize={7}
        sparkRadius={24}
        sparkCount={9}
        sparkWidth={1.6}
        duration={460}
        easing="ease-out"
        shape="line"
        randomness={0.55}
        gravity={180}
        spread={360}
        glow={0}
        ring={false}
        layer="front"
      >
        <div className="kp-paper-bg relative min-h-screen overflow-x-hidden text-ink">
          <Noise
            opacity={0.055}
            size={1.25}
            fps={10}
            blendMode="multiply"
            contrast={0.55}
            fixed
            zIndex={60}
          />

          <DatelineTicker />

          <Masthead
            view={view}
            onViewChange={handleViewChange}
            focusMode={focusMode}
            onToggleFocus={() => setFocusMode((f) => !f)}
            chromeClass={chromeOpacityClass}
          />

          <main className="mx-auto w-full max-w-[1180px] px-4 pb-2 sm:px-6 lg:px-8">
            <AnimatePresence mode="wait">
              {view === "practice" ? (
                <motion.div
                  key="practice"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="w-full"
                >
                  {showHero && (
                    <Hero
                      config={config}
                      activeKeyCount={lessonState.activeChars.length}
                      onBegin={handleBegin}
                      chromeClass={chromeOpacityClass}
                    />
                  )}

                  <div className="mx-auto w-full max-w-[1000px]">
                    <ControlBar
                      config={config}
                      drillChars={drillChars}
                      ghostWpm={prefs.ghostWpm}
                      onUpdateConfig={updateConfig}
                      onGhostChange={(ghostWpm: GhostWpmOption) =>
                        setPrefs((p) => ({ ...p, ghostWpm }))
                      }
                      chromeClass={chromeOpacityClass}
                    />

                    {drillChars && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:mt-5">
                        <span className="inline-flex items-center gap-2 border-2 border-ink bg-vermilion-deep px-3 py-1.5 font-mono text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-paper-light shadow-[3px_3px_0_0_var(--ink)]">
                          <span className="inline-block h-1.5 w-1.5 bg-acid" aria-hidden="true" />
                          Focused Drill: {drillChars.map((c) => c.toUpperCase()).join(" · ")}
                        </span>
                        <button
                          type="button"
                          onClick={() => resetSession(null)}
                          className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-mute underline underline-offset-4 transition-colors hover:text-vermilion-deep"
                        >
                          exit drill
                        </button>
                      </div>
                    )}

                    {config.mode === "adaptive" && !drillChars && !isStarted && (
                      <div
                        className={`mt-3.5 flex flex-wrap items-center justify-center gap-1.5 transition-opacity duration-300 sm:mt-4 ${chromeOpacityClass}`}
                      >
                        <span className="kp-kicker mr-1 text-ink-mute">Active keys:</span>
                        {lessonState.activeChars.map((char) => {
                          const acc = getKeyAccuracy(lessonState.charStats[char]);
                          const tone =
                            acc < 0
                              ? "#625B50"
                              : acc >= 0.9
                                ? "#0F766E"
                                : acc >= 0.7
                                  ? "#9A4A06"
                                  : "#B91C1C";
                          return (
                            <span
                              key={char}
                              className="inline-flex h-7 w-7 items-center justify-center border bg-paper-light font-mono text-xs font-bold shadow-[2px_2px_0_0_rgba(20,19,17,0.15)]"
                              style={{ borderColor: tone, color: tone }}
                              title={`${char.toUpperCase()} — ${acc < 0 ? "untested" : `${Math.round(acc * 100)}% accuracy`}`}
                            >
                              {char.toUpperCase()}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Typing instrument slab */}
                    <div ref={stageRef} className="relative mt-4 scroll-mt-4 sm:mt-5">
                      <div
                        className="relative border-2 border-ink shadow-[8px_8px_0_0_var(--ink)] sm:shadow-[10px_10px_0_0_var(--ink)]"
                        style={{ background: theme.bg, color: theme.text }}
                      >
                        <div className="h-1.5 w-full" style={{ background: theme.accent }} aria-hidden="true" />

                        <div
                          className="pointer-events-none absolute inset-0"
                          aria-hidden="true"
                          style={{
                            backgroundImage: `linear-gradient(to right, ${theme.text}0d 1px, transparent 1px), linear-gradient(to bottom, ${theme.text}0d 1px, transparent 1px)`,
                            backgroundSize: "38px 38px",
                            opacity: 0.55,
                          }}
                        />

                        <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 pb-3 pt-4 sm:px-6">
                          <div
                            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em]"
                            style={{ color: theme.sub }}
                          >
                            <span
                              className={`inline-block h-2 w-2 rounded-full ${
                                isStarted && !isFinished ? "kp-dot" : ""
                              }`}
                              style={{ background: stageDotColor }}
                              aria-hidden="true"
                            />
                            <span style={{ color: theme.text }}>{stageStatus}</span>
                            <span style={{ color: theme.sub }}>/</span>
                            <span>{config.mode} mode</span>
                            {drillChars && (
                              <>
                                <span style={{ color: theme.sub }}>/</span>
                                <span style={{ color: theme.accent }}>Focused drill</span>
                              </>
                            )}
                          </div>
                          <div
                            className="hidden font-mono text-[9px] font-semibold uppercase tracking-[0.14em] sm:block"
                            style={{ color: theme.sub }}
                          >
                            Ink · {theme.name}
                          </div>
                        </div>

                        <div
                          className="relative grid grid-cols-2 border-y md:grid-cols-4"
                          style={{ borderColor: `${theme.sub}2e` }}
                        >
                          {stageStats.map((stat, idx) => (
                            <div
                              key={stat.label}
                              className={`flex flex-col gap-1.5 px-4 py-3.5 sm:px-5 sm:py-4 ${STAGE_CELL_BORDERS[idx]}`}
                              style={{ borderColor: `${theme.sub}2e` }}
                            >
                              <span className="kp-kicker" style={{ color: theme.sub }}>
                                {stat.label}
                              </span>
                              <div className="flex items-baseline leading-none">
                                <Counter
                                  value={stat.value}
                                  suffix={stat.suffix}
                                  minDigits={stat.minDigits}
                                  fontSize="clamp(2rem, 4.2vw, 2.85rem)"
                                  fontWeight={700}
                                  textColor={stat.color}
                                  className="font-mono"
                                  duration={0.45}
                                  bounce={0.2}
                                  stagger={0.02}
                                  tabular
                                  padding={0}
                                  fade={0.03}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div
                          ref={textBoxRef}
                          onClick={() => inputRef.current?.focus({ preventScroll: true })}
                          className={`kp-scroll relative max-h-[230px] min-h-[172px] cursor-text overflow-y-auto px-4 pb-5 pt-5 sm:min-h-[196px] sm:px-7 sm:pb-6 sm:pt-6 ${
                            isStarted && !isFinished ? "zen-dim-target" : ""
                          }`}
                          style={{ scrollbarColor: `${theme.sub}55 transparent` }}
                        >
                          <div
                            ref={textInnerRef}
                            className={`relative break-words font-mono tracking-[0.01em] ${
                              config.mode === "code"
                                ? "text-[17px] leading-[1.8] sm:text-xl"
                                : "text-lg leading-[1.72] sm:text-[22px] md:text-[25px]"
                            }`}
                          >
                            {ghostIndex !== null && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-0 top-0 opacity-40"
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
                              className={`pointer-events-none absolute left-0 top-0 ${
                                !isStarted ? "kp-caret-blink" : ""
                              }`}
                              style={{
                                width: prefs.caretStyle === "line" ? 2 : caretPos.w,
                                height: prefs.caretStyle === "underline" ? 3 : caretPos.h,
                                background:
                                  prefs.caretStyle === "block" ? theme.caret + "40" : theme.caret,
                                border:
                                  prefs.caretStyle === "block" ? `1px solid ${theme.caret}` : "none",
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
                        </div>

                        <textarea
                          ref={inputRef}
                          value={typedText}
                          onChange={handleInput}
                          disabled={isFinished}
                          aria-label="Typing input"
                          data-kp-capture
                          className="pointer-events-none fixed left-0 top-0 h-px w-px text-base opacity-0"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          onPaste={(e) => e.preventDefault()}
                        />
                        {isStarted && !isFinished && liveSamples.length > 1 && (
                          <div
                            className="relative border-t px-4 pb-2 pt-3 sm:px-6"
                            style={{ borderColor: `${theme.sub}2e` }}
                          >
                            <div
                              className="mb-1 flex items-center justify-between font-mono text-[9px] font-semibold uppercase tracking-[0.14em]"
                              style={{ color: theme.sub }}
                            >
                              <span style={{ color: theme.text }}>Live pace</span>
                              <span>Net WPM · Raw dashed</span>
                            </div>
                            <WpmChart samples={liveSamples} theme={theme} height={104} variant="stage" />
                          </div>
                        )}

                        <div
                          className="relative flex items-center justify-between gap-4 border-t px-4 py-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] sm:px-6"
                          style={{ borderColor: `${theme.sub}2e`, color: theme.sub }}
                        >
                          <span className="min-w-0 truncate">
                            <span className="sm:hidden">{stageSourceMobile}</span>
                            <span className="hidden sm:inline">{stageSource}</span>
                          </span>
                          <span className="shrink-0">
                            {Math.min(typedText.length, currentText.length)} / {currentText.length} chars
                          </span>
                        </div>

                        <div
                          className="relative h-1.5 w-full overflow-hidden"
                          style={{ background: theme.bgAccent }}
                          aria-hidden="true"
                        >
                          <div
                            className="h-full transition-[width] duration-200 ease-out"
                            style={{ width: `${stageProgress}%`, background: theme.accent }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col-reverse items-center justify-center gap-x-4 gap-y-2.5 sm:mt-5 sm:flex-row sm:flex-wrap">
                      {!isStarted && !isFinished && (
                        <p className="hidden text-center font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-ink-mute sm:block">
                          start typing <span className="mx-1 text-vermilion">·</span>{" "}
                          <Kbd>Tab</Kbd> + <Kbd>Enter</Kbd> or <Kbd>Esc</Kbd> to restart
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => resetSession()}
                        className={`inline-flex items-center gap-2 border-2 border-ink px-5 py-2.5 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.15em] text-paper-light transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none ${
                          tabArmed
                            ? "bg-vermilion-deep shadow-[4px_4px_0_0_var(--ink)] hover:shadow-[5px_5px_0_0_var(--ink)]"
                            : "bg-ink shadow-[4px_4px_0_0_var(--vermilion)] hover:shadow-[5px_5px_0_0_var(--vermilion)]"
                        }`}
                      >
                        <span aria-hidden="true">↻</span>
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
                      onModeChange={(keyboardMode: KeyboardMode) =>
                        setPrefs((p) => ({ ...p, keyboardMode }))
                      }
                      onToggleFingerZones={() =>
                        setPrefs((p) => ({ ...p, showFingerZones: !p.showFingerZones }))
                      }
                    />

                    <ConsoleBar
                      themeId={prefs.themeId}
                      soundProfile={prefs.soundProfile}
                      caretStyle={prefs.caretStyle}
                      onThemeChange={(themeId) => setPrefs((p) => ({ ...p, themeId }))}
                      onSoundChange={handleSoundChange}
                      onCaretChange={(caretStyle: CaretStyle) =>
                        setPrefs((p) => ({ ...p, caretStyle }))
                      }
                      chromeClass={chromeOpacityClass}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="progress"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="w-full"
                >
                  <ProgressView
                    lessonState={lessonState}
                    theme={theme}
                    heatMetric={heatMetric}
                    onHeatMetricChange={setHeatMetric}
                    onResetProgress={handleResetProgress}
                    onDrillWeakKeys={(targets) => handleDrillWeakKeys(targets)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <footer
              className={`mt-8 border-t-2 border-ink pb-6 pt-3 font-mono text-[8.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute transition-opacity duration-300 sm:text-[9px] ${chromeOpacityClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5">
                <span>KeyPulse Press · Vol. 01</span>
                <span className="hidden md:inline">
                  Set in Anton, Instrument Serif, Instrument Sans &amp; JetBrains Mono
                </span>
                <span>No accounts · Progress stays in this browser</span>
              </div>
            </footer>
          </main>

          <AnimatePresence>
            {sessionStats && (
              <ResultCard
                key="result"
                stats={sessionStats}
                theme={theme}
                unlocked={newCharUnlocked}
                copied={copied}
                sessionNo={lessonState.totalSessions}
                onDrillWeakKeys={() => handleDrillWeakKeys()}
                onCopy={handleCopyResult}
                onViewProgress={() => {
                  setSessionStats(null);
                  setView("progress");
                }}
                onNext={() => resetSession(null)}
              />
            )}
          </AnimatePresence>
        </div>
      </ClickSpark>
    </MotionConfig>
  );
};

export default Speed;
