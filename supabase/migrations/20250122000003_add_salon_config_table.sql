-- Criar tabela para configurações do salão
CREATE TABLE IF NOT EXISTS public.salon_config (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL DEFAULT 'Salão de Beleza',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    opening_hours JSONB DEFAULT '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "09:00", "close": "16:00", "closed": true}
    }',
    allow_online_booking BOOLEAN DEFAULT true,
    require_confirmation BOOLEAN DEFAULT false,
    cancelation_policy TEXT DEFAULT 'Cancelamentos até 2 horas antes do agendamento.',
    loyalty_points_per_real DECIMAL(10,2) DEFAULT 1.00,
    low_stock_alert BOOLEAN DEFAULT true,
    low_stock_threshold INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Inserir configuração padrão
INSERT INTO public.salon_config (
    name, 
    address, 
    phone, 
    email
) VALUES (
    'Salão Beleza & Estilo',
    'Rua das Flores, 123 - Centro\nSão Paulo - SP\nCEP: 01234-567',
    '(11) 99999-9999',
    'contato@salaobeleza.com'
) ON CONFLICT DO NOTHING;

-- Habilitar RLS (Row Level Security)
ALTER TABLE public.salon_config ENABLE ROW LEVEL SECURITY;

-- Política para permitir leitura pública das configurações
CREATE POLICY "Allow public read access to salon config" ON public.salon_config
    FOR SELECT USING (true);

-- Política para permitir apenas usuários autenticados modificarem
CREATE POLICY "Allow authenticated users to update salon config" ON public.salon_config
    FOR ALL USING (auth.role() = 'authenticated');

-- Função para atualizar o timestamp updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar automaticamente o updated_at
CREATE TRIGGER handle_salon_config_updated_at
    BEFORE UPDATE ON public.salon_config
    FOR EACH ROW
    EXECUTE PROCEDURE public.handle_updated_at();