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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      articles: {
        Row: {
          author: string | null
          category: string
          content: NonNullable<Json>
          created_at: string
          excerpt: string | null
          excerpt_he: string | null
          id: string
          image: string | null
          legacy_id: string | null
          published_date: string
          read_time: number
          sort_order: number
          status: string
          title: string
          title_he: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          category?: string
          content?: NonNullable<Json>
          created_at?: string
          excerpt?: string | null
          excerpt_he?: string | null
          id?: string
          image?: string | null
          legacy_id?: string | null
          published_date?: string
          read_time?: number
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          category?: string
          content?: NonNullable<Json>
          created_at?: string
          excerpt?: string | null
          excerpt_he?: string | null
          id?: string
          image?: string | null
          legacy_id?: string | null
          published_date?: string
          read_time?: number
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          affiliate_link: string
          aliexpress_product_id: string | null
          attributes_analyzed_at: string | null
          category: string
          colors: string[]
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          materials: string[]
          original_price: number | null
          original_title: string | null
          pet_types: string[]
          price: number | null
          rating: number | null
          shapes: string[]
          subcategory: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_link: string
          aliexpress_product_id?: string | null
          attributes_analyzed_at?: string | null
          category: string
          colors?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          materials?: string[]
          original_price?: number | null
          original_title?: string | null
          pet_types?: string[]
          price?: number | null
          rating?: number | null
          shapes?: string[]
          subcategory: string
          title: string
          updated_at?: string
        }
        Update: {
          affiliate_link?: string
          aliexpress_product_id?: string | null
          attributes_analyzed_at?: string | null
          category?: string
          colors?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          materials?: string[]
          original_price?: number | null
          original_title?: string | null
          pet_types?: string[]
          price?: number | null
          rating?: number | null
          shapes?: string[]
          subcategory?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      products_legacy: {
        Row: {
          affiliate_url: string | null
          brand: string | null
          category: string
          clicks: number | null
          colors: Json | null
          created_at: string
          description: string | null
          description_he: string | null
          featured: boolean | null
          id: string
          image: string | null
          in_stock: boolean | null
          is_new: boolean | null
          name: string
          name_he: string
          original_price: number | null
          price: number
          rating: number | null
          review_count: number | null
          source: string | null
          specs: Json | null
          subcategory: string | null
          tags: Json | null
          trending: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_url?: string | null
          brand?: string | null
          category?: string
          clicks?: number | null
          colors?: Json | null
          created_at?: string
          description?: string | null
          description_he?: string | null
          featured?: boolean | null
          id?: string
          image?: string | null
          in_stock?: boolean | null
          is_new?: boolean | null
          name: string
          name_he?: string
          original_price?: number | null
          price?: number
          rating?: number | null
          review_count?: number | null
          source?: string | null
          specs?: Json | null
          subcategory?: string | null
          tags?: Json | null
          trending?: boolean | null
          updated_at?: string
        }
        Update: {
          affiliate_url?: string | null
          brand?: string | null
          category?: string
          clicks?: number | null
          colors?: Json | null
          created_at?: string
          description?: string | null
          description_he?: string | null
          featured?: boolean | null
          id?: string
          image?: string | null
          in_stock?: boolean | null
          is_new?: boolean | null
          name?: string
          name_he?: string
          original_price?: number | null
          price?: number
          rating?: number | null
          review_count?: number | null
          source?: string | null
          specs?: Json | null
          subcategory?: string | null
          tags?: Json | null
          trending?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          created_at: string
          field_key: string
          id: string
          options: NonNullable<Json>
          question: string
          question_he: string
          quiz_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_key?: string
          id?: string
          options?: NonNullable<Json>
          question?: string
          question_he?: string
          quiz_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_key?: string
          id?: string
          options?: NonNullable<Json>
          question?: string
          question_he?: string
          quiz_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          created_at: string
          description: string | null
          description_he: string | null
          id: string
          slug: string | null
          sort_order: number
          status: string
          title: string
          title_he: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          id?: string
          slug?: string | null
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          id?: string
          slug?: string | null
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          category: string | null
          created_at: string
          cta_url: string | null
          description: string | null
          description_he: string | null
          features: NonNullable<Json>
          features_he: NonNullable<Json>
          icon: string
          id: string
          image: string | null
          internal_path: string | null
          legacy_id: string | null
          rating: number | null
          sort_order: number
          status: string
          title: string
          title_he: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          cta_url?: string | null
          description?: string | null
          description_he?: string | null
          features?: NonNullable<Json>
          features_he?: NonNullable<Json>
          icon?: string
          id?: string
          image?: string | null
          internal_path?: string | null
          legacy_id?: string | null
          rating?: number | null
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          cta_url?: string | null
          description?: string | null
          description_he?: string | null
          features?: NonNullable<Json>
          features_he?: NonNullable<Json>
          icon?: string
          id?: string
          image?: string | null
          internal_path?: string | null
          legacy_id?: string | null
          rating?: number | null
          sort_order?: number
          status?: string
          title?: string
          title_he?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          category: string
          created_at: string
          description: string | null
          description_he: string | null
          duration: string | null
          embed_url: string
          id: string
          legacy_id: string | null
          lessons: number
          level: string
          sort_order: number
          status: string
          thumbnail: string | null
          title: string
          title_he: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          description_he?: string | null
          duration?: string | null
          embed_url?: string
          id?: string
          legacy_id?: string | null
          lessons?: number
          level?: string
          sort_order?: number
          status?: string
          thumbnail?: string | null
          title?: string
          title_he?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          description_he?: string | null
          duration?: string | null
          embed_url?: string
          id?: string
          legacy_id?: string | null
          lessons?: number
          level?: string
          sort_order?: number
          status?: string
          thumbnail?: string | null
          title?: string
          title_he?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "editor" | "user"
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
    Enums: {
      app_role: ["admin", "editor", "user"],
    },
  },
} as const
