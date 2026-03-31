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
      setError("Error al avanzar orden. Intenta de nuevo.");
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
    <div className="bg-white rounded-md p-3 shadow-sm mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-semibold truncate max-w-[120px]">
          #{order.id} {order.customer_name}
        </span>
        <span
          className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded"
          style={{ backgroundColor: buColor + "20", color: buColor }}
        >
          {BUSINESS_UNIT_LABELS[order.business_unit]}
        </span>
      </div>

      <div className="flex justify-between text-[11px] text-gray-500">
        <span>{order.kg_amount} kg</span>
        <span>${order.price}</span>
      </div>

      {currentStage?.machine_id && (
        <div className="text-[11px] text-gray-600 mt-1 bg-gray-100 px-1.5 py-0.5 rounded inline-block">
          Máquina asignada
        </div>
      )}

      {currentStage && !currentStage.ended_at && (
        <ElapsedTimer startedAt={currentStage.started_at} className="mt-1 block" />
      )}

      {error && (
        <p className="text-[11px] text-red-500 mt-1">{error}</p>
      )}

      {nextStages.length > 0 && (
        <div className="mt-2 space-y-1">
          {nextStages.map((stage) => (
            <button
              key={stage}
              onClick={() => handleAdvanceClick(stage)}
              disabled={advancing}
              className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-md text-[12px] text-gray-500 active:bg-gray-100 transition-colors disabled:opacity-50 min-h-[48px]"
            >
              {advancing ? "..." : `→ ${STAGE_DISPLAY_NAMES[stage]}`}
            </button>
          ))}
        </div>
      )}

      {order.status === "listo" && (
        <button
          onClick={() => handleAdvance("finalizado")}
          disabled={advancing}
          className="w-full mt-2 py-2.5 bg-green-600 text-white rounded-md text-[12px] font-medium active:bg-green-700 transition-colors disabled:opacity-50 min-h-[48px]"
        >
          {advancing ? "..." : "✓ Finalizar"}
        </button>
      )}

      {showMachinePicker && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50">
          <div className="bg-white w-full rounded-t-xl p-4 pb-8">
            <h3 className="text-sm font-semibold mb-3">Seleccionar máquina</h3>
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
                  className="py-4 bg-gray-100 rounded-lg text-sm font-medium active:bg-gray-200 transition-colors min-h-[64px]"
                >
                  {machine.name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowMachinePicker(false)}
              className="w-full mt-3 py-2 text-sm text-gray-500"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
