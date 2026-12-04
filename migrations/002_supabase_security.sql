-- Executar após 001 em PostgreSQL/Supabase. Nenhuma tabela comercial é pública.
DO $$ DECLARE t TEXT; BEGIN
 FOREACH t IN ARRAY ARRAY['products','skus','packages','package_items','settings','price_tables','price_history','customers','orders','order_items','quotes','status_history','sessions','events','audit','counters','rate_limits','outbox'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE format('REVOKE ALL ON public.%I FROM anon',t); END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE format('REVOKE ALL ON public.%I FROM authenticated',t); END IF;
 END LOOP;
END $$;
-- A API Next usa uma conexão PostgreSQL privada. Não criar políticas SELECT para visitantes.
