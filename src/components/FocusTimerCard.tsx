import React, { useState, useEffect } from 'react';
import { useFocusflow } from '../context/FocusflowContext';

const PRESETS = [
  { label: '5m', seconds: 5 * 60 },
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
  { label: '60m', seconds: 60 * 60 },
];

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function FocusTimerCard() {
  const { timer, setTimerDuration, setTimerLabel, startTimer, pauseTimer, resetTimer } =
    useFocusflow();

  const [customMin, setCustomMin] = useState(String(Math.floor(timer.durationSeconds / 60)));
  const [customSec, setCustomSec] = useState(String(timer.durationSeconds % 60));
  const [isSpinning, setIsSpinning] = useState(false);

  useEffect(() => {
    setCustomMin(String(Math.floor(timer.durationSeconds / 60)));
    setCustomSec(String(timer.durationSeconds % 60));
  }, [timer.durationSeconds]);

  const progress =
    timer.durationSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.durationSeconds))
      : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, parseInt(customMin || '0', 10) || 0);
    const secs = Math.max(0, Math.min(59, parseInt(customSec || '0', 10) || 0));
    const total = mins * 60 + secs;
    if (total > 0) {
      setTimerDuration(total);
    }
  };

  const handleReset = () => {
    const isIdleAtFull =
      !timer.isRunning && !timer.hasFinished && timer.remainingSeconds === timer.durationSeconds;
    const isCustomSetup = timer.durationSeconds !== 25 * 60 || timer.label !== 'Focus session';
    resetTimer();
    if (isIdleAtFull && isCustomSetup) {
      setCustomMin('25');
      setCustomSec('0');
    } else {
      setCustomMin(String(Math.floor(timer.durationSeconds / 60)));
      setCustomSec(String(timer.durationSeconds % 60));
    }
    setIsSpinning(true);
    window.setTimeout(() => setIsSpinning(false), 380);
  };

  const statusText = timer.hasFinished
    ? 'Done'
    : timer.isRunning
      ? 'Running'
      : timer.remainingSeconds < timer.durationSeconds
        ? 'Paused'
        : 'Ready';

  const statusStyle = timer.hasFinished
    ? 'bg-success-container text-on-success-container'
    : timer.isRunning
      ? 'bg-primary-container text-on-primary-container'
      : 'bg-secondary-container text-on-secondary-container';

  return (
    <article className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-title-lg text-on-secondary-container"
            aria-hidden="true"
          >
            timer
          </span>
          <h2 className="font-title text-title-lg text-on-surface">Focus timer</h2>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusStyle}`}>
          {statusText}
        </span>
      </header>

      {/* Circular Countdown Ring */}
      <div className="flex flex-col items-center py-1">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r={radius} stroke="#F2F0FC" strokeWidth="8" fill="none" />
            <circle
              cx="60"
              cy="60"
              r={radius}
              stroke={timer.hasFinished ? '#2E9E3B' : timer.isRunning ? '#8ED629' : '#8065E9'}
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span
              className={`font-headline text-headline-md text-on-surface tabular-nums ${
                timer.durationSeconds >= 3600 ? 'text-title-lg' : ''
              }`}
            >
              {formatClock(timer.remainingSeconds)}
            </span>
            <span className="text-label-sm text-on-surface-variant truncate max-w-[84px]">
              {timer.label || 'Focus'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="grid grid-cols-5 gap-1.5">
        {PRESETS.map((preset) => {
          const isSelected = timer.durationSeconds === preset.seconds && !timer.isRunning;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => setTimerDuration(preset.seconds)}
              className={`py-1.5 rounded-full font-label text-label-sm transition-colors border ${
                isSelected
                  ? 'bg-primary-container border-on-primary text-on-primary-container'
                  : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-on-surface hover:border-secondary'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Session Label */}
      <input
        type="text"
        value={timer.label}
        onChange={(e) => setTimerLabel(e.target.value)}
        placeholder="What are you focusing on?"
        aria-label="Timer label"
        className="w-full rounded-md border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
      />

      {/* Custom Time Input */}
      <form onSubmit={handleApplyCustom} className="flex items-center gap-2">
        <label className="flex-1 flex items-center gap-1 rounded-md border border-outline bg-surface-container-lowest px-2.5 py-1.5">
          <input
            type="number"
            min={0}
            max={720}
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            aria-label="Minutes"
            className="w-full text-body-sm text-on-surface tabular-nums bg-transparent focus:outline-none"
          />
          <span className="text-label-sm text-on-surface-variant">m</span>
        </label>
        <label className="flex-1 flex items-center gap-1 rounded-md border border-outline bg-surface-container-lowest px-2.5 py-1.5">
          <input
            type="number"
            min={0}
            max={59}
            value={customSec}
            onChange={(e) => setCustomSec(e.target.value)}
            aria-label="Seconds"
            className="w-full text-body-sm text-on-surface tabular-nums bg-transparent focus:outline-none"
          />
          <span className="text-label-sm text-on-surface-variant">s</span>
        </label>
        <button
          type="submit"
          className="px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm hover:opacity-90 shrink-0"
        >
          Set
        </button>
      </form>

      {/* Controls */}
      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={timer.isRunning ? pauseTimer : startTimer}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md icon-filled" aria-hidden="true">
            {timer.isRunning ? 'pause' : 'play_arrow'}
          </span>
          <span>{timer.isRunning ? 'Pause' : timer.hasFinished ? 'Restart' : 'Start'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset timer"
          title="Reset timer"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container active:scale-95 transition-all shrink-0"
        >
          <span
            className={`material-symbols-outlined text-title-md transition-transform duration-300 ease-out ${
              isSpinning ? '-rotate-360' : ''
            }`}
            aria-hidden="true"
          >
            replay
          </span>
        </button>
      </div>
    </article>
  );
}
