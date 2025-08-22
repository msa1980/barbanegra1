-- Criar tabela salon_config
CREATE TABLE IF NOT EXISTS public.salon_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Salão de Beleza',
  address TEXT,
  phone TEXT,
  email TEXT,
  opening_hours JSONB DEFAULT '{
    "segunda": {"open": "09:00", "close": "18:00", "closed": false},
    "terca": {"open": "09:00", "close": "18:00", "closed": false},
    "quarta": {"open": "09:00", "close": "18:00", "closed": false},
    "quinta": {"open": "09:00", "close": "18:00", "closed": false},
    "sexta": {"open": "09:00", "close": "18:00", "closed": false},
    "sabado": {"open": "09:00", "close": "16:00", "closed": false},
    "domingo": {"open": "09:00", "close": "16:00", "closed": true}
  }'::jsonb,
  allow_online_booking BOOLEAN DEFAULT true,
  require_confirmation BOOLEAN DEFAULT false,
  cancelation_policy TEXT DEFAULT 'Cancelamentos até 2 horas antes do agendamento.',
  loyalty_points_per_real INTEGER DEFAULT 1,
  low_stock_alert BOOLEAN DEFAULT true,
  low_stock_threshold INTEGER DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS (Row Level Security)
ALTER TABLE public.salon_config ENABLE ROW LEVEL SECURITY;

-- Criar políticas RLS
CREATE POLICY "Allow public read access" ON public.salon_config
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated users to insert" ON public.salon_config
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update" ON public.salon_config
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Criar função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Criar trigger para updated_at
CREATE TRIGGER handle_updated_at
  BEFORE UPDATE ON public.salon_config
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- Inserir configuração padrão
INSERT INTO public.salon_config (name, address, phone, email)
SELECT 'Salão Beleza & Estilo', 'Rua das Flores, 123 - Centro', '(11) 99999-9999', 'contato@salao.com'
WHERE NOT EXISTS (SELECT 1 FROM public.salon_config);