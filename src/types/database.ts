export type AppointmentStatus = 'agendado' | 'confirmado' | 'concluido' | 'cancelado' | 'em_andamento';
export type PaymentMethod = 'dinheiro' | 'cartao_credito' | 'cartao_debito' | 'pix' | 'boleto';
export type PaymentStatus = 'pendente' | 'pago' | 'cancelado';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  birth_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  specialties?: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  category?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  customer_id: string;
  employee_id: string;
  service_id: string;
  appointment_date: string;
  status: AppointmentStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
  customer?: Customer;
  employee?: Employee;
  service?: Service;
}

export interface Payment {
  id: string;
  appointment_id: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  paid_at?: string;
  created_at: string;
  updated_at: string;
  appointment?: Appointment;
}

export interface LoyaltyCustomer {
  id: string;
  customer_id: string;
  total_points: number;
  total_visits: number;
  created_at: string;
  updated_at: string;
  customer?: Customer;
}

export interface Reward {
  id: string;
  name: string;
  description?: string;
  points_required: number;
  value?: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PointsHistory {
  id: string;
  customer_id: string;
  appointment_id?: string;
  points: number;
  description?: string;
  created_at: string;
  customer?: Customer;
  appointment?: Appointment;
}

export interface RewardRedemption {
  id: string;
  customer_id: string;
  reward_id: string;
  points_used: number;
  redeemed_at: string;
  customer?: Customer;
  reward?: Reward;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  max_stock?: number;
  cost_price?: number;
  sale_price?: number;
  supplier?: string;
  barcode?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}