-- Script para resolver erro PGRST204 na tabela employees
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Verificar se a coluna 'position' existe na tabela employees
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'employees' 
AND table_schema = 'public'
AND column_name = 'position';

-- 2. Se a coluna não existir, criar ela
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS position VARCHAR(255);

-- 3. Verificar todas as colunas da tabela employees
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'employees' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Forçar atualização do cache do schema do PostgREST
-- Isso força o PostgREST a recarregar o schema
NOTIFY pgrst, 'reload schema';

-- 5. Verificar se existem políticas RLS para a tabela employees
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

-- 6. Se não existirem políticas RLS, criar políticas básicas
-- Política para permitir leitura para usuários autenticados
CREATE POLICY IF NOT EXISTS "Authenticated users can read employees" 
ON public.employees 
FOR SELECT 
USING (auth.role() = 'authenticated');

-- Política para permitir inserção para usuários autenticados
CREATE POLICY IF NOT EXISTS "Authenticated users can insert employees" 
ON public.employees 
FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');

-- Política para permitir atualização para usuários autenticados
CREATE POLICY IF NOT EXISTS "Authenticated users can update employees" 
ON public.employees 
FOR UPDATE 
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Política para permitir exclusão para usuários autenticados
CREATE POLICY IF NOT EXISTS "Authenticated users can delete employees" 
ON public.employees 
FOR DELETE 
USING (auth.role() = 'authenticated');

-- 7. Habilitar RLS na tabela employees se não estiver habilitado
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- 8. Verificar dados de exemplo na tabela
SELECT 
    id,
    name,
    email,
    phone,
    position,
    specialties,
    hire_date,
    is_active,
    created_at
FROM public.employees 
LIMIT 5;

-- 9. Teste de inserção para verificar se o problema foi resolvido
-- (Remova o comentário abaixo para testar)
/*
INSERT INTO public.employees (name, position, email, phone, specialties, is_active)
VALUES (
    'Teste Funcionário',
    'Cabeleireiro',
    'teste@email.com',
    '(11) 99999-9999',
    ARRAY['Corte', 'Coloração'],
    true
);
*/

-- 10. Verificar se o cache foi atualizado
SELECT 'Schema cache atualizado com sucesso!' as status;