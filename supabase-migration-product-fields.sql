-- =====================================================
-- MIGRACIÓN: Agregar campos brand, unit_type y size a products
-- =====================================================
-- Ejecuta este script si ya tienes la base de datos creada
-- y necesitas agregar los nuevos campos de marca, tipo de unidad y talla
-- =====================================================

-- Agregar columna brand (marca)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'products' 
        AND column_name = 'brand'
    ) THEN
        ALTER TABLE public.products ADD COLUMN brand TEXT;
        RAISE NOTICE 'Columna brand agregada exitosamente';
    ELSE
        RAISE NOTICE 'Columna brand ya existe';
    END IF;
END $$;

-- Agregar columna unit_type (tipo de unidad)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'products' 
        AND column_name = 'unit_type'
    ) THEN
        ALTER TABLE public.products ADD COLUMN unit_type TEXT DEFAULT 'unidad';
        
        -- Agregar constraint para valores permitidos
        ALTER TABLE public.products 
        ADD CONSTRAINT products_unit_type_check 
        CHECK (unit_type IN ('unidad', 'docena', 'caja', 'embalaje', 'paquete', 'par'));
        
        RAISE NOTICE 'Columna unit_type agregada exitosamente';
    ELSE
        RAISE NOTICE 'Columna unit_type ya existe';
    END IF;
END $$;

-- Agregar columna size (talla)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'products' 
        AND column_name = 'size'
    ) THEN
        ALTER TABLE public.products ADD COLUMN size TEXT;
        RAISE NOTICE 'Columna size agregada exitosamente';
    ELSE
        RAISE NOTICE 'Columna size ya existe';
    END IF;
END $$;

-- =====================================================
-- ÍNDICES para mejorar rendimiento de búsqueda
-- =====================================================

-- Índice para búsqueda por marca
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand);

-- Índice para búsqueda por tipo de unidad
CREATE INDEX IF NOT EXISTS idx_products_unit_type ON public.products(unit_type);

-- Índice para búsqueda por talla
CREATE INDEX IF NOT EXISTS idx_products_size ON public.products(size);

-- =====================================================
-- VERIFICACIÓN
-- =====================================================
-- Ejecuta esta consulta para verificar que las columnas se agregaron correctamente:
-- SELECT column_name, data_type, column_default 
-- FROM information_schema.columns 
-- WHERE table_name = 'products' 
-- AND column_name IN ('brand', 'unit_type', 'size');

-- =====================================================
-- EJEMPLO DE DATOS
-- =====================================================
-- Para actualizar productos existentes con los nuevos campos:
-- UPDATE public.products SET brand = 'Sin marca', unit_type = 'unidad' WHERE brand IS NULL;
