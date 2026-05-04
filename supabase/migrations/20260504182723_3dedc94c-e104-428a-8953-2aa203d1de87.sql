CREATE OR REPLACE FUNCTION public.is_lider_do_grupo(_uid uuid, _grupo_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.membros_grupos
    WHERE user_id = _uid AND grupo_id = _grupo_id AND e_lider = true
  );
$$;

DROP POLICY IF EXISTS membros_grupos_lider_insert ON public.membros_grupos;
CREATE POLICY membros_grupos_lider_insert
ON public.membros_grupos
FOR INSERT
TO authenticated
WITH CHECK (public.is_lider_do_grupo(auth.uid(), grupo_id));

DROP POLICY IF EXISTS membros_grupos_lider_delete ON public.membros_grupos;
CREATE POLICY membros_grupos_lider_delete
ON public.membros_grupos
FOR DELETE
TO authenticated
USING (
  public.is_lider_do_grupo(auth.uid(), grupo_id)
  AND e_lider IS NOT TRUE
);