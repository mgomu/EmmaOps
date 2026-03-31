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
    return order ? `Orden #${order.id}` : null;
  };

  if (loading) {
    return (
      <div className="p-3">
        <div className="flex gap-2 mb-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 w-32 bg-gray-200 rounded-full animate-pulse" />
          ))}
        </div>
        <div className="flex gap-2">
          {KANBAN_STAGES.map((stage) => (
            <div key={stage} className="min-w-[160px] flex-1">
              <div className="h-6 w-20 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-24 bg-gray-100 rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 text-sm">{error}</p>
        <button
          onClick={() => {
            setLoading(true);
            fetchData();
          }}
          className="mt-3 px-4 py-2 bg-gray-100 rounded text-sm"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Machine status bar */}
      <div className="flex gap-2 px-3 py-2 bg-white border-b overflow-x-auto">
        {machines.map((machine) => {
          const activeOrder = getMachineStatus(machine);
          return (
            <div
              key={machine.id}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                activeOrder
                  ? "bg-orange-50 text-orange-700"
                  : "bg-green-50 text-green-700"
              }`}
            >
              <span
                className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                  activeOrder ? "bg-orange-500" : "bg-green-500"
                }`}
              />
              {machine.name}
              {activeOrder ? ` → ${activeOrder}` : " — Libre"}
            </div>
          );
        })}
      </div>

      {/* Kanban columns */}
      <div className="flex gap-2 p-3 overflow-x-auto min-h-[calc(100vh-120px)]">
        {KANBAN_STAGES.map((stage) => {
          const stageOrders = getOrdersByStage(stage);
          return (
            <div
              key={stage}
              className="min-w-[160px] flex-1 bg-gray-100 rounded-lg p-2"
              role="region"
              aria-label={`${STAGE_DISPLAY_NAMES[stage]} - ${stageOrders.length} orden${stageOrders.length !== 1 ? "es" : ""}`}
            >
              <div className="flex justify-between items-center px-2 py-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
                  {STAGE_DISPLAY_NAMES[stage]}
                </span>
                <span className="text-[10px] bg-gray-200 rounded-full px-2 py-0.5">
                  {stageOrders.length}
                </span>
              </div>

              {stageOrders.length === 0 && stage === "recibido" && orders.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-[11px]">
                  No hay órdenes activas.
                  <br />
                  Crea la primera con [+]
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

      {/* FAB */}
      <button
        onClick={() => setShowNewOrder(true)}
        className="fixed bottom-6 right-6 w-16 h-16 rounded-full bg-[#1a1a2e] text-white text-2xl shadow-lg flex items-center justify-center active:bg-[#2a2a4e] transition-colors z-40"
        aria-label="Nueva orden"
      >
        +
      </button>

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
