-- =====================================================
-- SCRIPT PARA CORRIGIR POLÍTICAS RLS DA TABELA CUSTOMERS
-- =====================================================
-- Este script corrige o erro 42501 (violação de política RLS)
-- Execute no Supabase Dashboard > SQL Editor

-- 1. Remover todas as políticas existentes da tabela customers
DROP POLICY IF EXISTS "Allow public access" ON customers;
DROP POLICY IF EXISTS "public_read_access" ON customers;
DROP POLICY IF EXISTS "public_insert_access" ON customers;
DROP POLICY IF EXISTS "public_update_access" ON customers;
DROP POLICY IF EXISTS "public_delete_access" ON customers;
DROP POLICY IF EXISTS "Permitir leitura para todos" ON customers;
DROP POLICY IF EXISTS "Permitir inserção para todos" ON customers;
DROP POLICY IF EXISTS "Permitir atualização para todos" ON customers;
DROP POLICY IF EXISTS "Permitir tudo para usuários autenticados" ON customers;

-- 2. Habilitar RLS na tabela customers
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- 3. Criar políticas permissivas para acesso público
CREATE POLICY "customers_select_policy" ON customers
    FOR SELECT USING (true);

CREATE POLICY "customers_insert_policy" ON customers
    FOR INSERT WITH CHECK (true);

CREATE POLICY "customers_update_policy" ON customers
    FOR UPDATE USING (true);

CREATE POLICY "customers_delete_policy" ON customers
    FOR DELETE USING (true);

-- 4. Verificar as políticas criadas
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'customers'
ORDER BY policyname;

-- 5. Testar inserção (descomente para testar)
-- INSERT INTO customers (name, email, phone) 
-- VALUES ('Teste Cliente', 'teste@email.com', '11999999999');

-- 6. Verificar se RLS está habilitado
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'customers';