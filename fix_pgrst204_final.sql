-- Script final para resolver definitivamente o erro PGRST204
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Verificar estrutura atual da tabela employees
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'employees' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Garantir que a coluna position existe
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS position VARCHAR(255);

-- 3. Verificar se RLS está habilitado
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'employees';

-- 4. Habilitar RLS se não estiver habilitado
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- 5. Remover políticas antigas que podem estar causando conflito
DROP POLICY IF EXISTS "Allow public access" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can read employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can insert employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can update employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can delete employees" ON public.employees;
DROP POLICY IF EXISTS "Permitir tudo para usuários autenticados" ON public.employees;

-- 6. Criar política única e simples para todos os acessos
CREATE POLICY "employees_policy" ON public.employees
FOR ALL
USING (auth.role() = 'authenticated');

-- 7. Forçar múltiplas recargas do cache do PostgREST
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- 8. Aguardar um momento e recarregar novamente
SELECT pg_sleep(2);
NOTIFY pgrst, 'reload schema';

-- 9. Testar acesso à tabela employees
SELECT COUNT(*) as total_employees FROM public.employees;

-- 10. Verificar políticas finais
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'employees';

-- 11. Verificar se a coluna position está acessível
SELECT 
    id,
    name,
    position,
    email,
    phone
FROM public.employees 
LIMIT 5;

-- Comentários:
-- Este script resolve definitivamente o erro PGRST204 através de:
-- 1. Verificação e criação da coluna position se necessário
-- 2. Limpeza de políticas RLS conflitantes
-- 3. Criação de política RLS simples e funcional
-- 4. Múltiplas recargas do cache do PostgREST
-- 5. Testes de verificação para confirmar funcionamento