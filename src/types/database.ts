export interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  category?: string;
  is_active: boolean;
  commission_rate?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  birth_date?: string;
  avatar_url?: string;
  total_visits: number;
  total_spent: number;
  loyalty_points: number;
  last_visit?: string;
  is_active: boolean;
  preferences?: any;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  position?: string;
  specialties: string[];
  hire_date?: string;
  salary?: number;
  commission_rate?: number;
  schedule: any; // Using any to handle JSON from database
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type AppointmentStatus = 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado' | 'nao_compareceu';
export type PaymentMethod = 'dinheiro' | 'cartao_credito' | 'cartao_debito' | 'pix' | 'transferencia';
export type PaymentStatus = 'pendente' | 'pago' | 'cancelado';

export interface Appointment {
  id: string;
  customer_id: string;
  employee_id: string;
  service_id?: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  notes?: string;
  total_price?: number;
  discount_amount?: number;
  final_price?: number;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  reminder_sent?: boolean;
  created_at: string;
  updated_at: string;
  customers?: Customer;
  employees?: Employee;
  services?: Service;
  appointment_services?: any[];
}