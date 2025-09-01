-- ========================================
-- SOLUÇÃO DEFINITIVA PARA ERRO PGRST204
-- ========================================
-- Execute este script COMPLETO no SQL Editor do Supabase Dashboard
-- Acesse: https://supabase.com/dashboard/project/xgvgrmkvlibypfzgveab/sql

-- PASSO 1: Verificar estrutura da tabela employees
SELECT 'VERIFICANDO ESTRUTURA DA TABELA EMPLOYEES' as status;
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'employees' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- PASSO 2: Garantir que a coluna position existe
SELECT 'GARANTINDO QUE A COLUNA POSITION EXISTE' as status;
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS position VARCHAR(255);

-- PASSO 3: Habilitar RLS
SELECT 'HABILITANDO ROW LEVEL SECURITY' as status;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- PASSO 4: Remover todas as políticas antigas
SELECT 'REMOVENDO POLÍTICAS ANTIGAS' as status;
DROP POLICY IF EXISTS "Allow public access" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can read employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can insert employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can update employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users can delete employees" ON public.employees;
DROP POLICY IF EXISTS "Permitir tudo para usuários autenticados" ON public.employees;
DROP POLICY IF EXISTS "employees_policy" ON public.employees;

-- PASSO 5: Criar política única e simples
SELECT 'CRIANDO NOVA POLÍTICA RLS' as status;
CREATE POLICY "employees_full_access" ON public.employees
FOR ALL
USING (auth.role() = 'authenticated');

-- PASSO 6: Forçar reload do cache do PostgREST (MÚLTIPLAS VEZES)
SELECT 'FORÇANDO RELOAD DO CACHE POSTGREST' as status;
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- Aguardar 2 segundos
SELECT pg_sleep(2);

-- Recarregar novamente
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- Aguardar mais 2 segundos
SELECT pg_sleep(2);

-- Terceira recarga para garantir
NOTIFY pgrst, 'reload schema';

-- PASSO 7: Verificar se tudo está funcionando
SELECT 'TESTANDO ACESSO À TABELA EMPLOYEES' as status;
SELECT COUNT(*) as total_employees FROM public.employees;

-- PASSO 8: Verificar políticas finais
SELECT 'VERIFICANDO POLÍTICAS FINAIS' as status;
SELECT 
    policyname,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'employees';

-- PASSO 9: Testar acesso à coluna position especificamente
SELECT 'TESTANDO ACESSO À COLUNA POSITION' as status;
SELECT 
    id,
    name,
    position,
    email
FROM public.employees 
LIMIT 3;

-- PASSO 10: Verificar se RLS está habilitado
SELECT 'VERIFICANDO STATUS DO RLS' as status;
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'employees';

SELECT 'SCRIPT EXECUTADO COM SUCESSO!' as status;
SELECT 'Agora reinicie o servidor de desenvolvimento (npm run dev)' as proxima_acao;

-- ========================================
-- INSTRUÇÕES APÓS EXECUTAR ESTE SCRIPT:
-- ========================================
-- 1. Pare o servidor de desenvolvimento (Ctrl+C)
-- 2. Execute: npm run dev
-- 3. Teste adicionar um funcionário com cargo/position
-- 4. O erro PGRST204 deve estar resolvido
-- ========================================