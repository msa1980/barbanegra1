-- Script para verificar o status atual da tabela salon_config
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Verificar se a tabela salon_config existe
SELECT 
    table_name,
    table_schema
FROM information_schema.tables 
WHERE table_name = 'salon_config' 
AND table_schema = 'public';

-- 2. Verificar todas as colunas da tabela salon_config
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'salon_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. Verificar se existem dados na tabela
SELECT COUNT(*) as total_records FROM public.salon_config;

-- 4. Mostrar os dados existentes (se houver)
SELECT 
    id,
    name,
    address,
    phone,
    email,
    logo_url,
    welcome_image_url,
    created_at,
    updated_at
FROM public.salon_config 
LIMIT 5;

-- 5. Verificar políticas RLS
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'salon_config';