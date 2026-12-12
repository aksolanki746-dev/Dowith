import React, { useState, useEffect } from 'react';

interface IndiaTimeClockProps {
  className?: string;
}

function getFormattedIndiaTime(): { time: string; date: string } {
  const now = new Date();
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  })
    .format(now)
    .toUpperCase();

  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short'
  }).format(now);

  return { time, date };
}

export const IndiaTimeClock: React.FC<IndiaTimeClockProps> = ({ className = '' }) => {
  const [ist, setIst] = useState<{ time: string; date: string }>(() => getFormattedIndiaTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setIst(getFormattedIndiaTime());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700/80 text-[10px] font-bold text-slate-700 dark:text-slate-200 tracking-tight select-none ${className}`}
    >
      <span className="font-mono tabular-nums text-slate-900 dark:text-white">{ist.time}</span>
      <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
        {ist.date}
      </span>
    </div>
  );
};
