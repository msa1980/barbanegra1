-- Script alternativo para adicionar apenas as colunas faltantes
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Verificar se a tabela salon_config existe
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'salon_config'
);

-- 2. Adicionar colunas faltantes se não existirem
DO $$ 
BEGIN
    -- Adicionar logo_url se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'salon_config' 
        AND column_name = 'logo_url'
    ) THEN
        ALTER TABLE public.salon_config ADD COLUMN logo_url TEXT;
    END IF;
    
    -- Adicionar welcome_image_url se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'salon_config' 
        AND column_name = 'welcome_image_url'
    ) THEN
        ALTER TABLE public.salon_config ADD COLUMN welcome_image_url TEXT;
    END IF;
END $$;

-- 3. Verificar as colunas da tabela
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'salon_config' 
ORDER BY ordinal_position;

-- 4. Verificar dados existentes
SELECT * FROM public.salon_config LIMIT 1;