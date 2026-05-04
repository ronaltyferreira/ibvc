-- Security definer function to check admin without recursion
CREATE OR REPLACE FUNCTION public.is_admin(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = _uid AND tipo = 'admin'
  );
$$;

-- Replace recursive policies on users
DROP POLICY IF EXISTS users_admin_all ON public.users;
CREATE POLICY users_admin_all ON public.users
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Replace on other tables that referenced users recursively
DROP POLICY IF EXISTS avisos_gerais_admin_all ON public.avisos_gerais;
CREATE POLICY avisos_gerais_admin_all ON public.avisos_gerais
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS eventos_admin_all ON public.eventos;
CREATE POLICY eventos_admin_all ON public.eventos
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS grupos_admin_all ON public.grupos;
CREATE POLICY grupos_admin_all ON public.grupos
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS membros_grupos_admin_all ON public.membros_grupos;
CREATE POLICY membros_grupos_admin_all ON public.membros_grupos
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS solicitacoes_admin_all ON public.solicitacoes;
CREATE POLICY solicitacoes_admin_all ON public.solicitacoes
  FOR ALL TO public
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Also fix handle_new_user search_path warning
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, nome, telefone, data_nascimento)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'telefone',
    CASE 
      WHEN NEW.raw_user_meta_data->>'data_nascimento' ~ '^\d{4}-\d{2}-\d{2}$' 
      THEN (NEW.raw_user_meta_data->>'data_nascimento')::DATE 
      ELSE NULL 
    END
  );
  RETURN NEW;
END;
$$;