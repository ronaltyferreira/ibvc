CREATE OR REPLACE FUNCTION public.is_approved_user(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = _uid
      AND status_aprovacao = 'aprovado'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_tipo(_uid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tipo
  FROM public.users
  WHERE id = _uid
$$;

CREATE OR REPLACE FUNCTION public.current_user_status(_uid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT status_aprovacao
  FROM public.users
  WHERE id = _uid
$$;

DROP POLICY IF EXISTS users_select_approved_directory ON public.users;
CREATE POLICY users_select_approved_directory
ON public.users
FOR SELECT
TO public
USING (
  auth.role() = 'authenticated'
  AND status_aprovacao = 'aprovado'
  AND public.is_approved_user(auth.uid())
);

DROP POLICY IF EXISTS users_update_own_safe ON public.users;
CREATE POLICY users_update_own_safe
ON public.users
FOR UPDATE
TO public
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND tipo = public.current_user_tipo(auth.uid())
  AND status_aprovacao = public.current_user_status(auth.uid())
);