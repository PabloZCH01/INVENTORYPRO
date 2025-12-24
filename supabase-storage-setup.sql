-- ============================================
-- CONFIGURACIÓN DE STORAGE PARA IMÁGENES
-- Sistema de Inventario
-- ============================================
-- Ejecuta este script en el SQL Editor de Supabase
-- para configurar el almacenamiento de imágenes de productos

-- 1. Crear el bucket para imágenes de productos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,  -- Bucket público para que las imágenes sean accesibles
  5242880,  -- 5MB límite
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']::text[];

-- 2. Política para permitir uploads públicos (o autenticados)
-- Opción A: Permitir a cualquier usuario autenticado subir imágenes
CREATE POLICY "Allow authenticated uploads" 
ON storage.objects 
FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'product-images');

-- Opción B: Permitir uploads públicos (sin autenticación)
-- Descomenta las siguientes líneas si quieres permitir uploads sin login
-- CREATE POLICY "Allow public uploads" 
-- ON storage.objects 
-- FOR INSERT 
-- TO public 
-- WITH CHECK (bucket_id = 'product-images');

-- 3. Política para permitir lectura pública de las imágenes
CREATE POLICY "Allow public read access" 
ON storage.objects 
FOR SELECT 
TO public 
USING (bucket_id = 'product-images');

-- 4. Política para permitir actualizaciones a usuarios autenticados
CREATE POLICY "Allow authenticated updates" 
ON storage.objects 
FOR UPDATE 
TO authenticated 
USING (bucket_id = 'product-images')
WITH CHECK (bucket_id = 'product-images');

-- 5. Política para permitir eliminación a usuarios autenticados
CREATE POLICY "Allow authenticated deletes" 
ON storage.objects 
FOR DELETE 
TO authenticated 
USING (bucket_id = 'product-images');

-- ============================================
-- ALTERNATIVA: Configurar vía Dashboard de Supabase
-- ============================================
-- Si prefieres configurar manualmente:
--
-- 1. Ve a Storage en el panel de Supabase
-- 2. Crea un nuevo bucket llamado "product-images"
-- 3. Marca la opción "Public bucket"
-- 4. En Policies, añade las siguientes reglas:
--    - INSERT: Para usuarios autenticados
--    - SELECT: Para todos (público)
--    - UPDATE: Para usuarios autenticados
--    - DELETE: Para usuarios autenticados

-- ============================================
-- NOTAS IMPORTANTES
-- ============================================
-- 
-- Las imágenes se guardarán en la ruta: products/{codigo-producto}-{timestamp}.{extension}
-- 
-- La URL pública de las imágenes será:
-- https://[TU-PROJECT-ID].supabase.co/storage/v1/object/public/product-images/products/{filename}
--
-- Si necesitas eliminar el bucket y empezar de nuevo:
-- DELETE FROM storage.objects WHERE bucket_id = 'product-images';
-- DELETE FROM storage.buckets WHERE id = 'product-images';
