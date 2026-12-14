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
      customers: {
        Row: {
          created_at: string
          full_name: string
          id: string
          mobile: string
          notes: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          mobile?: string
          notes?: string
          whatsapp?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          mobile?: string
          notes?: string
          whatsapp?: string
        }
        Relationships: []
      }
      garage_settings: {
        Row: {
          address: string
          default_interval_km: number
          default_interval_months: number
          filter_brands: string[]
          id: boolean
          logo_url: string | null
          maps_url: string
          name: string
          oil_brands: string[]
          phone: string
          reminder_days_before: number
          reminder_template: string
          updated_at: string
          welcome_template: string | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          default_interval_km?: number
          default_interval_months?: number
          filter_brands?: string[]
          id?: boolean
          logo_url?: string | null
          maps_url?: string
          name?: string
          oil_brands?: string[]
          phone?: string
          reminder_days_before?: number
          reminder_template?: string
          updated_at?: string
          welcome_template?: string | null
          whatsapp?: string
        }
        Update: {
          address?: string
          default_interval_km?: number
          default_interval_months?: number
          filter_brands?: string[]
          id?: boolean
          logo_url?: string | null
          maps_url?: string
          name?: string
          oil_brands?: string[]
          phone?: string
          reminder_days_before?: number
          reminder_template?: string
          updated_at?: string
          welcome_template?: string | null
          whatsapp?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          created_at: string
          id: string
          kind: string
          low_threshold: number
          name: string
          notes: string
          quantity: number
          unit: string
          variant: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          low_threshold?: number
          name: string
          notes?: string
          quantity?: number
          unit?: string
          variant?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          low_threshold?: number
          name?: string
          notes?: string
          quantity?: number
          unit?: string
          variant?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      reminder_logs: {
        Row: {
          channel: string
          due_date: string | null
          id: string
          message: string
          sent_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          due_date?: string | null
          id?: string
          message?: string
          sent_at?: string
          vehicle_id: string
        }
        Update: {
          channel?: string
          due_date?: string | null
          id?: string
          message?: string
          sent_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_logs_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          air_filter: string
          air_filter_changed: boolean
          brake_fluid: string
          cabin_filter: string
          cabin_filter_changed: boolean
          checkup_sent_at: string | null
          checkup_status: string
          coolant: string
          created_at: string
          differential_oil: string
          fuel_filter: string
          fuel_filter_changed: boolean
          id: string
          mechanic: string
          mileage: number
          next_date: string | null
          next_km: number | null
          notes: string
          oil_brand: string
          oil_filter: string
          oil_filter_changed: boolean
          oil_quantity: number
          oil_viscosity: string
          service_date: string
          transmission_oil: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          air_filter?: string
          air_filter_changed?: boolean
          brake_fluid?: string
          cabin_filter?: string
          cabin_filter_changed?: boolean
          checkup_sent_at?: string | null
          checkup_status?: string
          coolant?: string
          created_at?: string
          differential_oil?: string
          fuel_filter?: string
          fuel_filter_changed?: boolean
          id?: string
          mechanic?: string
          mileage?: number
          next_date?: string | null
          next_km?: number | null
          notes?: string
          oil_brand?: string
          oil_filter?: string
          oil_filter_changed?: boolean
          oil_quantity?: number
          oil_viscosity?: string
          service_date?: string
          transmission_oil?: string
          vehicle_id: string
        }
        Update: {
          air_filter?: string
          air_filter_changed?: boolean
          brake_fluid?: string
          cabin_filter?: string
          cabin_filter_changed?: boolean
          checkup_sent_at?: string | null
          checkup_status?: string
          coolant?: string
          created_at?: string
          differential_oil?: string
          fuel_filter?: string
          fuel_filter_changed?: boolean
          id?: string
          mechanic?: string
          mileage?: number
          next_date?: string | null
          next_km?: number | null
          notes?: string
          oil_brand?: string
          oil_filter?: string
          oil_filter_changed?: boolean
          oil_quantity?: number
          oil_viscosity?: string
          service_date?: string
          transmission_oil?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          brand: string
          created_at: string
          customer_id: string
          fuel_type: string
          id: string
          image_url: string | null
          interval_km: number
          interval_months: number
          mileage: number
          model: string
          plate: string
          vin: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          brand: string
          created_at?: string
          customer_id: string
          fuel_type?: string
          id?: string
          image_url?: string | null
          interval_km?: number
          interval_months?: number
          mileage?: number
          model?: string
          plate: string
          vin?: string
          year?: number | null
        }
        Update: {
          brand?: string
          created_at?: string
          customer_id?: string
          fuel_type?: string
          id?: string
          image_url?: string | null
          interval_km?: number
          interval_months?: number
          mileage?: number
          model?: string
          plate?: string
          vin?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      public_vehicle_card: { Args: { _vehicle_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "employee"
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
      app_role: ["admin", "employee"],
    },
  },
} as const
