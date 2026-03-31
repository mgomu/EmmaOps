import type {
  Stage,
  BusinessUnit,
  PaymentMethod,
  DeliveryMethod,
  MachineType,
} from "./constants";

export interface Machine {
  id: string;
  name: string;
  type: MachineType;
  maintenance_threshold: number;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  business_unit: "b2b" | "subscription";
  phone: string | null;
  address: string | null;
  created_at: string;
}

export interface Order {
  id: number;
  customer_id: string | null;
  customer_name: string;
  kg_amount: number;
  price: number;
  payment_method: PaymentMethod;
  business_unit: BusinessUnit;
  delivery_method: DeliveryMethod;
  address: string | null;
  observations: string | null;
  status: Stage;
  created_at: string;
}

export interface OrderStage {
  id: string;
  order_id: number;
  stage: Stage;
  machine_id: string | null;
  started_at: string;
  ended_at: string | null;
}

export interface OrderWithStages extends Order {
  order_stages: OrderStage[];
}

export interface MachineWithCycles extends Machine {
  total_cycles: number;
  current_order_id: number | null;
  current_order_customer: string | null;
}

export interface CreateOrderInput {
  customer_name: string;
  customer_id?: string | null;
  kg_amount: number;
  price: number;
  payment_method: PaymentMethod;
  business_unit: BusinessUnit;
  delivery_method: DeliveryMethod;
  address?: string | null;
  observations?: string | null;
}

export interface AdvanceStageInput {
  order_id: number;
  target_stage: Stage;
  machine_id?: string | null;
}
