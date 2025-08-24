import { supabase } from '@/integrations/supabase/client';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Valida se o arquivo é uma imagem válida
 */
export const validateImageFile = (file: File): { valid: boolean; error?: string } => {
  // Verificar tipo de arquivo
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Tipo de arquivo não suportado. Use JPEG, PNG, WebP ou GIF.'
    };
  }

  // Verificar tamanho (máximo 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB em bytes
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'Arquivo muito grande. Tamanho máximo: 5MB.'
    };
  }

  return { valid: true };
};

/**
 * Faz upload de uma imagem para o Supabase Storage
 */
export const uploadImage = async (
  file: File,
  folder: 'logos' | 'welcome-images'
): Promise<UploadResult> => {
  try {
    // Validar arquivo
    const validation = validateImageFile(file);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error
      };
    }

    // Gerar nome único para o arquivo
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    // Fazer upload
    const { data, error } = await supabase.storage
      .from('salon-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error('Erro no upload:', error);
      
      // Verificar se é erro de bucket não encontrado
      if (error.message?.includes('The resource was not found') || 
          error.message?.includes('bucket') ||
          error.message?.includes('404')) {
        return {
          success: false,
          error: 'Bucket de storage não configurado. Execute "npx supabase db push" para criar o bucket necessário.'
        };
      }
      
      return {
        success: false,
        error: `Erro ao fazer upload: ${error.message || 'Erro desconhecido'}`
      };
    }

    // Obter URL pública
    const { data: urlData } = supabase.storage
      .from('salon-images')
      .getPublicUrl(data.path);

    return {
      success: true,
      url: urlData.publicUrl
    };
  } catch (error) {
    console.error('Erro no upload:', error);
    return {
      success: false,
      error: 'Erro inesperado ao fazer upload da imagem.'
    };
  }
};

/**
 * Remove uma imagem do Supabase Storage
 */
export const deleteImage = async (url: string): Promise<boolean> => {
  try {
    // Extrair o caminho do arquivo da URL
    const urlParts = url.split('/storage/v1/object/public/salon-images/');
    if (urlParts.length !== 2) {
      console.error('URL inválida para exclusão:', url);
      return false;
    }

    const filePath = urlParts[1];

    const { error } = await supabase.storage
      .from('salon-images')
      .remove([filePath]);

    if (error) {
      console.error('Erro ao excluir imagem:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao excluir imagem:', error);
    return false;
  }
};

/**
 * Cria uma URL de preview para um arquivo selecionado
 */
export const createPreviewUrl = (file: File): string => {
  return URL.createObjectURL(file);
};

/**
 * Libera a URL de preview criada
 */
export const revokePreviewUrl = (url: string): void => {
  URL.revokeObjectURL(url);
};