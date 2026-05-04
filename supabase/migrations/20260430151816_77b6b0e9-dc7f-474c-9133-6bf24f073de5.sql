
-- ESTUDOS BÍBLICOS
CREATE TABLE public.estudos_biblicos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  autor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);
ALTER TABLE public.estudos_biblicos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "estudos_select_aprovados" ON public.estudos_biblicos
  FOR SELECT TO authenticated
  USING (public.is_approved_user(auth.uid()));

CREATE POLICY "estudos_admin_all" ON public.estudos_biblicos
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- DEVOCIONAIS
CREATE TABLE public.devocionais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  texto TEXT NOT NULL,
  autor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);
ALTER TABLE public.devocionais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "devocionais_select_aprovados" ON public.devocionais
  FOR SELECT TO authenticated
  USING (public.is_approved_user(auth.uid()));

CREATE POLICY "devocionais_admin_all" ON public.devocionais
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- VISITANTES (somente admin)
CREATE TABLE public.visitantes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT,
  data_visita DATE NOT NULL DEFAULT CURRENT_DATE,
  indicado_por_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  observacoes TEXT,
  registrado_por_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);
ALTER TABLE public.visitantes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "visitantes_admin_all" ON public.visitantes
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Índices
CREATE INDEX idx_devocionais_data ON public.devocionais(data DESC);
CREATE INDEX idx_visitantes_data ON public.visitantes(data_visita DESC);
CREATE INDEX idx_estudos_created ON public.estudos_biblicos(created_at DESC);
