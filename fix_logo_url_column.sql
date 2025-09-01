-- Script para corrigir erro PGRST204 - coluna logo_url ausente
-- Execute este script no Supabase Dashboard

-- 1. Verificar se a coluna logo_url existe na tabela salon_config
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'salon_config' AND column_name = 'logo_url';

-- 2. Adicionar a coluna logo_url se não existir
ALTER TABLE public.salon_config ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- 3. Verificar se a coluna foi adicionada com sucesso
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'salon_config' AND column_name = 'logo_url';

-- 4. Verificar estrutura completa da tabela salon_config
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'salon_config' 
ORDER BY ordinal_position;

-- 5. Testar inserção/atualização com a nova coluna
INSERT INTO public.salon_config (name, address, phone, email, logo_url, opening_hours)
VALUES ('Teste Salão', 'Endereço Teste', '(11) 99999-9999', 'teste@salao.com', 'https://exemplo.com/logo.png', '{}')
ON CONFLICT (id) DO UPDATE SET
  logo_url = EXCLUDED.logo_url;

-- 6. Verificar se o teste funcionou
SELECT * FROM public.salon_config WHERE name = 'Teste Salão';

-- 7. Remover dados de teste
DELETE FROM public.salon_config WHERE name = 'Teste Salão';

SELECT 'Script executado com sucesso! Coluna logo_url adicionada.' as status;