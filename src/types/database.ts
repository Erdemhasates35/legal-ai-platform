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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      approval_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          new_value: string | null
          old_value: string | null
          performed_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      case_events: {
        Row: {
          created_at: string
          description: string
          fact_status: string
          id: string
          proceeding_id: string
          source_id: string | null
          source_kind: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          fact_status?: string
          id?: string
          proceeding_id: string
          source_id?: string | null
          source_kind?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          fact_status?: string
          id?: string
          proceeding_id?: string
          source_id?: string | null
          source_kind?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_events_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_events_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "user_files"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          court_type: string
          created_at: string
          created_by: string | null
          decision_date: string | null
          decision_number: string
          full_text: string | null
          id: string
          metadata: NonNullable<Json>
          source_file_path: string | null
          source_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          court_type?: string
          created_at?: string
          created_by?: string | null
          decision_date?: string | null
          decision_number: string
          full_text?: string | null
          id?: string
          metadata?: NonNullable<Json>
          source_file_path?: string | null
          source_id?: string | null
          updated_at?: string
        }
        Update: {
          court_type?: string
          created_at?: string
          created_by?: string | null
          decision_date?: string | null
          decision_number?: string
          full_text?: string | null
          id?: string
          metadata?: NonNullable<Json>
          source_file_path?: string | null
          source_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cases_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "user_files"
            referencedColumns: ["id"]
          },
        ]
      }
      claims: {
        Row: {
          claim_text: string
          created_at: string
          fact_status: string
          id: string
          proceeding_id: string
          side: string
        }
        ComputedFields: never
        Insert: {
          claim_text: string
          created_at?: string
          fact_status?: string
          id?: string
          proceeding_id: string
          side?: string
        }
        Update: {
          claim_text?: string
          created_at?: string
          fact_status?: string
          id?: string
          proceeding_id?: string
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "claims_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      defences: {
        Row: {
          created_at: string
          defence_text: string
          fact_status: string
          id: string
          proceeding_id: string
          side: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          defence_text: string
          fact_status?: string
          id?: string
          proceeding_id: string
          side?: string
        }
        Update: {
          created_at?: string
          defence_text?: string
          fact_status?: string
          id?: string
          proceeding_id?: string
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "defences_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      deontic_rules: {
        Row: {
          created_at: string
          created_by: string | null
          formal_expression: string
          id: string
          is_active: boolean
          metadata: NonNullable<Json>
          natural_language_en: string
          natural_language_tr: string
          source_article: string | null
          statute_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          formal_expression: string
          id: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          natural_language_en: string
          natural_language_tr: string
          source_article?: string | null
          statute_code: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          formal_expression?: string
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          natural_language_en?: string
          natural_language_tr?: string
          source_article?: string | null
          statute_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      evidence_items: {
        Row: {
          created_at: string
          evidence_type: string
          fact_status: string
          id: string
          metadata: NonNullable<Json>
          proceeding_id: string
          source_id: string | null
          source_kind: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence_type?: string
          fact_status?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id: string
          source_id?: string | null
          source_kind?: string
          title: string
        }
        Update: {
          created_at?: string
          evidence_type?: string
          fact_status?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id?: string
          source_id?: string | null
          source_kind?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_items_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_items_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "user_files"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_questions: {
        Row: {
          created_at: string
          id: string
          proceeding_id: string
          question: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proceeding_id: string
          question: string
        }
        Update: {
          created_at?: string
          id?: string
          proceeding_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_questions_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_rules: {
        Row: {
          created_at: string
          id: string
          metadata: NonNullable<Json>
          proceeding_id: string
          rule_key: string | null
          rule_text: string
          source_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id: string
          rule_key?: string | null
          rule_text: string
          source_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id?: string
          rule_key?: string | null
          rule_text?: string
          source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "legal_rules_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      precedent_refs: {
        Row: {
          case_id: string | null
          citation_type: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          proceeding_id: string
          reference_text: string
          source_id: string | null
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          citation_type?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id: string
          reference_text?: string
          source_id?: string | null
        }
        Update: {
          case_id?: string | null
          citation_type?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          proceeding_id?: string
          reference_text?: string
          source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "precedent_refs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precedent_refs_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      precedents: {
        Row: {
          citation_type: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          source_id: string
          target_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          citation_type?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          source_id: string
          target_id: string
          weight?: number
        }
        Update: {
          citation_type?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          source_id?: string
          target_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "precedents_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precedents_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      proceeding_participants: {
        Row: {
          created_at: string
          display_name: string
          id: string
          proceeding_id: string
          represented_party: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          proceeding_id: string
          represented_party?: string
          role?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          proceeding_id?: string
          represented_party?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "proceeding_participants_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      proceedings: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          legal_question: string
          proceeding_type: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          legal_question?: string
          proceeding_type?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          legal_question?: string
          proceeding_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          is_approved: boolean
          monthly_fee: number | null
          role: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          is_approved?: boolean
          monthly_fee?: number | null
          role?: string
          tier?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          is_approved?: boolean
          monthly_fee?: number | null
          role?: string
          tier?: string
        }
        Relationships: []
      }
      profiles_legacy_backup: {
        Row: {
          approved_at: string | null
          created_at: string
          email: string | null
          id: number
          is_approved: boolean
          role: string | null
          tier: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          email?: string | null
          id?: number
          is_approved?: boolean
          role?: string | null
          tier?: string | null
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          email?: string | null
          id?: number
          is_approved?: boolean
          role?: string | null
          tier?: string | null
        }
        Relationships: []
      }
      requests: {
        Row: {
          created_at: string
          id: string
          proceeding_id: string
          request_text: string
          requested_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proceeding_id: string
          request_text: string
          requested_by?: string
        }
        Update: {
          created_at?: string
          id?: string
          proceeding_id?: string
          request_text?: string
          requested_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_agents: {
        Row: {
          created_at: string
          display_name: string
          id: string
          mandate: string
          methodology: string
          order_index: number
          role_key: string
          session_id: string
          source_scope: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          mandate?: string
          methodology?: string
          order_index?: number
          role_key: string
          session_id: string
          source_scope?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          mandate?: string
          methodology?: string
          order_index?: number
          role_key?: string
          session_id?: string
          source_scope?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulation_agents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "simulation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_decisions: {
        Row: {
          created_at: string
          created_by: string | null
          decision_type: string
          id: string
          is_final: boolean
          outcome: string
          proceeding_id: string
          reasoning: string
          session_id: string
          unresolved_questions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decision_type: string
          id?: string
          is_final?: boolean
          outcome: string
          proceeding_id: string
          reasoning?: string
          session_id: string
          unresolved_questions?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decision_type?: string
          id?: string
          is_final?: boolean
          outcome?: string
          proceeding_id?: string
          reasoning?: string
          session_id?: string
          unresolved_questions?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "simulation_decisions_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulation_decisions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "simulation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          mode: string
          proceeding_id: string
          scenario_snapshot: NonNullable<Json>
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mode?: string
          proceeding_id: string
          scenario_snapshot?: NonNullable<Json>
          started_at?: string | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mode?: string
          proceeding_id?: string
          scenario_snapshot?: NonNullable<Json>
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulation_sessions_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_turns: {
        Row: {
          agent_id: string
          cited_sources: NonNullable<Json>
          contradiction_flags: NonNullable<Json>
          created_at: string
          fact_assessment: NonNullable<Json>
          id: string
          position: string
          session_id: string
          stage: string
          turn_index: number
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          cited_sources?: NonNullable<Json>
          contradiction_flags?: NonNullable<Json>
          created_at?: string
          fact_assessment?: NonNullable<Json>
          id?: string
          position: string
          session_id: string
          stage: string
          turn_index: number
        }
        Update: {
          agent_id?: string
          cited_sources?: NonNullable<Json>
          contradiction_flags?: NonNullable<Json>
          created_at?: string
          fact_assessment?: NonNullable<Json>
          id?: string
          position?: string
          session_id?: string
          stage?: string
          turn_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "simulation_turns_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "simulation_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulation_turns_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "simulation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      statements: {
        Row: {
          created_at: string
          fact_status: string
          id: string
          proceeding_id: string
          source_id: string | null
          source_kind: string
          speaker_name: string
          statement_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fact_status?: string
          id?: string
          proceeding_id: string
          source_id?: string | null
          source_kind?: string
          speaker_name?: string
          statement_text: string
        }
        Update: {
          created_at?: string
          fact_status?: string
          id?: string
          proceeding_id?: string
          source_id?: string | null
          source_kind?: string
          speaker_name?: string
          statement_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "statements_proceeding_id_fkey"
            columns: ["proceeding_id"]
            isOneToOne: false
            referencedRelation: "proceedings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "user_files"
            referencedColumns: ["id"]
          },
        ]
      }
      user_files: {
        Row: {
          category: string
          created_at: string
          id: string
          is_private: boolean
          mime_type: string | null
          original_name: string
          size_bytes: number | null
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_private?: boolean
          mime_type?: string | null
          original_name: string
          size_bytes?: number | null
          storage_path: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_private?: boolean
          mime_type?: string | null
          original_name?: string
          size_bytes?: number | null
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          approved_at: string
          created_at: string
          email: string
          full_name: string
          id: string
          is_approved: boolean
          role: string
          tier: string
        }[]
      }
      admin_system_inventory: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_update_profile: {
        Args: { p_action: string; p_tier?: string; p_user_id: string }
        Returns: Json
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
