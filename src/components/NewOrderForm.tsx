"use client";

import { useState } from "react";
import {
  BUSINESS_UNIT_LABELS,
  BUSINESS_UNIT_COLORS,
  type BusinessUnit,
} from "@/lib/constants";
import { supabase } from "@/lib/supabase";

interface NewOrderFormProps {
  onCreated: () => void;
  onClose: () => void;
}

export function NewOrderForm({ onCreated, onClose }: NewOrderFormProps) {
  const [orderNumber, setOrderNumber] = useState("");
  const [businessUnit, setBusinessUnit] = useState<BusinessUnit>("walkin");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!orderNumber.trim()) {
      setError("Número de orden requerido");
      return;
    }

    setSubmitting(true);
    setError(null);

    const { data: order, error: insertError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber.trim(),
        business_unit: businessUnit,
        status: "recibido",
      })
      .select()
      .single();

    if (insertError || !order) {
      setError("Error al crear orden. Intenta de nuevo.");
      setSubmitting(false);
      return;
    }

    await supabase.from("order_stages").insert({
      order_id: order.id,
      stage: "recibido",
      started_at: new Date().toISOString(),
    });

    setSubmitting(false);
    onCreated();
  };

  const labelClass =
    "font-display text-[10px] font-medium text-ink-muted uppercase tracking-[0.12em]";
  const inputClass =
    "mt-1 w-full px-3 py-2.5 border border-hairline rounded-md text-sm bg-paper-soft text-ink focus:outline-none focus:border-emma";

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 px-4">
      <div className="bg-paper w-full max-w-sm rounded-xl border border-hairline shadow-lg">
        <div className="bg-paper border-b border-hairline px-4 py-3 flex justify-between items-center rounded-t-xl">
          <h2 className="font-display text-sm font-medium text-emma tracking-tight">
            Nueva Orden
          </h2>
          <button onClick={onClose} className="text-ink-muted text-xl leading-none">
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Business Unit */}
          <div>
            <label className={labelClass}>Tipo de cliente</label>
            <div className="grid grid-cols-3 gap-2 mt-1.5">
              {(Object.entries(BUSINESS_UNIT_LABELS) as [BusinessUnit, string][]).map(
                ([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setBusinessUnit(key)}
                    className="py-2.5 rounded-md text-[12px] font-medium transition-colors min-h-[44px]"
                    style={{
                      backgroundColor:
                        businessUnit === key
                          ? BUSINESS_UNIT_COLORS[key] + "18"
                          : "#fbfaf5",
                      color:
                        businessUnit === key
                          ? BUSINESS_UNIT_COLORS[key]
                          : "#6e6e63",
                      border:
                        businessUnit === key
                          ? `1.5px solid ${BUSINESS_UNIT_COLORS[key]}`
                          : "1.5px solid #d9d7cf",
                    }}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Order Number */}
          <div>
            <label className={labelClass}>Número de orden</label>
            <input
              type="text"
              inputMode="numeric"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Ej. 42"
              autoFocus
              className={`${inputClass} ${error ? "border-danger" : ""}`}
            />
            {error && (
              <p className="text-[11px] text-danger mt-0.5">{error}</p>
            )}
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-3 bg-emma text-paper rounded-md font-display font-medium text-sm active:bg-emma-deep transition-colors disabled:opacity-50 min-h-[48px]"
          >
            {submitting ? "Creando···" : "Crear Orden"}
          </button>
        </div>
      </div>
    </div>
  );
}
