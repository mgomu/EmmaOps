"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  KANBAN_STAGES,
  STAGE_DISPLAY_NAMES,
  type Stage,
} from "@/lib/constants";
import type { Order, OrderStage, Machine, Customer } from "@/lib/types";
import { OrderCard } from "./OrderCard";
import { NewOrderForm } from "./NewOrderForm";

export function KanbanBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stages, setStages] = useState<OrderStage[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const [ordersRes, stagesRes, machinesRes, customersRes] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .neq("status", "finalizado")
        .order("created_at", { ascending: true }),
      supabase
        .from("order_stages")
        .select("*")
        .is("ended_at", null),
      supabase.from("machines").select("*").order("name"),
      supabase.from("customers").select("*").order("name"),
    ]);

    if (ordersRes.error || stagesRes.error || machinesRes.error) {
      setError("Error al cargar. Intenta de nuevo.");
      setLoading(false);
      return;
    }

    setOrders(ordersRes.data || []);
    setStages(stagesRes.data || []);
    setMachines(machinesRes.data || []);
    setCustomers(customersRes.data || []);
    setLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const channel = supabase
      .channel("orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => fetchData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_stages" },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  const getCurrentStage = (orderId: number): OrderStage | null => {
    return stages.find((s) => s.order_id === orderId) || null;
  };

  const getOrdersByStage = (stage: Stage): Order[] => {
    return orders.filter((o) => o.status === stage);
  };

  const getMachineStatus = (machine: Machine) => {
    const activeStage = stages.find(
      (s) => s.machine_id === machine.id && !s.ended_at
    );
    if (!activeStage) return null;
    const order = orders.find((o) => o.id === activeStage.order_id);
    return order ? `#${order.id}` : null;
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-52px)]">
        <div className="w-44 shrink-0 bg-paper-soft border-r border-hairline p-3 flex flex-col gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-10 bg-emma-pale rounded animate-pulse" />
          ))}
        </div>
        <div className="flex-1 flex gap-3 p-4">
          {KANBAN_STAGES.map((stage) => (
            <div key={stage} className="min-w-[180px] flex-1">
              <div className="h-5 w-20 bg-emma-pale rounded animate-pulse mb-3" />
              <div className="h-24 bg-emma-wash rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-danger text-sm">{error}</p>
        <button
          onClick={() => {
            setLoading(true);
            fetchData();
          }}
          className="mt-3 px-4 py-2 border border-hairline rounded text-sm text-ink-muted"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const washers = machines.filter((m) => m.type === "washer");
  const dryers = machines.filter((m) => m.type === "dryer");

  return (
    <>
      <div className="flex min-h-[calc(100vh-52px)]">
        {/* Machine sidebar */}
        <aside className="w-44 shrink-0 bg-paper-soft border-r border-hairline flex flex-col py-3 px-2 gap-4 overflow-y-auto">
          {/* Nueva orden */}
          <button
            onClick={() => setShowNewOrder(true)}
            className="w-full py-2.5 rounded bg-emma text-paper text-[11px] font-display font-medium tracking-[0.1em] uppercase active:bg-emma-deep transition-colors"
          >
            Nueva orden
          </button>

          {/* Lavadoras */}
          <div>
            <p className="font-display text-[9px] font-medium uppercase tracking-[0.18em] text-ink-muted px-1 mb-2">
              Lavadoras
            </p>
            <div className="flex flex-col gap-1.5">
              {washers.map((machine) => {
                const activeOrder = getMachineStatus(machine);
                return (
                  <div
                    key={machine.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded border text-[11px] font-medium ${
                      activeOrder
                        ? "border-hairline-strong bg-paper text-warning"
                        : "border-hairline bg-paper text-success"
                    }`}
                  >
                    <span
                      className={`inline-block w-1.5 h-1.5 shrink-0 rounded-full ${
                        activeOrder ? "bg-warning" : "bg-success"
                      }`}
                    />
                    <span className="leading-tight">
                      <span className="block text-ink">{machine.name}</span>
                      <span className={`text-[9px] font-normal ${activeOrder ? "text-warning" : "text-ink-muted"}`}>
                        {activeOrder ? activeOrder : "Libre"}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-hairline mx-1" />

          {/* Secadoras */}
          <div>
            <p className="font-display text-[9px] font-medium uppercase tracking-[0.18em] text-ink-muted px-1 mb-2">
              Secadoras
            </p>
            <div className="flex flex-col gap-1.5">
              {dryers.map((machine) => {
                const activeOrder = getMachineStatus(machine);
                return (
                  <div
                    key={machine.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded border text-[11px] font-medium ${
                      activeOrder
                        ? "border-hairline-strong bg-paper text-warning"
                        : "border-hairline bg-paper text-success"
                    }`}
                  >
                    <span
                      className={`inline-block w-1.5 h-1.5 shrink-0 rounded-full ${
                        activeOrder ? "bg-warning" : "bg-success"
                      }`}
                    />
                    <span className="leading-tight">
                      <span className="block text-ink">{machine.name}</span>
                      <span className={`text-[9px] font-normal ${activeOrder ? "text-warning" : "text-ink-muted"}`}>
                        {activeOrder ? activeOrder : "Libre"}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Kanban columns */}
        <div className="flex-1 flex gap-3 p-4 overflow-x-auto">
          {KANBAN_STAGES.map((stage) => {
            const stageOrders = getOrdersByStage(stage);
            return (
              <div
                key={stage}
                className="min-w-[180px] flex-1 bg-paper-soft border border-hairline rounded-lg p-3"
                role="region"
                aria-label={`${STAGE_DISPLAY_NAMES[stage]} - ${stageOrders.length} orden${stageOrders.length !== 1 ? "es" : ""}`}
              >
                <div className="flex justify-between items-center px-1 py-1.5 mb-2">
                  <span className="font-display text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                    {STAGE_DISPLAY_NAMES[stage]}
                  </span>
                  <span className="text-[10px] border border-hairline rounded px-1.5 py-0.5 text-ink-muted tabular-nums">
                    {stageOrders.length}
                  </span>
                </div>

                {stageOrders.length === 0 && stage === "recibido" && orders.length === 0 && (
                  <div className="text-center py-8 text-ink-muted text-[11px] leading-relaxed">
                    No hay órdenes activas.
                    <br />
                    Crea una con "Nueva orden"
                  </div>
                )}

                {stageOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    currentStage={getCurrentStage(order.id)}
                    machines={machines.filter(
                      (m) =>
                        (stage === "recibido" && m.type === "washer") ||
                        (stage === "lavando" && m.type === "dryer") ||
                        true
                    )}
                    onAdvanced={fetchData}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {showNewOrder && (
        <NewOrderForm
          customers={customers}
          onCreated={() => {
            setShowNewOrder(false);
            fetchData();
          }}
          onClose={() => setShowNewOrder(false)}
        />
      )}
    </>
  );
}
