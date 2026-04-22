"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  BUSINESS_UNIT_LABELS,
  BUSINESS_UNIT_COLORS,
  STAGE_DISPLAY_NAMES,
  type BusinessUnit,
  type Stage,
} from "@/lib/constants";
import type { Machine } from "@/lib/types";

type PeriodType = "daily" | "weekly" | "monthly";

interface UnitData {
  orders: number;
  kg: number;
  revenue: number;
  stageTimes: { stage: Stage; totalMinutes: number }[];
  machineCycles: number;
}

interface PeriodSummary {
  totalOrders: number;
  totalKg: number;
  totalRevenue: number;
  byUnit: Record<BusinessUnit, UnitData>;
  machines: (Machine & { cyclesInPeriod: number })[];
}

const LABOR_STAGES: Stage[] = ["recibido", "lavando", "secando", "doblado", "listo"];
const UNITS: BusinessUnit[] = ["walkin", "b2b", "subscription"];

function getDateRange(periodType: PeriodType, offset: number) {
  const now = new Date();

  if (periodType === "daily") {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    d.setHours(0, 0, 0, 0);
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);
    const label =
      offset === 0 ? "Hoy"
      : offset === -1 ? "Ayer"
      : d.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
    return { start: d.toISOString(), end: end.toISOString(), label };
  }

  if (periodType === "weekly") {
    const d = new Date(now);
    const daysToMonday = d.getDay() === 0 ? 6 : d.getDay() - 1;
    const monday = new Date(d);
    monday.setDate(d.getDate() - daysToMonday + offset * 7);
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    const label =
      offset === 0 ? "Esta semana"
      : offset === -1 ? "Semana pasada"
      : `${monday.toLocaleDateString("es-MX", { day: "numeric", month: "short" })} – ${sunday.toLocaleDateString("es-MX", { day: "numeric", month: "short" })}`;
    return { start: monday.toISOString(), end: sunday.toISOString(), label };
  }

  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
  const label =
    offset === 0 ? "Este mes"
    : offset === -1 ? "Mes pasado"
    : d.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  return { start: d.toISOString(), end: end.toISOString(), label };
}

function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function ResumenPage() {
  const [periodType, setPeriodType] = useState<PeriodType>("daily");
  const [offset, setOffset] = useState(0);
  const [summary, setSummary] = useState<PeriodSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { start, end, label } = useMemo(
    () => getDateRange(periodType, offset),
    [periodType, offset]
  );

  useEffect(() => {
    async function fetchSummary() {
      setLoading(true);
      setError(null);

      const [ordersRes, machinesRes] = await Promise.all([
        supabase.from("orders").select("*").gte("created_at", start).lte("created_at", end),
        supabase.from("machines").select("*").order("name"),
      ]);

      if (ordersRes.error || machinesRes.error) {
        setError("Error al cargar estadísticas.");
        setLoading(false);
        return;
      }

      const orders = ordersRes.data || [];
      const machines = machinesRes.data || [];

      const emptyUnit = (): UnitData => ({
        orders: 0,
        kg: 0,
        revenue: 0,
        stageTimes: [],
        machineCycles: 0,
      });
      const byUnit: Record<BusinessUnit, UnitData> = {
        walkin: emptyUnit(),
        b2b: emptyUnit(),
        subscription: emptyUnit(),
      };

      if (orders.length === 0) {
        setSummary({
          totalOrders: 0,
          totalKg: 0,
          totalRevenue: 0,
          byUnit,
          machines: machines.map((m) => ({ ...m, cyclesInPeriod: 0 })),
        });
        setLoading(false);
        return;
      }

      const stagesRes = await supabase
        .from("order_stages")
        .select("*")
        .in("order_id", orders.map((o) => o.id));

      if (stagesRes.error) {
        setError("Error al cargar estadísticas.");
        setLoading(false);
        return;
      }

      const stages = stagesRes.data || [];
      const ordersById = Object.fromEntries(orders.map((o) => [o.id, o]));

      for (const order of orders) {
        const u = byUnit[order.business_unit as BusinessUnit];
        u.orders++;
        u.kg += order.kg_amount || 0;
        u.revenue += order.price || 0;
      }

      const stageMinutesMap: Record<BusinessUnit, Partial<Record<Stage, number>>> = {
        walkin: {},
        b2b: {},
        subscription: {},
      };
      const machineCyclesMap = new Map<string, number>();

      for (const s of stages) {
        const order = ordersById[s.order_id];
        if (!order) continue;
        const unit = order.business_unit as BusinessUnit;

        if (s.machine_id && s.ended_at) {
          byUnit[unit].machineCycles++;
          machineCyclesMap.set(s.machine_id, (machineCyclesMap.get(s.machine_id) || 0) + 1);
        }

        if (s.ended_at && LABOR_STAGES.includes(s.stage as Stage)) {
          const mins =
            (new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60000;
          stageMinutesMap[unit][s.stage as Stage] =
            (stageMinutesMap[unit][s.stage as Stage] || 0) + mins;
        }
      }

      for (const unit of UNITS) {
        byUnit[unit].stageTimes = LABOR_STAGES
          .filter((s) => (stageMinutesMap[unit][s] || 0) > 0)
          .map((s) => ({ stage: s, totalMinutes: stageMinutesMap[unit][s]! }));
      }

      setSummary({
        totalOrders: orders.length,
        totalKg: orders.reduce((a, o) => a + (o.kg_amount || 0), 0),
        totalRevenue: orders.reduce((a, o) => a + (o.price || 0), 0),
        byUnit,
        machines: machines.map((m) => ({ ...m, cyclesInPeriod: machineCyclesMap.get(m.id) || 0 })),
      });
      setLoading(false);
    }

    fetchSummary();
  }, [start, end]);

  return (
    <div className="min-h-screen bg-paper">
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
          <Link
            href="/"
            className="px-3 py-1.5 rounded text-[10px] font-display font-medium tracking-[0.1em] uppercase border border-paper/25 text-paper/55"
          >
            Tablero
          </Link>
          <span className="px-3 py-1.5 rounded text-[10px] font-display font-medium tracking-[0.1em] uppercase bg-paper text-emma">
            Resumen
          </span>
        </div>
      </nav>

      {/* Period selector */}
      <div className="sticky top-0 z-10 bg-paper border-b border-hairline px-4 py-2.5">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {(["daily", "weekly", "monthly"] as PeriodType[]).map((pt) => (
              <button
                key={pt}
                onClick={() => {
                  setPeriodType(pt);
                  setOffset(0);
                }}
                className={`px-2.5 py-1 rounded text-[10px] font-display font-medium tracking-[0.08em] uppercase transition-colors ${
                  periodType === pt
                    ? "bg-emma text-paper"
                    : "text-ink-muted border border-hairline"
                }`}
              >
                {pt === "daily" ? "Día" : pt === "weekly" ? "Semana" : "Mes"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setOffset((o) => o - 1)}
              className="w-7 h-7 flex items-center justify-center text-lg text-ink-muted hover:text-ink rounded"
            >
              ‹
            </button>
            <span className="text-[11px] font-display font-medium text-ink-soft min-w-[90px] text-center">
              {label}
            </span>
            <button
              onClick={() => setOffset((o) => Math.min(0, o + 1))}
              disabled={offset >= 0}
              className="w-7 h-7 flex items-center justify-center text-lg text-ink-muted hover:text-ink rounded disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white border border-hairline rounded-md p-4 h-20 animate-pulse"
              />
            ))}
          </div>
        )}

        {error && (
          <p className="text-center py-8 text-danger text-sm">{error}</p>
        )}

        {!loading && summary && summary.totalOrders === 0 && (
          <div className="text-center py-16 text-ink-muted">
            <p className="font-display text-base font-light text-ink-soft mb-1">
              Sin datos
            </p>
            <p className="text-sm">No hay órdenes en este periodo.</p>
          </div>
        )}

        {!loading && summary && summary.totalOrders > 0 && (
          <>
            {/* Totals */}
            <div className="flex mb-4 py-3 bg-white border border-hairline rounded-md shadow-xs">
              <div className="text-center flex-1">
                <div className="font-display text-xl font-light text-emma">
                  {summary.totalOrders}
                </div>
                <div className="text-[9px] text-ink-muted tracking-[0.06em] uppercase font-display font-medium mt-0.5">
                  Órdenes
                </div>
              </div>
              <div className="w-px bg-hairline" />
              <div className="text-center flex-1">
                <div className="font-display text-xl font-light text-emma">
                  {summary.totalKg} kg
                </div>
                <div className="text-[9px] text-ink-muted tracking-[0.06em] uppercase font-display font-medium mt-0.5">
                  Peso
                </div>
              </div>
              <div className="w-px bg-hairline" />
              <div className="text-center flex-1">
                <div className="font-display text-xl font-light text-emma">
                  ${summary.totalRevenue.toLocaleString()}
                </div>
                <div className="text-[9px] text-ink-muted tracking-[0.06em] uppercase font-display font-medium mt-0.5">
                  Ingresos
                </div>
              </div>
            </div>

            {/* By business unit */}
            <h3 className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted mb-2">
              Por unidad de negocio
            </h3>
            <div className="space-y-2">
              {UNITS.map((unit) => {
                const data = summary.byUnit[unit];
                return (
                  <div
                    key={unit}
                    className="bg-white border border-hairline rounded-md shadow-xs overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-hairline">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: BUSINESS_UNIT_COLORS[unit] }}
                        />
                        <span className="text-sm font-medium text-ink-soft">
                          {BUSINESS_UNIT_LABELS[unit]}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {data.orders} órd · {data.kg} kg ·{" "}
                        <span className="text-emma font-medium">
                          ${data.revenue.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {data.orders === 0 ? (
                      <div className="px-3.5 py-3 text-[11px] text-ink-muted">
                        Sin actividad
                      </div>
                    ) : (
                      <div className="px-3.5 py-2.5 space-y-1.5">
                        {data.stageTimes.map(({ stage, totalMinutes }) => (
                          <div key={stage} className="flex justify-between items-center">
                            <span className="text-[11px] text-ink-muted">
                              {STAGE_DISPLAY_NAMES[stage]}
                            </span>
                            <span className="text-[11px] font-medium text-ink-soft tabular-nums">
                              {formatMinutes(totalMinutes)}
                            </span>
                          </div>
                        ))}
                        {data.machineCycles > 0 && (
                          <div className="flex justify-between items-center pt-1.5 mt-0.5 border-t border-hairline">
                            <span className="text-[11px] text-ink-muted">
                              Ciclos de máquina
                            </span>
                            <span className="text-[11px] font-medium text-ink-soft tabular-nums">
                              {data.machineCycles}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Machines */}
            <h3 className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted mt-5 mb-2">
              Máquinas
            </h3>
            <div className="space-y-1.5">
              {summary.machines.map((machine) => (
                <div
                  key={machine.id}
                  className="p-3 bg-white border border-hairline rounded-md shadow-xs"
                >
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-ink-soft">{machine.name}</span>
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {machine.cyclesInPeriod} ciclos
                    </span>
                  </div>
                  {machine.maintenance_threshold > 0 && (
                    <MachineMaintenanceCheck machine={machine} />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MachineMaintenanceCheck({ machine }: { machine: Machine }) {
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
  if (totalCycles < machine.maintenance_threshold * 0.9) return null;

  return (
    <div className="mt-2 text-[11px] text-danger border-l-2 border-danger pl-2">
      {totalCycles} ciclos acumulados · mantenimiento recomendado a los{" "}
      {machine.maintenance_threshold}
    </div>
  );
}
