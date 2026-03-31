"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  BUSINESS_UNIT_LABELS,
  BUSINESS_UNIT_COLORS,
  type BusinessUnit,
} from "@/lib/constants";
import type { Machine } from "@/lib/types";

interface DaySummary {
  totalOrders: number;
  totalKg: number;
  totalRevenue: number;
  avgTimeMinutes: number;
  byUnit: Record<
    BusinessUnit,
    { orders: number; avgTimeMinutes: number; revenue: number }
  >;
  machines: (Machine & { cyclesToday: number; utilizationPct: number })[];
}

export default function ResumenPage() {
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSummary() {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();

      const [ordersRes, stagesRes, machinesRes] = await Promise.all([
        supabase
          .from("orders")
          .select("*")
          .gte("created_at", todayISO),
        supabase
          .from("order_stages")
          .select("*")
          .gte("started_at", todayISO),
        supabase.from("machines").select("*").order("name"),
      ]);

      if (ordersRes.error || stagesRes.error || machinesRes.error) {
        setError("Error al cargar estadísticas.");
        setLoading(false);
        return;
      }

      const orders = ordersRes.data || [];
      const stages = stagesRes.data || [];
      const machines = machinesRes.data || [];

      const totalOrders = orders.length;
      const totalKg = orders.reduce((sum, o) => sum + (o.kg_amount || 0), 0);
      const totalRevenue = orders.reduce((sum, o) => sum + (o.price || 0), 0);

      // Calculate avg time for completed orders
      const completedOrders = orders.filter((o) => o.status === "finalizado");
      let avgTimeMinutes = 0;
      if (completedOrders.length > 0) {
        const totalTime = completedOrders.reduce((sum, o) => {
          const orderStages = stages.filter((s) => s.order_id === o.id);
          const firstStage = orderStages.find((s) => s.stage === "recibido");
          const lastStage = orderStages.find((s) => s.stage === "finalizado");
          if (firstStage && lastStage?.ended_at) {
            return (
              sum +
              (new Date(lastStage.ended_at).getTime() -
                new Date(firstStage.started_at).getTime())
            );
          }
          return sum;
        }, 0);
        avgTimeMinutes = Math.round(totalTime / completedOrders.length / 60000);
      }

      // By business unit
      const units: BusinessUnit[] = ["walkin", "b2b", "subscription"];
      const byUnit = {} as DaySummary["byUnit"];
      for (const unit of units) {
        const unitOrders = orders.filter((o) => o.business_unit === unit);
        const unitCompleted = unitOrders.filter(
          (o) => o.status === "finalizado"
        );
        let unitAvgTime = 0;
        if (unitCompleted.length > 0) {
          const totalTime = unitCompleted.reduce((sum, o) => {
            const orderStages = stages.filter((s) => s.order_id === o.id);
            const first = orderStages.find((s) => s.stage === "recibido");
            const last = orderStages.find((s) => s.stage === "finalizado");
            if (first && last?.ended_at) {
              return (
                sum +
                (new Date(last.ended_at).getTime() -
                  new Date(first.started_at).getTime())
              );
            }
            return sum;
          }, 0);
          unitAvgTime = Math.round(totalTime / unitCompleted.length / 60000);
        }
        byUnit[unit] = {
          orders: unitOrders.length,
          avgTimeMinutes: unitAvgTime,
          revenue: unitOrders.reduce((sum, o) => sum + (o.price || 0), 0),
        };
      }

      // Machine stats
      const machineStats = machines.map((m) => {
        const machineCycles = stages.filter(
          (s) => s.machine_id === m.id && s.ended_at
        );
        return {
          ...m,
          cyclesToday: machineCycles.length,
          utilizationPct: Math.min(
            100,
            Math.round((machineCycles.length / 10) * 100)
          ),
        };
      });

      setSummary({
        totalOrders,
        totalKg,
        totalRevenue,
        avgTimeMinutes,
        byUnit,
        machines: machineStats,
      });
      setLoading(false);
    }

    fetchSummary();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="flex justify-between items-center px-4 py-3 bg-[#1a1a2e] text-white">
        <h1 className="text-lg font-bold">EmmaOps</h1>
        <div className="flex gap-2">
          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-full text-[13px] border border-white/30 text-white/70"
          >
            Tablero
          </Link>
          <span className="px-3.5 py-1.5 rounded-full text-[13px] bg-white text-[#1a1a2e]">
            Resumen
          </span>
        </div>
      </nav>

      <div className="p-4">
        {loading && (
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-lg p-4 h-20 animate-pulse"
              />
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        )}

        {summary && summary.totalOrders === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-1">Aún no hay datos</p>
            <p className="text-sm">
              Las estadísticas aparecerán después de tu primer día.
            </p>
          </div>
        )}

        {summary && summary.totalOrders > 0 && (
          <>
            {/* Summary stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-lg p-3.5 text-center">
                <div className="text-2xl font-extrabold text-[#1a1a2e]">
                  {summary.totalOrders}
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Órdenes hoy
                </div>
              </div>
              <div className="bg-white rounded-lg p-3.5 text-center">
                <div className="text-2xl font-extrabold text-[#1a1a2e]">
                  {summary.totalKg} kg
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Peso total
                </div>
              </div>
              <div className="bg-white rounded-lg p-3.5 text-center">
                <div className="text-2xl font-extrabold text-[#1a1a2e]">
                  ${summary.totalRevenue.toLocaleString()}
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Ingresos
                </div>
              </div>
              <div className="bg-white rounded-lg p-3.5 text-center">
                <div className="text-2xl font-extrabold text-[#1a1a2e]">
                  {summary.avgTimeMinutes} min
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Tiempo promedio
                </div>
              </div>
            </div>

            {/* By business unit */}
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-gray-500 mt-5 mb-2">
              Por Unidad de Negocio
            </h3>
            {(["walkin", "b2b", "subscription"] as BusinessUnit[]).map((unit) => {
              const data = summary.byUnit[unit];
              return (
                <div
                  key={unit}
                  className="flex justify-between items-center p-3 bg-white rounded-lg mt-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: BUSINESS_UNIT_COLORS[unit] }}
                    />
                    <span className="text-sm font-semibold">
                      {BUSINESS_UNIT_LABELS[unit]}
                    </span>
                  </div>
                  <div className="text-right text-xs text-gray-500">
                    {data.orders} órdenes ·{" "}
                    <strong className="text-[#1a1a2e]">
                      {data.avgTimeMinutes} min avg
                    </strong>{" "}
                    · ${data.revenue.toLocaleString()}
                  </div>
                </div>
              );
            })}

            {/* Machines */}
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-gray-500 mt-5 mb-2">
              Máquinas
            </h3>
            {summary.machines.map((machine) => (
              <div
                key={machine.id}
                className="p-3 bg-white rounded-lg mt-1.5"
              >
                <div className="flex justify-between">
                  <span className="text-sm font-semibold">{machine.name}</span>
                  <span className="text-xs text-gray-500">
                    {machine.cyclesToday} ciclos hoy · {machine.utilizationPct}%
                  </span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full mt-1.5">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${machine.utilizationPct}%`,
                      backgroundColor:
                        machine.utilizationPct > 70 ? "#4CAF50" : "#FF9800",
                    }}
                  />
                </div>
                {machine.maintenance_threshold > 0 && (
                  <MachineMaintenanceCheck machine={machine} />
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function MachineMaintenanceCheck({
  machine,
}: {
  machine: Machine & { cyclesToday: number };
}) {
  const [totalCycles, setTotalCycles] = useState<number | null>(null);

  useEffect(() => {
    supabase
      .from("order_stages")
      .select("id", { count: "exact", head: true })
      .eq("machine_id", machine.id)
      .not("ended_at", "is", null)
      .then(({ count }) => setTotalCycles(count || 0));
  }, [machine.id]);

  if (totalCycles === null) return null;

  const threshold = machine.maintenance_threshold;
  if (totalCycles < threshold * 0.9) return null;

  return (
    <div className="mt-2 text-[11px] text-red-600 border-l-2 border-red-500 pl-2">
      ⚠️ {totalCycles} ciclos acumulados — mantenimiento recomendado a los{" "}
      {threshold}
    </div>
  );
}
