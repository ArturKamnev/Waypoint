export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_config_versions: {
        Row: {
          id: string
          version: number
          status: string
          config: Json
          change_reason: string
          created_by: string | null
          created_at: string
          published_at: string | null
          archived_at: string | null
        }
        Insert: {
          id?: string
          version: number
          status: string
          config: Json
          change_reason: string
          created_by?: string | null
          created_at?: string
          published_at?: string | null
          archived_at?: string | null
        }
        Update: {
          status?: string
          config?: Json
          change_reason?: string
          published_at?: string | null
          archived_at?: string | null
        }
        Relationships: []
      }
      admin_audit_logs: {
        Row: {
          id: string
          actor_user_id: string
          actor_role: string
          action: string
          entity_type: string
          entity_id: string | null
          reason: string | null
          before_data: Json | null
          after_data: Json | null
          request_id: string
          ip_hash: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          actor_user_id: string
          actor_role: string
          action: string
          entity_type: string
          entity_id?: string | null
          reason?: string | null
          before_data?: Json | null
          after_data?: Json | null
          request_id: string
          ip_hash?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: never
        Relationships: []
      }
      admin_user_settings: {
        Row: {
          user_id: string
          account_status: string
          alpha_access: boolean
          plan: string
          daily_ai_limit: number | null
          ai_usage_reset_at: string | null
          archived_at: string | null
          deleted_at: string | null
          updated_at: string
        }
        Insert: {
          user_id: string
          account_status?: string
          alpha_access?: boolean
          plan?: string
          daily_ai_limit?: number | null
          ai_usage_reset_at?: string | null
          archived_at?: string | null
          deleted_at?: string | null
          updated_at?: string
        }
        Update: {
          account_status?: string
          alpha_access?: boolean
          plan?: string
          daily_ai_limit?: number | null
          ai_usage_reset_at?: string | null
          archived_at?: string | null
          deleted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_runtime_config: {
        Row: {
          id: string
          version: number
          status: string
          config: Json
          change_reason: string
          created_by: string
          created_at: string
          activated_at: string | null
          archived_at: string | null
        }
        Insert: {
          id?: string
          version: number
          status?: string
          config: Json
          change_reason: string
          created_by: string
          created_at?: string
          activated_at?: string | null
          archived_at?: string | null
        }
        Update: {
          status?: string
          config?: Json
          change_reason?: string
          activated_at?: string | null
          archived_at?: string | null
        }
        Relationships: []
      }
      ai_requests: {
        Row: {
          actual_model: string | null
          created_at: string
          error_code: string | null
          estimated_cost_usd: number
          finish_reason: string | null
          http_status: number | null
          schema_version: string | null
          prompt_version: string | null
          completed_at: string
          id: string
          input_tokens: number
          latency_ms: number
          model: string
          output_tokens: number
          pricing_version: string
          project_id: string | null
          provider: string
          repair_attempted: boolean
          request_id: string
          requested_model: string
          status: string
          task_type: string
          user_id: string
        }
        Insert: {
          actual_model?: string | null
          created_at?: string
          error_code?: string | null
          estimated_cost_usd?: number
          finish_reason?: string | null
          http_status?: number | null
          schema_version?: string | null
          prompt_version?: string | null
          completed_at?: string
          id?: string
          input_tokens?: number
          latency_ms?: number
          model: string
          output_tokens?: number
          pricing_version: string
          project_id?: string | null
          provider: string
          repair_attempted?: boolean
          request_id: string
          requested_model: string
          status: string
          task_type: string
          user_id: string
        }
        Update: {
          actual_model?: string | null
          created_at?: string
          error_code?: string | null
          estimated_cost_usd?: number
          finish_reason?: string | null
          http_status?: number | null
          schema_version?: string | null
          prompt_version?: string | null
          completed_at?: string
          id?: string
          input_tokens?: number
          latency_ms?: number
          model?: string
          output_tokens?: number
          pricing_version?: string
          project_id?: string | null
          provider?: string
          repair_attempted?: boolean
          request_id?: string
          requested_model?: string
          status?: string
          task_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: string
          granted_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role?: string
          granted_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: { role?: string; granted_by?: string | null; updated_at?: string }
        Relationships: []
      }
      evaluation_runs: {
        Row: {
          ai_request_id: string | null
          content_locale: string | null
          confidence: number
          created_at: string
          criteria_results: Json
          evaluator_type: string
          feedback: Json
          id: string
          model: string
          provider: string
          requires_secondary_review: boolean
          score: number
          status: string
          submission_id: string
          tool_results: Json | null
          user_id: string
        }
        Insert: {
          ai_request_id?: string | null
          content_locale?: string | null
          confidence: number
          created_at?: string
          criteria_results?: Json
          evaluator_type: string
          feedback?: Json
          id?: string
          model?: string
          provider?: string
          requires_secondary_review?: boolean
          score: number
          status: string
          submission_id: string
          tool_results?: Json | null
          user_id: string
        }
        Update: {
          ai_request_id?: string | null
          content_locale?: string | null
          confidence?: number
          created_at?: string
          criteria_results?: Json
          evaluator_type?: string
          feedback?: Json
          id?: string
          model?: string
          provider?: string
          requires_secondary_review?: boolean
          score?: number
          status?: string
          submission_id?: string
          tool_results?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_runs_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "practice_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          created_at: string
          final_feedback: Json
          final_score: number
          final_status: string
          id: string
          primary_run_id: string
          review_reason: string | null
          secondary_run_id: string | null
          submission_id: string
          unlock_applied: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          final_feedback?: Json
          final_score: number
          final_status: string
          id?: string
          primary_run_id: string
          review_reason?: string | null
          secondary_run_id?: string | null
          submission_id: string
          unlock_applied?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          final_feedback?: Json
          final_score?: number
          final_status?: string
          id?: string
          primary_run_id?: string
          review_reason?: string | null
          secondary_run_id?: string | null
          submission_id?: string
          unlock_applied?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_primary_run_id_fkey"
            columns: ["primary_run_id"]
            isOneToOne: false
            referencedRelation: "evaluation_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_secondary_run_id_fkey"
            columns: ["secondary_run_id"]
            isOneToOne: false
            referencedRelation: "evaluation_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "practice_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_projects: {
        Row: {
          archived_at: string | null
          created_at: string
          current_level: string | null
          deleted_at: string | null
          direction: string | null
          id: string
          progress_percent: number
          raw_goal: string
          status: string
          title: string
          updated_at: string
          user_id: string
          weekly_hours: number | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          current_level?: string | null
          deleted_at?: string | null
          direction?: string | null
          id?: string
          progress_percent?: number
          raw_goal: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          weekly_hours?: number | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          current_level?: string | null
          deleted_at?: string | null
          direction?: string | null
          id?: string
          progress_percent?: number
          raw_goal?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          weekly_hours?: number | null
        }
        Relationships: []
      }
      lessons: {
        Row: {
          ai_request_id: string
          content_locale: string | null
          content: Json
          created_at: string
          failure_code: string | null
          generation_completed_at: string | null
          generation_started_at: string | null
          attempt_count: number
          generation_version: number
          id: string
          model: string | null
          node_id: string
          project_id: string
          prompt_version: string
          provider: string | null
          roadmap_id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_request_id: string
          content_locale?: string | null
          content?: Json
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_started_at?: string | null
          attempt_count?: number
          generation_version?: number
          id?: string
          model?: string | null
          node_id: string
          project_id: string
          prompt_version: string
          provider?: string | null
          roadmap_id: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_request_id?: string
          content_locale?: string | null
          content?: Json
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_started_at?: string | null
          attempt_count?: number
          generation_version?: number
          id?: string
          model?: string | null
          node_id?: string
          project_id?: string
          prompt_version?: string
          provider?: string | null
          roadmap_id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "roadmap_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_submissions: {
        Row: {
          attachments: Json | null
          attempt_number: number
          code_content: string | null
          created_at: string
          external_link: string | null
          id: string
          idempotency_key: string
          node_id: string
          practice_task_id: string
          project_id: string
          self_explanation: string | null
          status: string
          structured_answers: Json | null
          submission_type: string
          text_content: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          attachments?: Json | null
          attempt_number: number
          code_content?: string | null
          created_at?: string
          external_link?: string | null
          id?: string
          idempotency_key: string
          node_id: string
          practice_task_id: string
          project_id: string
          self_explanation?: string | null
          status?: string
          structured_answers?: Json | null
          submission_type: string
          text_content?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: Json | null
          attempt_number?: number
          code_content?: string | null
          created_at?: string
          external_link?: string | null
          id?: string
          idempotency_key?: string
          node_id?: string
          practice_task_id?: string
          project_id?: string
          self_explanation?: string | null
          status?: string
          structured_answers?: Json | null
          submission_type?: string
          text_content?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_submissions_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "roadmap_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_submissions_practice_task_id_fkey"
            columns: ["practice_task_id"]
            isOneToOne: false
            referencedRelation: "practice_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_submissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_task_evaluation_configs: {
        Row: {
          created_at: string
          objective_config: Json
          practice_task_id: string
        }
        Insert: {
          created_at?: string
          objective_config?: Json
          practice_task_id: string
        }
        Update: {
          created_at?: string
          objective_config?: Json
          practice_task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_task_evaluation_configs_practice_task_id_fkey"
            columns: ["practice_task_id"]
            isOneToOne: true
            referencedRelation: "practice_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_tasks: {
        Row: {
          ai_request_id: string
          archived_at: string | null
          content: Json
          created_at: string
          failure_code: string | null
          generation_completed_at: string | null
          generation_started_at: string | null
          generation_metadata: Json
          attempt_count: number
          evaluation_strategy: string
          generation_version: number
          id: string
          instructions: string
          lesson_id: string
          node_id: string
          passing_score: number
          project_id: string
          prompt_version: string
          roadmap_id: string
          rubric: Json
          status: string
          submission_types: Json
          task_type: string
          title: string
          tool_requirements: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_request_id: string
          archived_at?: string | null
          content?: Json
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_started_at?: string | null
          generation_metadata?: Json
          attempt_count?: number
          evaluation_strategy?: string
          generation_version?: number
          id?: string
          instructions?: string
          lesson_id: string
          node_id: string
          passing_score?: number
          project_id: string
          prompt_version: string
          roadmap_id: string
          rubric?: Json
          status?: string
          submission_types?: Json
          task_type?: string
          title: string
          tool_requirements?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_request_id?: string
          archived_at?: string | null
          content?: Json
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_started_at?: string | null
          generation_metadata?: Json
          attempt_count?: number
          evaluation_strategy?: string
          generation_version?: number
          id?: string
          instructions?: string
          lesson_id?: string
          node_id?: string
          passing_score?: number
          project_id?: string
          prompt_version?: string
          roadmap_id?: string
          rubric?: Json
          status?: string
          submission_types?: Json
          task_type?: string
          title?: string
          tool_requirements?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_tasks_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "roadmap_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_tasks_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          language: string
          onboarding_status: string
          timezone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          language?: string
          onboarding_status?: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          language?: string
          onboarding_status?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_interviews: {
        Row: {
          answers: Json
          content_locale: string | null
          actual_model: string | null
          attempt_count: number
          completed_at: string | null
          created_at: string
          failure_code: string | null
          generation_completed_at: string | null
          generation_request_id: string | null
          generation_started_at: string | null
          id: string
          learning_profile: Json
          project_id: string
          prompt_version: string
          questions: Json
          status: string
          updated_at: string
          user_id: string
          validator_result: Json
        }
        Insert: {
          answers?: Json
          content_locale?: string | null
          actual_model?: string | null
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_request_id?: string | null
          generation_started_at?: string | null
          id?: string
          learning_profile?: Json
          project_id: string
          prompt_version: string
          questions?: Json
          status?: string
          updated_at?: string
          user_id: string
          validator_result?: Json
        }
        Update: {
          answers?: Json
          content_locale?: string | null
          actual_model?: string | null
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          failure_code?: string | null
          generation_completed_at?: string | null
          generation_request_id?: string | null
          generation_started_at?: string | null
          id?: string
          learning_profile?: Json
          project_id?: string
          prompt_version?: string
          questions?: Json
          status?: string
          updated_at?: string
          user_id?: string
          validator_result?: Json
        }
        Relationships: [
          {
            foreignKeyName: "project_interviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmap_edges: {
        Row: {
          created_at: string
          id: string
          roadmap_id: string
          source_node_id: string
          target_node_id: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          roadmap_id: string
          source_node_id: string
          target_node_id: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          roadmap_id?: string
          source_node_id?: string
          target_node_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "roadmap_edges_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmap_edges_source_node_id_fkey"
            columns: ["source_node_id"]
            isOneToOne: false
            referencedRelation: "roadmap_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmap_edges_target_node_id_fkey"
            columns: ["target_node_id"]
            isOneToOne: false
            referencedRelation: "roadmap_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmap_nodes: {
        Row: {
          created_at: string
          description: string
          difficulty: string
          estimated_minutes: number
          id: string
          learning_outcome: string
          order_index: number
          position_x: number
          position_y: number
          roadmap_id: string
          status: string
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          difficulty: string
          estimated_minutes: number
          id?: string
          learning_outcome: string
          order_index: number
          position_x?: number
          position_y?: number
          roadmap_id: string
          status?: string
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty?: string
          estimated_minutes?: number
          id?: string
          learning_outcome?: string
          order_index?: number
          position_x?: number
          position_y?: number
          roadmap_id?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roadmap_nodes_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmaps: {
        Row: {
          accepted_at: string | null
          actual_model: string | null
          attempt_count: number
          created_at: string
          description: string
          estimated_weeks: number
          generation_metadata: Json
          generation_completed_at: string | null
          generation_request_id: string | null
          generation_started_at: string | null
          failure_code: string | null
          id: string
          project_id: string
          status: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          accepted_at?: string | null
          actual_model?: string | null
          attempt_count?: number
          created_at?: string
          description: string
          estimated_weeks: number
          generation_metadata?: Json
          generation_completed_at?: string | null
          generation_request_id?: string | null
          generation_started_at?: string | null
          failure_code?: string | null
          id?: string
          project_id: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          version: number
        }
        Update: {
          accepted_at?: string | null
          actual_model?: string | null
          attempt_count?: number
          created_at?: string
          description?: string
          estimated_weeks?: number
          generation_metadata?: Json
          generation_completed_at?: string | null
          generation_request_id?: string | null
          generation_started_at?: string | null
          failure_code?: string | null
          id?: string
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "roadmaps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "learning_projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dashboard_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      accept_roadmap: {
        Args: { p_roadmap_id: string }
        Returns: string
      }
      apply_evaluation_unlock: {
        Args: { target_evaluation_id: string }
        Returns: boolean
      }
      claim_practice_submission_evaluation: {
        Args: { target_submission_id: string }
        Returns: boolean
      }
      replace_roadmap_graph: {
        Args: { p_edges: Json; p_nodes: Json; p_roadmap_id: string }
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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
  DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

export type Profile = Database["public"]["Tables"]["profiles"]["Row"]
export type LearningProject = Database["public"]["Tables"]["learning_projects"]["Row"]
export type ProjectInterview = Database["public"]["Tables"]["project_interviews"]["Row"]
export type Roadmap = Database["public"]["Tables"]["roadmaps"]["Row"]
export type RoadmapNode = Database["public"]["Tables"]["roadmap_nodes"]["Row"]
export type RoadmapEdge = Database["public"]["Tables"]["roadmap_edges"]["Row"]
export type Lesson = Database["public"]["Tables"]["lessons"]["Row"]
export type PracticeTask = Database["public"]["Tables"]["practice_tasks"]["Row"]
export type PracticeSubmission = Database["public"]["Tables"]["practice_submissions"]["Row"]
export type EvaluationRun = Database["public"]["Tables"]["evaluation_runs"]["Row"]
export type Evaluation = Database["public"]["Tables"]["evaluations"]["Row"]
