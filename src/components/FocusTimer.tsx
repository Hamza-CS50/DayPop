import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import type { Task } from '../types';
import { formatTimer } from '../utils/workspaceLogic';

interface FocusTimerProps {
  tasks: Task[];
  defaultMinutes: 15 | 25 | 45;
  activeTaskId: string;
  onChangeActiveTask: (taskId: string) => void;
  onLogSession: (minutes: number, taskId?: string) => void;
}

const PRESETS: Array<15 | 25 | 45> = [15, 25, 45];

export function FocusTimer({
  tasks,
  defaultMinutes,
  activeTaskId,
  onChangeActiveTask,
  onLogSession,
}: FocusTimerProps) {
  const [presetMinutes, setPresetMinutes] = useState<15 | 25 | 45>(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState<number>(defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const loggedGuardRef = useRef(false);

  const openTasks = tasks.filter((t) => t.status !== 'done');
  const selectedTask = openTasks.find((t) => t.id === activeTaskId) ?? openTasks[0];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!loggedGuardRef.current) {
            loggedGuardRef.current = true;
            onLogSession(presetMinutes, selectedTask?.id);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetMinutes, selectedTask?.id, onLogSession]);

  const selectPreset = (mins: 15 | 25 | 45) => {
    setRunning(false);
    loggedGuardRef.current = false;
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setRunning(false);
    loggedGuardRef.current = false;
    setSecondsLeft(presetMinutes * 60);
  };

  const handleToggleRun = () => {
    if (secondsLeft === 0) {
      loggedGuardRef.current = false;
      setSecondsLeft(presetMinutes * 60);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const handleFinishEarly = () => {
    const elapsedSeconds = presetMinutes * 60 - secondsLeft;
    const loggedMins = Math.max(5, Math.round(elapsedSeconds > 0 ? elapsedSeconds / 60 : presetMinutes));
    setRunning(false);
    loggedGuardRef.current = false;
    setSecondsLeft(presetMinutes * 60);
    onLogSession(loggedMins, selectedTask?.id);
  };

  const totalSeconds = presetMinutes * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold tracking-tight text-[#151828]">
            Focus sprint
          </h3>
          <p className="text-xs text-[#4E5468] mt-0.5">
            {running ? 'Running now' : secondsLeft === 0 ? 'Session finished' : 'Choose a block length'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Sprint duration presets"
          className="flex items-center gap-1 rounded-lg bg-[#EEF1F8] p-1"
        >
          {PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => selectPreset(mins)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                presetMinutes === mins
                  ? 'bg-[#151828] text-white'
                  : 'text-[#4E5468] hover:text-[#151828]'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>
      </div>

      <div className="my-4 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="relative flex h-[118px] w-[118px] shrink-0 items-center justify-center">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="64"
              cy="64"
              r={radius}
              stroke="#EEF1F8"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              stroke={secondsLeft === 0 ? '#00A878' : '#2243E8'}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span
            data-testid="timer-display"
            className="absolute font-mono text-[23px] font-semibold tracking-tight text-[#151828] tabular-nums"
          >
            {formatTimer(secondsLeft)}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <label
              htmlFor="focus-task-select"
              className="block text-xs font-semibold text-[#151828] mb-1.5"
            >
              Working on
            </label>
            <select
              id="focus-task-select"
              value={selectedTask?.id ?? ''}
              onChange={(e) => onChangeActiveTask(e.target.value)}
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none truncate"
            >
              {openTasks.length === 0 ? (
                <option value="">Open focus session</option>
              ) : (
                openTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleRun}
              className="tactile-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFBE0B] px-4 py-2 text-sm font-bold text-[#151828] whitespace-nowrap shrink-0 cursor-pointer flex-1"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>{secondsLeft === 0 ? 'Start again' : 'Start timer'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset focus timer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D9DCE6] bg-white text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFinishEarly}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007352] hover:underline transition-colors whitespace-nowrap cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Log session now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
