-- Supabase policy para permitir SELECT en la tabla usuarios desde el frontend
-- Ejecuta esto en el SQL editor de Supabase.

-- 1. Habilitar RLS en la tabla usuarios
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;

-- 2. Permitir que el role anon pueda leer usuarios
CREATE POLICY "allow anon select usuarios"
  ON public.usuarios
  FOR SELECT
  USING (true);

-- 3. Si quieres probar rápidamente, deshabilita RLS temporalmente:
-- ALTER TABLE public.usuarios DISABLE ROW LEVEL SECURITY;

-- Nota: esta política permite leer todos los usuarios desde la anon key.
-- En producción deberías restringirla más y/o usar un endpoint seguro para login.

-- =========================================================
-- POLITICAS ADICIONALES PARA PANEL ADMIN (MODO DESARROLLO)
-- =========================================================
-- Estas políticas permiten CRUD con la anon key en las tablas del panel.
-- Ajusta o endurece estas reglas antes de producción.

ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detalle_pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservas_juegos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detalle_facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mesas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracion ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow anon all productos" ON public.productos;
CREATE POLICY "allow anon all productos"
  ON public.productos
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all pedidos" ON public.pedidos;
CREATE POLICY "allow anon all pedidos"
  ON public.pedidos
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all detalle_pedidos" ON public.detalle_pedidos;
CREATE POLICY "allow anon all detalle_pedidos"
  ON public.detalle_pedidos
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all reservas_juegos" ON public.reservas_juegos;
CREATE POLICY "allow anon all reservas_juegos"
  ON public.reservas_juegos
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all facturas" ON public.facturas;
CREATE POLICY "allow anon all facturas"
  ON public.facturas
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all detalle_facturas" ON public.detalle_facturas;
CREATE POLICY "allow anon all detalle_facturas"
  ON public.detalle_facturas
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all mesas" ON public.mesas;
CREATE POLICY "allow anon all mesas"
  ON public.mesas
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all clientes" ON public.clientes;
CREATE POLICY "allow anon all clientes"
  ON public.clientes
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "allow anon all configuracion" ON public.configuracion;
CREATE POLICY "allow anon all configuracion"
  ON public.configuracion
  FOR ALL
  USING (true)
  WITH CHECK (true);