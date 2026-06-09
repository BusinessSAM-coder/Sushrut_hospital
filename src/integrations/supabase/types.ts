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
      bill_concessions: {
        Row: {
          amount: number
          applied_at: string
          authority: string
          bill_no: string
          id: string
          remark: string | null
        }
        Insert: {
          amount: number
          applied_at?: string
          authority: string
          bill_no: string
          id?: string
          remark?: string | null
        }
        Update: {
          amount?: number
          applied_at?: string
          authority?: string
          bill_no?: string
          id?: string
          remark?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_concessions_bill_no_fkey"
            columns: ["bill_no"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["bill_no"]
          },
        ]
      }
      bill_payments: {
        Row: {
          amount: number
          bill_no: string
          id: string
          mode: string
          paid_at: string
          reference: string | null
        }
        Insert: {
          amount: number
          bill_no: string
          id?: string
          mode: string
          paid_at?: string
          reference?: string | null
        }
        Update: {
          amount?: number
          bill_no?: string
          id?: string
          mode?: string
          paid_at?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_bill_no_fkey"
            columns: ["bill_no"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["bill_no"]
          },
        ]
      }
      bill_refunds: {
        Row: {
          amount: number
          authority: string | null
          bill_no: string
          id: string
          refunded_at: string
          remark: string | null
          service_id: string | null
        }
        Insert: {
          amount: number
          authority?: string | null
          bill_no: string
          id?: string
          refunded_at?: string
          remark?: string | null
          service_id?: string | null
        }
        Update: {
          amount?: number
          authority?: string | null
          bill_no?: string
          id?: string
          refunded_at?: string
          remark?: string | null
          service_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_refunds_bill_no_fkey"
            columns: ["bill_no"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["bill_no"]
          },
          {
            foreignKeyName: "bill_refunds_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "bill_services"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_services: {
        Row: {
          bill_no: string
          created_at: string
          id: string
          name: string
          price: number
          qty: number
          refunded: number
        }
        Insert: {
          bill_no: string
          created_at?: string
          id?: string
          name: string
          price: number
          qty?: number
          refunded?: number
        }
        Update: {
          bill_no?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
          qty?: number
          refunded?: number
        }
        Relationships: [
          {
            foreignKeyName: "bill_services_bill_no_fkey"
            columns: ["bill_no"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["bill_no"]
          },
        ]
      }
      bills: {
        Row: {
          amount: number
          balance: number
          bill_date: string
          bill_no: string
          concession: number
          created_at: string
          doctor: string
          net_amount: number
          opd_no: string
          paid: number
          patient_name: string
          status: string
          uhid: string
        }
        Insert: {
          amount?: number
          balance?: number
          bill_date: string
          bill_no: string
          concession?: number
          created_at?: string
          doctor: string
          net_amount?: number
          opd_no: string
          paid?: number
          patient_name: string
          status?: string
          uhid: string
        }
        Update: {
          amount?: number
          balance?: number
          bill_date?: string
          bill_no?: string
          concession?: number
          created_at?: string
          doctor?: string
          net_amount?: number
          opd_no?: string
          paid?: number
          patient_name?: string
          status?: string
          uhid?: string
        }
        Relationships: [
          {
            foreignKeyName: "bills_uhid_fkey"
            columns: ["uhid"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["uhid"]
          },
        ]
      }
      patients: {
        Row: {
          age: number
          created_at: string
          doctor: string
          gender: string
          mobile: string
          name: string
          uhid: string
        }
        Insert: {
          age: number
          created_at?: string
          doctor: string
          gender: string
          mobile: string
          name: string
          uhid: string
        }
        Update: {
          age?: number
          created_at?: string
          doctor?: string
          gender?: string
          mobile?: string
          name?: string
          uhid?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
