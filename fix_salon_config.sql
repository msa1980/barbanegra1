-- Script para verificar e criar a tabela salon_config
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Verificar se a tabela salon_config existe
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'salon_config'
);

-- 2. Criar a tabela salon_config se não existir
CREATE TABLE IF NOT EXISTS public.salon_config (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL DEFAULT 'Salão de Beleza',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    logo_url TEXT,
    welcome_image_url TEXT,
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

-- 3. Habilitar RLS (Row Level Security)
ALTER TABLE public.salon_config ENABLE ROW LEVEL SECURITY;

-- 4. Criar políticas RLS se não existirem
DO $$ 
BEGIN
    -- Política para leitura pública
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'salon_config' 
        AND policyname = 'Allow public read access to salon config'
    ) THEN
        CREATE POLICY "Allow public read access to salon config" ON public.salon_config
            FOR SELECT USING (true);
    END IF;
    
    -- Política para usuários autenticados
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'salon_config' 
        AND policyname = 'Allow authenticated users to update salon config'
    ) THEN
        CREATE POLICY "Allow authenticated users to update salon config" ON public.salon_config
            FOR ALL USING (auth.role() = 'authenticated');
    END IF;
END $$;

-- 5. Criar função para atualizar updated_at se não existir
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 6. Criar trigger se não existir
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'handle_salon_config_updated_at'
    ) THEN
        CREATE TRIGGER handle_salon_config_updated_at
            BEFORE UPDATE ON public.salon_config
            FOR EACH ROW
            EXECUTE PROCEDURE public.handle_updated_at();
    END IF;
END $$;

-- 7. Inserir configuração padrão se a tabela estiver vazia
INSERT INTO public.salon_config (
    name, 
    address, 
    phone, 
    email
) 
SELECT 
    'Salão Beleza & Estilo',
    'Rua das Flores, 123 - Centro',
    '(11) 99999-9999',
    'contato@salaobeleza.com'
WHERE NOT EXISTS (SELECT 1 FROM public.salon_config);

-- 8. Verificar se a configuração foi criada
SELECT * FROM public.salon_config LIMIT 1;

-- 9. Verificar políticas RLS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'salon_config';