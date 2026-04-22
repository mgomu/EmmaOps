"use client";

import { useState, useEffect } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import Link from "next/link";

export default function Home() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOffline(!navigator.onLine);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      {isOffline && (
        <div className="bg-warning text-paper text-center py-2 text-[10px] font-medium tracking-[0.12em] uppercase">
          Sin conexión · esperando red
        </div>
      )}
      <nav className="flex justify-between items-center px-4 py-3 bg-emma border-b border-emma-hover">
        <div>
          <div className="font-display font-light text-[15px] text-paper leading-none tracking-tight">
            emma
          </div>
          <div className="font-display font-medium text-[8px] text-paper/40 tracking-[0.32em] uppercase mt-0.5">
            O P S
          </div>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1.5 rounded text-[10px] font-display font-medium tracking-[0.1em] uppercase bg-paper text-emma">
            Tablero
          </span>
          <Link
            href="/resumen"
            className="px-3 py-1.5 rounded text-[10px] font-display font-medium tracking-[0.1em] uppercase border border-paper/25 text-paper/55"
          >
            Resumen
          </Link>
        </div>
      </nav>
      <KanbanBoard />
    </div>
  );
}
