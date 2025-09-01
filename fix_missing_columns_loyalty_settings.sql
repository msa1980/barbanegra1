-- =====================================================
-- SCRIPT PARA CORRIGIR COLUNAS AUSENTES
-- =====================================================
-- Este script adiciona as colunas ausentes que estão causando erros PGRST204

-- 1. Verificar e adicionar coluna is_active na tabela loyalty_tiers
DO $$
BEGIN
    -- Verificar se a coluna is_active existe na tabela loyalty_tiers
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'loyalty_tiers' 
        AND column_name = 'is_active' 
        AND table_schema = 'public'
    ) THEN
        -- Adicionar a coluna is_active
        ALTER TABLE public.loyalty_tiers 
        ADD COLUMN is_active BOOLEAN DEFAULT true;
        
        RAISE NOTICE 'Coluna is_active adicionada à tabela loyalty_tiers';
    ELSE
        RAISE NOTICE 'Coluna is_active já existe na tabela loyalty_tiers';
    END IF;
END $$;

-- 2. Verificar e adicionar coluna welcome_image_url na tabela salon_config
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

-- 3. Verificar estrutura das tabelas após as alterações
SELECT 'loyalty_tiers' as tabela, column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'loyalty_tiers' 
AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'salon_config' as tabela, column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'salon_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Testar inserção/atualização com as novas colunas
-- Teste para loyalty_tiers
INSERT INTO public.loyalty_tiers (name, min_points, max_points, discount_percentage, benefits, color, is_active)
VALUES ('Teste', 0, 100, 5.0, ARRAY['Teste'], '#000000', true)
ON CONFLICT DO NOTHING;

-- Teste para salon_config
INSERT INTO public.salon_config (salon_name, welcome_image_url)
VALUES ('Teste Salão', 'https://exemplo.com/imagem.jpg')
ON CONFLICT DO NOTHING;

-- Limpar dados de teste
DELETE FROM public.loyalty_tiers WHERE name = 'Teste';
DELETE FROM public.salon_config WHERE salon_name = 'Teste Salão';

SELECT 'Script executado com sucesso!' as status;