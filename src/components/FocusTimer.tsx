"use client";

import { useEffect, useState } from "react";

type TimerMode = "focus" | "break";

const DURATIONS: Record<TimerMode, number> = {
  focus: 25 * 60,
  break: 5 * 60,
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

export default function FocusTimer() {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.focus);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRunning]);

  useEffect(() => {
    if (secondsLeft === 0) setIsRunning(false);
  }, [secondsLeft]);

  const selectMode = (nextMode: TimerMode) => {
    setMode(nextMode);
    setSecondsLeft(DURATIONS[nextMode]);
    setIsRunning(false);
  };

  const toggleTimer = () => {
    if (secondsLeft === 0) setSecondsLeft(DURATIONS[mode]);
    setIsRunning((running) => !running);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(DURATIONS[mode]);
  };

  const isComplete = secondsLeft === 0;

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/65 p-5 shadow-[0_20px_60px_rgba(4,8,28,0.3)] backdrop-blur-xl sm:p-7">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200/80">
            A little structure, a little breathing room
          </p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            Settle into a focus block
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Pick a short focus window, then take a proper pause. The timer stays
            on this device.
          </p>
          <div className="mt-5 inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {(["focus", "break"] as const).map((timerMode) => (
              <button
                key={timerMode}
                aria-pressed={mode === timerMode}
                className={`rounded-lg px-4 py-2 text-xs font-medium capitalize transition ${
                  mode === timerMode
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
                onClick={() => selectMode(timerMode)}
                type="button"
              >
                {timerMode} · {timerMode === "focus" ? "25 min" : "5 min"}
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-[13rem] rounded-2xl border border-cyan-200/10 bg-cyan-200/[0.04] px-6 py-5 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            {mode === "focus" ? "Focus time" : "Break time"}
          </p>
          <p
            aria-label={`${Math.floor(secondsLeft / 60)} minutes ${secondsLeft % 60} seconds remaining`}
            className="mt-2 font-mono text-5xl font-medium tabular-nums tracking-tight text-white"
            role="timer"
          >
            {formatTime(secondsLeft)}
          </p>
          {isComplete && (
            <p className="mt-2 text-xs text-cyan-100" role="status">
              {mode === "focus"
                ? "Focus block complete. Time for a pause."
                : "Break complete. Ready when you are."}
            </p>
          )}
          <div className="mt-4 flex justify-center gap-2">
            <button
              className="rounded-lg bg-gradient-to-r from-cyan-200 to-violet-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
              onClick={toggleTimer}
              type="button"
            >
              {isRunning ? "Pause" : isComplete ? "Start again" : "Start"}
            </button>
            <button
              className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05]"
              onClick={resetTimer}
              type="button"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
