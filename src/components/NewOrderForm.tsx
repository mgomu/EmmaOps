"use client";

import { useState } from "react";
import {
  BUSINESS_UNIT_LABELS,
  BUSINESS_UNIT_COLORS,
  PAYMENT_METHOD_LABELS,
  type BusinessUnit,
  type PaymentMethod,
  type DeliveryMethod,
} from "@/lib/constants";
import type { CreateOrderInput, Customer } from "@/lib/types";
import { supabase } from "@/lib/supabase";

interface NewOrderFormProps {
  customers: Customer[];
  onCreated: () => void;
  onClose: () => void;
}

export function NewOrderForm({ customers, onCreated, onClose }: NewOrderFormProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [kgAmount, setKgAmount] = useState("");
  const [price, setPrice] = useState("");
  const [businessUnit, setBusinessUnit] = useState<BusinessUnit>("walkin");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup");
  const [address, setAddress] = useState("");
  const [observations, setObservations] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredCustomers = customers.filter(
    (c) => c.business_unit === businessUnit
  );

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!customerName.trim()) newErrors.customer_name = "Nombre requerido";
    if (!kgAmount || parseFloat(kgAmount) <= 0) newErrors.kg_amount = "KG inválido";
    if (!price || parseFloat(price) <= 0) newErrors.price = "Precio inválido";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    const input: CreateOrderInput = {
      customer_name: customerName.trim(),
      customer_id: customerId,
      kg_amount: parseFloat(kgAmount),
      price: parseFloat(price),
      payment_method: paymentMethod,
      business_unit: businessUnit,
      delivery_method: deliveryMethod,
      address: address.trim() || null,
      observations: observations.trim() || null,
    };

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        ...input,
        status: "recibido",
      })
      .select()
      .single();

    if (error || !order) {
      setErrors({ form: "Error al crear orden. Intenta de nuevo." });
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

  const handleCustomerSelect = (customer: Customer) => {
    setCustomerId(customer.id);
    setCustomerName(customer.name);
    if (customer.address) setAddress(customer.address);
  };

  const labelClass =
    "font-display text-[10px] font-medium text-ink-muted uppercase tracking-[0.12em]";
  const inputClass =
    "mt-1 w-full px-3 py-2.5 border border-hairline rounded-md text-sm bg-paper-soft text-ink focus:outline-none focus:border-emma";

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-end z-50">
      <div className="bg-paper w-full rounded-t-xl max-h-[88vh] overflow-y-auto border-t border-hairline">
        <div className="sticky top-0 bg-paper border-b border-hairline px-4 py-3 flex justify-between items-center">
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
                    onClick={() => {
                      setBusinessUnit(key);
                      setCustomerId(null);
                      if (key === "walkin") setCustomerName("");
                    }}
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

          {/* Customer Picker */}
          {businessUnit !== "walkin" && filteredCustomers.length > 0 && (
            <div>
              <label className={labelClass}>Cliente existente</label>
              <div className="mt-1.5 space-y-1">
                {filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleCustomerSelect(c)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm border transition-colors ${
                      customerId === c.id
                        ? "border-emma bg-emma-wash text-emma"
                        : "border-hairline bg-paper-soft text-ink-soft"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer Name */}
          <div>
            <label className={labelClass}>Nombre del cliente</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nombre"
              className={`${inputClass} ${errors.customer_name ? "border-danger" : ""}`}
            />
            {errors.customer_name && (
              <p className="text-[11px] text-danger mt-0.5">{errors.customer_name}</p>
            )}
          </div>

          {/* KG + Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Kilos</label>
              <input
                type="number"
                inputMode="decimal"
                value={kgAmount}
                onChange={(e) => setKgAmount(e.target.value)}
                placeholder="0.0"
                className={`${inputClass} ${errors.kg_amount ? "border-danger" : ""}`}
              />
              {errors.kg_amount && (
                <p className="text-[11px] text-danger mt-0.5">{errors.kg_amount}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Precio</label>
              <input
                type="number"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="$0"
                className={`${inputClass} ${errors.price ? "border-danger" : ""}`}
              />
              {errors.price && (
                <p className="text-[11px] text-danger mt-0.5">{errors.price}</p>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className={labelClass}>Método de pago</label>
            <div className="grid grid-cols-3 gap-2 mt-1.5">
              {(Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][]).map(
                ([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setPaymentMethod(key)}
                    className={`py-2.5 rounded-md text-[12px] font-medium border min-h-[44px] transition-colors ${
                      paymentMethod === key
                        ? "bg-emma text-paper border-emma"
                        : "bg-paper-soft text-ink-muted border-hairline"
                    }`}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Delivery Method */}
          <div>
            <label className={labelClass}>Entrega</label>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <button
                onClick={() => setDeliveryMethod("pickup")}
                className={`py-2.5 rounded-md text-[12px] font-medium border min-h-[44px] transition-colors ${
                  deliveryMethod === "pickup"
                    ? "bg-emma text-paper border-emma"
                    : "bg-paper-soft text-ink-muted border-hairline"
                }`}
              >
                Recoger en tienda
              </button>
              <button
                onClick={() => setDeliveryMethod("delivery")}
                className={`py-2.5 rounded-md text-[12px] font-medium border min-h-[44px] transition-colors ${
                  deliveryMethod === "delivery"
                    ? "bg-emma text-paper border-emma"
                    : "bg-paper-soft text-ink-muted border-hairline"
                }`}
              >
                A domicilio
              </button>
            </div>
          </div>

          {deliveryMethod === "delivery" && (
            <div>
              <label className={labelClass}>Dirección</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dirección de entrega"
                className={inputClass}
              />
            </div>
          )}

          {/* Observations */}
          <div>
            <label className={labelClass}>Observaciones (opcional)</label>
            <textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Instrucciones especiales..."
              rows={2}
              className={inputClass}
            />
          </div>

          {errors.form && (
            <p className="text-sm text-danger">{errors.form}</p>
          )}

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
