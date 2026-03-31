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

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end z-50">
      <div className="bg-white w-full rounded-t-xl max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
          <h2 className="text-base font-semibold">Nueva Orden</h2>
          <button onClick={onClose} className="text-gray-400 text-xl">×</button>
        </div>

        <div className="p-4 space-y-4">
          {/* Business Unit */}
          <div>
            <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              Tipo de cliente
            </label>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {(Object.entries(BUSINESS_UNIT_LABELS) as [BusinessUnit, string][]).map(
                ([key, label]) => (
                  <button
                    key={key}
                    onClick={() => {
                      setBusinessUnit(key);
                      setCustomerId(null);
                      if (key === "walkin") setCustomerName("");
                    }}
                    className="py-3 rounded-md text-sm font-medium transition-colors min-h-[48px]"
                    style={{
                      backgroundColor:
                        businessUnit === key
                          ? BUSINESS_UNIT_COLORS[key] + "20"
                          : "#f3f4f6",
                      color:
                        businessUnit === key
                          ? BUSINESS_UNIT_COLORS[key]
                          : "#666",
                      border:
                        businessUnit === key
                          ? `2px solid ${BUSINESS_UNIT_COLORS[key]}`
                          : "2px solid transparent",
                    }}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Customer Picker for B2B/Subscription */}
          {businessUnit !== "walkin" && filteredCustomers.length > 0 && (
            <div>
              <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Cliente existente
              </label>
              <div className="mt-1 space-y-1">
                {filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleCustomerSelect(c)}
                    className={`w-full text-left px-3 py-2 rounded text-sm ${
                      customerId === c.id
                        ? "bg-blue-50 border border-blue-300"
                        : "bg-gray-50"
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
            <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              Nombre del cliente
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nombre"
              className={`mt-1 w-full px-3 py-2.5 border rounded-md text-sm ${
                errors.customer_name ? "border-red-500" : "border-gray-300"
              }`}
            />
            {errors.customer_name && (
              <p className="text-[11px] text-red-500 mt-0.5">{errors.customer_name}</p>
            )}
          </div>

          {/* KG + Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Kilos
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={kgAmount}
                onChange={(e) => setKgAmount(e.target.value)}
                placeholder="0.0"
                className={`mt-1 w-full px-3 py-2.5 border rounded-md text-sm ${
                  errors.kg_amount ? "border-red-500" : "border-gray-300"
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Precio
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="$0"
                className={`mt-1 w-full px-3 py-2.5 border rounded-md text-sm ${
                  errors.price ? "border-red-500" : "border-gray-300"
                }`}
              />
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              Método de pago
            </label>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {(
                Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setPaymentMethod(key)}
                  className={`py-2.5 rounded-md text-sm min-h-[48px] ${
                    paymentMethod === key
                      ? "bg-[#1a1a2e] text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Delivery Method */}
          <div>
            <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              Entrega
            </label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                onClick={() => setDeliveryMethod("pickup")}
                className={`py-2.5 rounded-md text-sm min-h-[48px] ${
                  deliveryMethod === "pickup"
                    ? "bg-[#1a1a2e] text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                Recoger en tienda
              </button>
              <button
                onClick={() => setDeliveryMethod("delivery")}
                className={`py-2.5 rounded-md text-sm min-h-[48px] ${
                  deliveryMethod === "delivery"
                    ? "bg-[#1a1a2e] text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                A domicilio
              </button>
            </div>
          </div>

          {deliveryMethod === "delivery" && (
            <div>
              <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                Dirección
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dirección de entrega"
                className="mt-1 w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
          )}

          {/* Observations */}
          <div>
            <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              Observaciones (opcional)
            </label>
            <textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Instrucciones especiales..."
              rows={2}
              className="mt-1 w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm"
            />
          </div>

          {errors.form && (
            <p className="text-sm text-red-500">{errors.form}</p>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-3 bg-[#1a1a2e] text-white rounded-md font-medium text-sm active:bg-[#2a2a4e] transition-colors disabled:opacity-50 min-h-[48px]"
          >
            {submitting ? "Creando..." : "Crear Orden"}
          </button>
        </div>
      </div>
    </div>
  );
}
