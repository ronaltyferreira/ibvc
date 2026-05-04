export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      avisos_gerais: {
        Row: {
          autor_id: string | null
          created_at: string | null
          id: string
          mensagem: string
          titulo: string
        }
        Insert: {
          autor_id?: string | null
          created_at?: string | null
          id?: string
          mensagem: string
          titulo: string
        }
        Update: {
          autor_id?: string | null
          created_at?: string | null
          id?: string
          mensagem?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_gerais_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_grupos: {
        Row: {
          autor_id: string | null
          created_at: string | null
          grupo_id: string | null
          id: string
          mensagem: string
          titulo: string
        }
        Insert: {
          autor_id?: string | null
          created_at?: string | null
          grupo_id?: string | null
          id?: string
          mensagem: string
          titulo: string
        }
        Update: {
          autor_id?: string | null
          created_at?: string | null
          grupo_id?: string | null
          id?: string
          mensagem?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_grupos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_grupos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias_financeiro: {
        Row: {
          cor: string
          created_at: string | null
          descricao: string | null
          id: string
          nome: string
          tipo: string
        }
        Insert: {
          cor?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          cor?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      contribuicoes_membros: {
        Row: {
          created_at: string | null
          data: string
          forma_pagamento: string | null
          id: string
          transacao_id: string | null
          user_id: string | null
          valor: number
        }
        Insert: {
          created_at?: string | null
          data?: string
          forma_pagamento?: string | null
          id?: string
          transacao_id?: string | null
          user_id?: string | null
          valor: number
        }
        Update: {
          created_at?: string | null
          data?: string
          forma_pagamento?: string | null
          id?: string
          transacao_id?: string | null
          user_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "contribuicoes_membros_transacao_id_fkey"
            columns: ["transacao_id"]
            isOneToOne: false
            referencedRelation: "transacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contribuicoes_membros_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      devocionais: {
        Row: {
          autor_id: string | null
          created_at: string | null
          data: string
          id: string
          texto: string
          titulo: string
        }
        Insert: {
          autor_id?: string | null
          created_at?: string | null
          data?: string
          id?: string
          texto: string
          titulo: string
        }
        Update: {
          autor_id?: string | null
          created_at?: string | null
          data?: string
          id?: string
          texto?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "devocionais_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      estudos_biblicos: {
        Row: {
          autor_id: string | null
          created_at: string | null
          id: string
          texto: string
          titulo: string
        }
        Insert: {
          autor_id?: string | null
          created_at?: string | null
          id?: string
          texto: string
          titulo: string
        }
        Update: {
          autor_id?: string | null
          created_at?: string | null
          id?: string
          texto?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "estudos_biblicos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          created_at: string | null
          data: string
          hora: string | null
          id: string
          titulo: string
        }
        Insert: {
          created_at?: string | null
          data: string
          hora?: string | null
          id?: string
          titulo: string
        }
        Update: {
          created_at?: string | null
          data?: string
          hora?: string | null
          id?: string
          titulo?: string
        }
        Relationships: []
      }
      grupos: {
        Row: {
          created_at: string | null
          descricao: string | null
          id: string
          nome: string
        }
        Insert: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      leituras_avisos: {
        Row: {
          aviso_id: string
          lido: boolean | null
          user_id: string
        }
        Insert: {
          aviso_id: string
          lido?: boolean | null
          user_id: string
        }
        Update: {
          aviso_id?: string
          lido?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leituras_avisos_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "avisos_gerais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leituras_avisos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      membros_grupos: {
        Row: {
          e_lider: boolean | null
          grupo_id: string
          user_id: string
        }
        Insert: {
          e_lider?: boolean | null
          grupo_id: string
          user_id: string
        }
        Update: {
          e_lider?: boolean | null
          grupo_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membros_grupos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_grupos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sermoes: {
        Row: {
          audio_url: string | null
          autor_id: string | null
          capitulo_fim: number | null
          capitulo_inicio: number | null
          created_at: string | null
          data: string
          descricao: string | null
          id: string
          imagem_url: string | null
          livro: string | null
          pregador: string
          titulo: string
          versiculo_fim: number | null
          versiculo_inicio: number | null
          video_url: string | null
        }
        Insert: {
          audio_url?: string | null
          autor_id?: string | null
          capitulo_fim?: number | null
          capitulo_inicio?: number | null
          created_at?: string | null
          data: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          livro?: string | null
          pregador: string
          titulo: string
          versiculo_fim?: number | null
          versiculo_inicio?: number | null
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          autor_id?: string | null
          capitulo_fim?: number | null
          capitulo_inicio?: number | null
          created_at?: string | null
          data?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          livro?: string | null
          pregador?: string
          titulo?: string
          versiculo_fim?: number | null
          versiculo_inicio?: number | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sermoes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes: {
        Row: {
          created_at: string | null
          descricao: string
          id: string
          status: string | null
          tipo: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          descricao: string
          id?: string
          status?: string | null
          tipo: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          descricao?: string
          id?: string
          status?: string | null
          tipo?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      transacoes: {
        Row: {
          categoria_id: string | null
          created_at: string | null
          created_by: string | null
          data: string
          descricao: string
          id: string
          observacao: string | null
          tipo: string
          user_id: string | null
          valor: number
        }
        Insert: {
          categoria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string
          descricao: string
          id?: string
          observacao?: string | null
          tipo: string
          user_id?: string | null
          valor: number
        }
        Update: {
          categoria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string
          descricao?: string
          id?: string
          observacao?: string | null
          tipo?: string
          user_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "transacoes_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transacoes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string | null
          data_nascimento: string | null
          email: string
          endereco: string | null
          estado_civil: string | null
          foto_url: string | null
          id: string
          nome: string
          status_aprovacao: string | null
          telefone: string | null
          tipo: string | null
        }
        Insert: {
          created_at?: string | null
          data_nascimento?: string | null
          email: string
          endereco?: string | null
          estado_civil?: string | null
          foto_url?: string | null
          id?: string
          nome: string
          status_aprovacao?: string | null
          telefone?: string | null
          tipo?: string | null
        }
        Update: {
          created_at?: string | null
          data_nascimento?: string | null
          email?: string
          endereco?: string | null
          estado_civil?: string | null
          foto_url?: string | null
          id?: string
          nome?: string
          status_aprovacao?: string | null
          telefone?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      versiculos: {
        Row: {
          data: string | null
          id: string
          referencia: string
          texto: string
        }
        Insert: {
          data?: string | null
          id?: string
          referencia: string
          texto: string
        }
        Update: {
          data?: string | null
          id?: string
          referencia?: string
          texto?: string
        }
        Relationships: []
      }
      visitantes: {
        Row: {
          created_at: string | null
          data_visita: string
          id: string
          indicado_por_id: string | null
          nome: string
          observacoes: string | null
          registrado_por_id: string | null
          telefone: string | null
        }
        Insert: {
          created_at?: string | null
          data_visita?: string
          id?: string
          indicado_por_id?: string | null
          nome: string
          observacoes?: string | null
          registrado_por_id?: string | null
          telefone?: string | null
        }
        Update: {
          created_at?: string | null
          data_visita?: string
          id?: string
          indicado_por_id?: string | null
          nome?: string
          observacoes?: string | null
          registrado_por_id?: string | null
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitantes_indicado_por_id_fkey"
            columns: ["indicado_por_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_registrado_por_id_fkey"
            columns: ["registrado_por_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_status: { Args: { _uid: string }; Returns: string }
      current_user_tipo: { Args: { _uid: string }; Returns: string }
      is_admin: { Args: { _uid: string }; Returns: boolean }
      is_approved_user: { Args: { _uid: string }; Returns: boolean }
      is_lider_do_grupo: {
        Args: { _grupo_id: string; _uid: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
