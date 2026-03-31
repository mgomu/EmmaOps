"use client";

import { useState, useEffect } from "react";

interface ElapsedTimerProps {
  startedAt: string;
  className?: string;
}

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function ElapsedTimer({ startedAt, className = "" }: ElapsedTimerProps) {
  const [elapsed, setElapsed] = useState(() =>
    Date.now() - new Date(startedAt).getTime()
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Date.now() - new Date(startedAt).getTime());
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  return (
    <span className={`tabular-nums font-bold text-sm text-red-600 ${className}`}>
      ⏱ {formatElapsed(elapsed)}
    </span>
  );
}
