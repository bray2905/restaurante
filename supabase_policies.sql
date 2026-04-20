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
