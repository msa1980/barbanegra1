-- =====================================================
-- SCRIPT PARA ADICIONAR COLUNA welcome_image_url
-- =====================================================
-- Execute este script no Supabase Dashboard > SQL Editor

-- Verificar e adicionar coluna welcome_image_url na tabela salon_config
DO $$
BEGIN
    -- Verificar se a coluna welcome_image_url existe na tabela salon_config
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'salon_config' 
        AND column_name = 'welcome_image_url' 
        AND table_schema = 'public'
    ) THEN
        -- Adicionar a coluna welcome_image_url
        ALTER TABLE public.salon_config 
        ADD COLUMN welcome_image_url TEXT;
        
        RAISE NOTICE 'Coluna welcome_image_url adicionada à tabela salon_config';
    ELSE
        RAISE NOTICE 'Coluna welcome_image_url já existe na tabela salon_config';
    END IF;
END $$;

-- Verificar se a coluna foi adicionada corretamente
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'salon_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Testar uma atualização na tabela (opcional)
-- UPDATE salon_config SET welcome_image_url = 'https://example.com/welcome.jpg' WHERE id = 1;