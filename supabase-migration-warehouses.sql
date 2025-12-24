-- =====================================================
-- MIGRACIÓN: Agregar tabla de Almacenes (Warehouses)
-- =====================================================
-- Ejecuta este script SOLO si ya tienes las tablas creadas
-- y quieres agregar la funcionalidad de almacenes
-- =====================================================

-- 1. Crear tabla de almacenes
CREATE TABLE IF NOT EXISTS public.warehouses (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    address TEXT,
    city TEXT,
    phone TEXT,
    email TEXT,
    manager TEXT,
    capacity INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Agregar columna warehouse_id a products (si no existe)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' AND column_name = 'warehouse_id'
    ) THEN
        ALTER TABLE public.products 
        ADD COLUMN warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 3. Agregar columnas warehouse_id y warehouse_to_id a movements (si no existen)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'movements' AND column_name = 'warehouse_id'
    ) THEN
        ALTER TABLE public.movements 
        ADD COLUMN warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'movements' AND column_name = 'warehouse_to_id'
    ) THEN
        ALTER TABLE public.movements 
        ADD COLUMN warehouse_to_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 4. Actualizar el CHECK constraint de movements para incluir 'transferencia'
ALTER TABLE public.movements DROP CONSTRAINT IF EXISTS movements_type_check;
ALTER TABLE public.movements ADD CONSTRAINT movements_type_check 
    CHECK (type IN ('entrada', 'salida', 'transferencia'));

-- 5. Crear índices para warehouses
CREATE INDEX IF NOT EXISTS idx_products_warehouse ON public.products(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_movements_warehouse ON public.movements(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_movements_warehouse_to ON public.movements(warehouse_to_id);
CREATE INDEX IF NOT EXISTS idx_warehouses_code ON public.warehouses(code);
CREATE INDEX IF NOT EXISTS idx_warehouses_status ON public.warehouses(status);

-- 6. Trigger para updated_at en warehouses
DROP TRIGGER IF EXISTS update_warehouses_updated_at ON public.warehouses;
CREATE TRIGGER update_warehouses_updated_at
    BEFORE UPDATE ON public.warehouses
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 7. Actualizar función de stock para manejar transferencias
CREATE OR REPLACE FUNCTION public.update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.type = 'entrada' THEN
        UPDATE public.products 
        SET stock = stock + NEW.quantity,
            updated_at = NOW()
        WHERE id = NEW.product_id;
    ELSIF NEW.type = 'salida' THEN
        UPDATE public.products 
        SET stock = stock - NEW.quantity,
            updated_at = NOW()
        WHERE id = NEW.product_id;
    ELSIF NEW.type = 'transferencia' THEN
        UPDATE public.products 
        SET stock = stock - NEW.quantity,
            updated_at = NOW()
        WHERE id = NEW.product_id AND warehouse_id = NEW.warehouse_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Habilitar RLS en warehouses
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

-- 9. Políticas de acceso para warehouses
CREATE POLICY "Authenticated can view warehouses" ON public.warehouses 
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert warehouses" ON public.warehouses 
    FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update warehouses" ON public.warehouses 
    FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete warehouses" ON public.warehouses 
    FOR DELETE TO authenticated USING (true);

-- 10. Insertar almacenes de ejemplo
INSERT INTO public.warehouses (name, code, address, city, phone, manager, capacity, status) VALUES
    ('Almacén Central', 'ALM-001', 'Av. Principal 123, Centro', 'Ciudad Principal', '+52 55 1234 5678', 'Juan Pérez', 5000, 'active'),
    ('Almacén Norte', 'ALM-002', 'Calle Norte 456, Zona Industrial', 'Ciudad Norte', '+52 55 2345 6789', 'María García', 3000, 'active'),
    ('Almacén Sur', 'ALM-003', 'Blvd. Sur 789, Parque Industrial', 'Ciudad Sur', '+52 55 3456 7890', 'Carlos López', 2500, 'active'),
    ('Almacén Temporal', 'ALM-004', 'Calle Temporal 321', 'Ciudad Principal', '+52 55 4567 8901', 'Ana Martínez', 1000, 'active')
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- FIN DE LA MIGRACIÓN
-- =====================================================
-- Verifica que todo se creó correctamente:
-- SELECT * FROM public.warehouses;
-- =====================================================
