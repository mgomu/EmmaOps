"use client";

import { useState } from "react";
import type { Order, OrderStage, Machine } from "@/lib/types";
import {
  STAGE_DISPLAY_NAMES,
  BUSINESS_UNIT_LABELS,
  BUSINESS_UNIT_COLORS,
  ALLOWED_TRANSITIONS,
  MACHINE_REQUIRED_STAGES,
  type Stage,
} from "@/lib/constants";
import { ElapsedTimer } from "./ElapsedTimer";
import { supabase } from "@/lib/supabase";

interface OrderCardProps {
  order: Order;
  currentStage: OrderStage | null;
  machines: Machine[];
  onAdvanced: () => void;
}

export function OrderCard({
  order,
  currentStage,
  machines,
  onAdvanced,
}: OrderCardProps) {
  const [showMachinePicker, setShowMachinePicker] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextStages = ALLOWED_TRANSITIONS[order.status];

  const handleAdvance = async (targetStage: Stage, machineId?: string) => {
    setAdvancing(true);
    setError(null);
    setShowMachinePicker(false);

    const { error: rpcError } = await supabase.rpc("advance_stage", {
      p_order_id: order.id,
      p_target_stage: targetStage,
      p_machine_id: machineId || null,
    });

    if (rpcError) {
      setError("Error al avanzar. Intenta de nuevo.");
      setAdvancing(false);
      return;
    }

    setAdvancing(false);
    onAdvanced();
  };

  const handleAdvanceClick = (targetStage: Stage) => {
    if (MACHINE_REQUIRED_STAGES.includes(targetStage)) {
      setShowMachinePicker(true);
    } else {
      handleAdvance(targetStage);
    }
  };

  const buColor = BUSINESS_UNIT_COLORS[order.business_unit];

  return (
    <div className="bg-white border border-hairline rounded-md p-3 shadow-xs mt-2">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <span className="font-display text-[13px] font-medium text-ink-soft truncate leading-tight">
          #{order.id} {order.customer_name}
        </span>
        <span
          className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.06em] px-1.5 py-0.5 rounded-sm"
          style={{ backgroundColor: buColor + "18", color: buColor }}
        >
          {BUSINESS_UNIT_LABELS[order.business_unit]}
        </span>
      </div>

      <div className="flex justify-between text-[11px] text-ink-muted">
        <span>{order.kg_amount} kg</span>
        <span>${order.price.toLocaleString()}</span>
      </div>

      {currentStage?.machine_id && (
        <div className="text-[10px] text-ink-muted mt-1.5 border border-hairline px-1.5 py-0.5 rounded inline-block">
          Máquina asignada
        </div>
      )}

      {currentStage && !currentStage.ended_at && (
        <ElapsedTimer startedAt={currentStage.started_at} className="mt-1.5 block" />
      )}

      {error && (
        <p className="text-[11px] text-danger mt-1">{error}</p>
      )}

      {nextStages.length > 0 && (
        <div className="mt-2 space-y-1">
          {nextStages.map((stage) => (
            <button
              key={stage}
              onClick={() => handleAdvanceClick(stage)}
              disabled={advancing}
              className="w-full py-2.5 border border-dashed border-hairline-strong rounded-md text-[11px] text-ink-muted active:bg-cream transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {advancing ? "···" : `→ ${STAGE_DISPLAY_NAMES[stage]}`}
            </button>
          ))}
        </div>
      )}

      {order.status === "listo" && (
        <button
          onClick={() => handleAdvance("finalizado")}
          disabled={advancing}
          className="w-full mt-2 py-2.5 bg-emma text-paper rounded-md text-[12px] font-medium font-display active:bg-emma-deep transition-colors disabled:opacity-50 min-h-[44px]"
        >
          {advancing ? "···" : "Finalizar orden"}
        </button>
      )}

      {showMachinePicker && (
        <div className="fixed inset-0 bg-ink/40 flex items-end z-50">
          <div className="bg-paper w-full rounded-t-xl p-4 pb-8 border-t border-hairline">
            <h3 className="font-display text-sm font-medium text-emma mb-3">
              Seleccionar máquina
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {machines.map((machine) => (
                <button
                  key={machine.id}
                  onClick={() =>
                    handleAdvance(
                      nextStages.find((s) =>
                        MACHINE_REQUIRED_STAGES.includes(s)
                      )!,
                      machine.id
                    )
                  }
                  className="py-4 border border-hairline rounded-md text-sm text-ink-soft active:bg-cream transition-colors min-h-[56px]"
                >
                  {machine.name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowMachinePicker(false)}
              className="w-full mt-3 py-2 text-[11px] text-ink-muted tracking-[0.1em] uppercase font-display"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
