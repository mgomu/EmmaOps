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
    <div className="min-h-screen bg-gray-50">
      {isOffline && (
        <div className="bg-yellow-500 text-white text-center py-2 text-sm font-medium">
          Sin conexión. Esperando red...
        </div>
      )}
      <nav className="flex justify-between items-center px-4 py-3 bg-[#1a1a2e] text-white">
        <h1 className="text-lg font-bold">EmmaOps</h1>
        <div className="flex gap-2">
          <span className="px-3.5 py-1.5 rounded-full text-[13px] bg-white text-[#1a1a2e]">
            Tablero
          </span>
          <Link
            href="/resumen"
            className="px-3.5 py-1.5 rounded-full text-[13px] border border-white/30 text-white/70"
          >
            Resumen
          </Link>
        </div>
      </nav>
      <KanbanBoard />
    </div>
  );
}
