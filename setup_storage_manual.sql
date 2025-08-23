-- Script para configurar manualmente o Supabase Storage
-- Execute este script no SQL Editor do Supabase Dashboard

-- 1. Criar bucket para imagens do salão
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'salon-images',
  'salon-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) ON CONFLICT (id) DO NOTHING;

-- 2. Política para permitir leitura pública das imagens
CREATE POLICY "Public read access for salon images" ON storage.objects
  FOR SELECT USING (bucket_id = 'salon-images');

-- 3. Política para permitir upload apenas para usuários autenticados
CREATE POLICY "Authenticated users can upload salon images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'salon-images' AND
    auth.role() = 'authenticated'
  );

-- 4. Política para permitir atualização apenas para usuários autenticados
CREATE POLICY "Authenticated users can update salon images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'salon-images' AND
    auth.role() = 'authenticated'
  );

-- 5. Política para permitir exclusão apenas para usuários autenticados
CREATE POLICY "Authenticated users can delete salon images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'salon-images' AND
    auth.role() = 'authenticated'
  );

-- Verificar se o bucket foi criado com sucesso
SELECT * FROM storage.buckets WHERE id = 'salon-images';