-- Script para corrigir problema de RLS na tabela services
-- Execute este script no Supabase Dashboard

-- 1. Verificar políticas RLS atuais na tabela services
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'services';

-- 2. Desabilitar temporariamente RLS na tabela services
ALTER TABLE public.services DISABLE ROW LEVEL SECURITY;

-- 3. Verificar se RLS foi desabilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'services';

-- 4. Testar inserção de um serviço de exemplo
INSERT INTO public.services (name, description, price, duration_minutes, category, is_active)
VALUES ('Teste Serviço', 'Descrição teste', 50.00, 30, 'Teste', true)
ON CONFLICT DO NOTHING;

-- 5. Verificar se a inserção funcionou
SELECT * FROM public.services WHERE name = 'Teste Serviço';

-- 6. Remover o serviço de teste
DELETE FROM public.services WHERE name = 'Teste Serviço';

-- 7. Reabilitar RLS (opcional - descomente se necessário)
-- ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- 8. Criar política RLS mais permissiva (se necessário)
-- DROP POLICY IF EXISTS "Allow all operations on services" ON public.services;
-- CREATE POLICY "Allow all operations on services" ON public.services
--   FOR ALL USING (true) WITH CHECK (true);

SELECT 'Script executado com sucesso!' as status;