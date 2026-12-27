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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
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
  public: {
    Tables: {
      billing_accounts: {
        Row: {
          id: string
          organization_id: string
          business_id: string
          branch_id: string
          appointment_id: string | null
          event_inquiry_id: string | null
          hotel_stay_id: string | null
          sale_id: string | null
          quoted_minor: number | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          organization_id: string
          business_id: string
          branch_id: string
          appointment_id?: string | null
          event_inquiry_id?: string | null
          hotel_stay_id?: string | null
          sale_id?: string | null
          quoted_minor?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          business_id?: string
          branch_id?: string
          appointment_id?: string | null
          event_inquiry_id?: string | null
          hotel_stay_id?: string | null
          sale_id?: string | null
          quoted_minor?: number | null
          created_at?: string
        }
        Relationships: []
      }
      billing_entries: {
        Row: {
          id: string
          account_id: string
          organization_id: string
          business_id: string
          branch_id: string
          entry_type: string
          kind: string
          amount_minor: number
          method: string
          reference: string | null
          created_by: string | null
          created_at: string
          idempotency_key: string
          request_data: Json
        }
        ComputedFields: never
        Insert: {
          id?: string
          account_id: string
          organization_id: string
          business_id: string
          branch_id: string
          entry_type: string
          kind: string
          amount_minor: number
          method: string
          reference?: string | null
          created_by?: string | null
          created_at?: string
          idempotency_key: string
          request_data: Json
        }
        Update: {
          id?: string
          account_id?: string
          organization_id?: string
          business_id?: string
          branch_id?: string
          entry_type?: string
          kind?: string
          amount_minor?: number
          method?: string
          reference?: string | null
          created_by?: string | null
          created_at?: string
          idempotency_key?: string
          request_data?: Json
        }
        Relationships: []
      }
      hotel_booking_requests: {
        Row: {
          id: string
          organization_id: string
          business_id: string
          branch_id: string
          room_type_id: string
          room_type_name: string
          check_in: string
          check_out: string
          guests: number
          extra_beds: number
          guest_name: string
          email: string
          phone: string | null
          customer_note: string | null
          status: string
          hotel_stay_id: string | null
          idempotency_key: string
          created_at: string
          handled_at: string | null
          handled_by: string | null
          cancellation_reason: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          organization_id: string
          business_id: string
          branch_id: string
          room_type_id: string
          room_type_name: string
          check_in: string
          check_out: string
          guests: number
          extra_beds?: number
          guest_name: string
          email: string
          phone?: string | null
          customer_note?: string | null
          status?: string
          hotel_stay_id?: string | null
          idempotency_key: string
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          cancellation_reason?: string | null
        }
        Update: {
          id?: string
          organization_id?: string
          business_id?: string
          branch_id?: string
          room_type_id?: string
          room_type_name?: string
          check_in?: string
          check_out?: string
          guests?: number
          extra_beds?: number
          guest_name?: string
          email?: string
          phone?: string | null
          customer_note?: string | null
          status?: string
          hotel_stay_id?: string | null
          idempotency_key?: string
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          cancellation_reason?: string | null
        }
        Relationships: []
      }
      booking_cancellations: {
        Row: {
          id: string
          organization_id: string
          business_id: string
          branch_id: string
          booking_type: string
          booking_id: string
          previous_status: string
          reason: string
          cancelled_by: string | null
          cancelled_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          organization_id: string
          business_id: string
          branch_id: string
          booking_type: string
          booking_id: string
          previous_status: string
          reason: string
          cancelled_by?: string | null
          cancelled_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          business_id?: string
          branch_id?: string
          booking_type?: string
          booking_id?: string
          previous_status?: string
          reason?: string
          cancelled_by?: string | null
          cancelled_at?: string
        }
        Relationships: []
      }
      pos_attachments: {
        Row: {
          id: string
          organization_id: string
          business_id: string
          branch_id: string
          sale_id: string | null
          account_id: string | null
          object_path: string
          mime_type: string
          size_bytes: number
          status: string
          uploaded_by: string | null
          created_at: string
          removed_by: string | null
          removed_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          organization_id: string
          business_id: string
          branch_id: string
          sale_id?: string | null
          account_id?: string | null
          object_path: string
          mime_type: string
          size_bytes: number
          status?: string
          uploaded_by?: string | null
          created_at?: string
          removed_by?: string | null
          removed_at?: string | null
        }
        Update: {
          id?: string
          organization_id?: string
          business_id?: string
          branch_id?: string
          sale_id?: string | null
          account_id?: string | null
          object_path?: string
          mime_type?: string
          size_bytes?: number
          status?: string
          uploaded_by?: string | null
          created_at?: string
          removed_by?: string | null
          removed_at?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          quoted_price_minor: number | null
          customer_note: string | null
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at: string
          created_by: string | null
          customer_id: string | null
          end_at: string
          id: string
          notes: string | null
          organization_id: string
          staff_user_id: string | null
          start_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          quoted_price_minor?: number | null
          customer_note?: string | null
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          end_at: string
          id?: string
          notes?: string | null
          organization_id: string
          staff_user_id?: string | null
          start_at: string
          status?: string
        }
        Update: {
          quoted_price_minor?: number | null
          customer_note?: string | null
          branch_id?: string
          business_id?: string
          catalog_item_id?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          end_at?: string
          id?: string
          notes?: string | null
          organization_id?: string
          staff_user_id?: string
          start_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "appointments_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "appointments_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          branch_id: string
          business_id: string
          clock_in: string | null
          clock_out: string | null
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          organization_id: string
          staff_user_id: string
          status: string
          updated_at: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          staff_user_id: string
          status?: string
          updated_at?: string
          work_date: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          staff_user_id?: string
          status?: string
          updated_at?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "attendance_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          branch_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          business_id: string
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          code: string
          created_at?: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          business_id?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_business_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "branches_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          created_at: string
          division: string
          id: string
          name: string
          organization_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          division: string
          id?: string
          name: string
          organization_id: string
          slug: string
        }
        Update: {
          created_at?: string
          division?: string
          id?: string
          name?: string
          organization_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "businesses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      capabilities: {
        Row: {
          code: string
          description: string
        }
        ComputedFields: never
        Insert: {
          code: string
          description: string
        }
        Update: {
          code?: string
          description?: string
        }
        Relationships: []
      }
      catalog_items: {
        Row: {
          bookable_online: boolean
          branch_id: string
          business_id: string
          created_at: string
          currency: string
          duration_minutes: number
          id: string
          is_active: boolean
          item_type: string
          name: string
          organization_id: string
          sku: string
          track_inventory: boolean
          unit: string
          unit_price_minor: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bookable_online?: boolean
          branch_id: string
          business_id: string
          created_at?: string
          currency?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          item_type?: string
          name: string
          organization_id: string
          sku: string
          track_inventory?: boolean
          unit?: string
          unit_price_minor: number
          updated_at?: string
        }
        Update: {
          bookable_online?: boolean
          branch_id?: string
          business_id?: string
          created_at?: string
          currency?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          item_type?: string
          name?: string
          organization_id?: string
          sku?: string
          track_inventory?: boolean
          unit?: string
          unit_price_minor?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_items_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "catalog_items_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      commission_lines: {
        Row: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at: string
          currency: string
          id: string
          notes: string | null
          organization_id: string
          service_completion_id: string | null
          staff_user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          organization_id: string
          service_completion_id?: string | null
          staff_user_id: string
        }
        Update: {
          amount_minor?: number
          branch_id?: string
          business_id?: string
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          organization_id?: string
          service_completion_id?: string | null
          staff_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_lines_service_completion_id_fkey"
            columns: ["service_completion_id"]
            isOneToOne: false
            referencedRelation: "service_completions"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          branch_id: string
          business_id: string
          created_at: string
          email: string | null
          full_name: string
          id: string
          notes: string | null
          organization_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "customers_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      event_inquiries: {
        Row: {
          customer_note: string | null
          branch_id: string
          business_id: string
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          created_at: string
          customer_id: string | null
          event_date: string
          guest_count: number
          id: string
          organization_id: string
          requirements: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          customer_note?: string | null
          branch_id: string
          business_id: string
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          created_at?: string
          customer_id?: string | null
          event_date: string
          guest_count: number
          id?: string
          organization_id: string
          requirements?: string | null
          status?: string
        }
        Update: {
          customer_note?: string | null
          branch_id?: string
          business_id?: string
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          customer_id?: string | null
          event_date?: string
          guest_count?: number
          id?: string
          organization_id?: string
          requirements?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_inquiries_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "event_inquiries_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "event_inquiries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      event_quotes: {
        Row: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          inquiry_id: string
          notes: string | null
          organization_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          inquiry_id: string
          notes?: string | null
          organization_id: string
          valid_until?: string | null
        }
        Update: {
          amount_minor?: number
          branch_id?: string
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inquiry_id?: string
          notes?: string | null
          organization_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_quotes_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "event_inquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reservations: {
        Row: {
          branch_id: string
          business_id: string
          confirmed_at: string | null
          created_at: string
          deposit_minor: number
          id: string
          inquiry_id: string
          organization_id: string
          quote_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          confirmed_at?: string | null
          created_at?: string
          deposit_minor?: number
          id?: string
          inquiry_id: string
          organization_id: string
          quote_id: string
          status?: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          confirmed_at?: string | null
          created_at?: string
          deposit_minor?: number
          id?: string
          inquiry_id?: string
          organization_id?: string
          quote_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_reservations_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: true
            referencedRelation: "event_inquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reservations_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "event_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_minor: number
          branch_id: string
          business_id: string
          category: string
          created_at: string
          created_by: string | null
          currency: string
          description: string
          expense_date: string
          id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          branch_id: string
          business_id: string
          category: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description: string
          expense_date?: string
          id?: string
          organization_id: string
        }
        Update: {
          amount_minor?: number
          branch_id?: string
          business_id?: string
          category?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string
          expense_date?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "expenses_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      hotel_rooms: {
        Row: {
          display_name: string | null
          housekeeping_status: string
          is_active: boolean
          branch_id: string
          business_id: string
          created_at: string
          id: string
          organization_id: string
          room_number: string
          room_type_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          display_name?: string | null
          housekeeping_status?: string
          is_active?: boolean
          branch_id: string
          business_id: string
          created_at?: string
          id?: string
          organization_id: string
          room_number: string
          room_type_id: string
          status?: string
        }
        Update: {
          display_name?: string | null
          housekeeping_status?: string
          is_active?: boolean
          branch_id?: string
          business_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          room_number?: string
          room_type_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_rooms_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "hotel_rooms_room_type_id_fkey"
            columns: ["room_type_id"]
            isOneToOne: false
            referencedRelation: "room_types"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_stays: {
        Row: {
          booking_ref: string | null
          quoted_room_minor: number | null
          customer_note: string | null
          extra_beds: number
          branch_id: string
          business_id: string
          check_in: string
          check_out: string
          created_at: string
          customer_id: string | null
          deposit_minor: number
          guest_name: string
          id: string
          organization_id: string
          room_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          booking_ref?: string | null
          quoted_room_minor?: number | null
          customer_note?: string | null
          extra_beds?: number
          branch_id: string
          business_id: string
          check_in: string
          check_out: string
          created_at?: string
          customer_id?: string | null
          deposit_minor?: number
          guest_name: string
          id?: string
          organization_id: string
          room_id: string
          status?: string
        }
        Update: {
          booking_ref?: string | null
          quoted_room_minor?: number | null
          customer_note?: string | null
          extra_beds?: number
          branch_id?: string
          business_id?: string
          check_in?: string
          check_out?: string
          created_at?: string
          customer_id?: string | null
          deposit_minor?: number
          guest_name?: string
          id?: string
          organization_id?: string
          room_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_stays_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "hotel_stays_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_stays_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hotel_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      housekeeping_tasks: {
        Row: {
          branch_id: string
          business_id: string
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          organization_id: string
          room_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          organization_id: string
          room_id: string
          status?: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          organization_id?: string
          room_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "housekeeping_tasks_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hotel_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          branch_id: string
          business_id: string
          created_at: string
          id: string
          organization_id: string
          role_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          created_at?: string
          id?: string
          organization_id: string
          role_id: string
          status?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          role_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_branch_business_fkey"
            columns: ["branch_id", "business_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "memberships_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "memberships_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at: string
          id: string
          method: string
          organization_id: string
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          branch_id: string
          business_id: string
          created_at?: string
          id?: string
          method: string
          organization_id: string
          sale_id: string
        }
        Update: {
          amount_minor?: number
          branch_id?: string
          business_id?: string
          created_at?: string
          id?: string
          method?: string
          organization_id?: string
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_lines: {
        Row: {
          adjustment_notes: string | null
          branch_id: string
          business_id: string
          created_at: string
          deductions_minor: number
          gross_minor: number
          id: string
          net_minor: number
          organization_id: string
          payroll_run_id: string
          staff_user_id: string
        }
        ComputedFields: never
        Insert: {
          adjustment_notes?: string | null
          branch_id: string
          business_id: string
          created_at?: string
          deductions_minor?: number
          gross_minor: number
          id?: string
          net_minor: number
          organization_id: string
          payroll_run_id: string
          staff_user_id: string
        }
        Update: {
          adjustment_notes?: string | null
          branch_id?: string
          business_id?: string
          created_at?: string
          deductions_minor?: number
          gross_minor?: number
          id?: string
          net_minor?: number
          organization_id?: string
          payroll_run_id?: string
          staff_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_lines_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          branch_id: string
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          organization_id: string
          period_end: string
          period_start: string
          status: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          branch_id: string
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          period_end: string
          period_start: string
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          branch_id?: string
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          period_end?: string
          period_start?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "payroll_runs_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      public_booking_log: {
        Row: {
          branch_id: string | null
          contact_email: string | null
          created_at: string
          id: string
          idempotency_key: string | null
          journey: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          contact_email?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string | null
          journey: string
        }
        Update: {
          branch_id?: string | null
          contact_email?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string | null
          journey?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_booking_log_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      refund_lines: {
        Row: {
          amount_minor: number
          created_at: string
          id: string
          quantity_refunded: number
          refund_id: string
          sale_line_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          id?: string
          quantity_refunded: number
          refund_id: string
          sale_line_id: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          id?: string
          quantity_refunded?: number
          refund_id?: string
          sale_line_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_lines_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "sale_refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_lines_sale_line_id_fkey"
            columns: ["sale_line_id"]
            isOneToOne: false
            referencedRelation: "sale_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      role_capabilities: {
        Row: {
          capability_code: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          capability_code: string
          role_id: string
        }
        Update: {
          capability_code?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_capabilities_capability_code_fkey"
            columns: ["capability_code"]
            isOneToOne: false
            referencedRelation: "capabilities"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "role_capabilities_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          id: string
          is_system: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
        }
        Relationships: []
      }
      room_types: {
        Row: {
          is_active: boolean
          extra_bed_allowed: boolean
          extra_bed_minor: number
          base_rate_minor: number
          branch_id: string
          business_id: string
          created_at: string
          id: string
          max_guests: number
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          is_active?: boolean
          extra_bed_allowed?: boolean
          extra_bed_minor?: number
          base_rate_minor: number
          branch_id: string
          business_id: string
          created_at?: string
          id?: string
          max_guests?: number
          name: string
          organization_id: string
        }
        Update: {
          is_active?: boolean
          extra_bed_allowed?: boolean
          extra_bed_minor?: number
          base_rate_minor?: number
          branch_id?: string
          business_id?: string
          created_at?: string
          id?: string
          max_guests?: number
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_types_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "room_types_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      sale_lines: {
        Row: {
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at: string
          id: string
          line_discount_minor: number
          line_tax_minor: number
          line_total_minor: number
          name_snapshot: string
          organization_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          track_inventory_snapshot: boolean
          unit_price_minor: number
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at?: string
          id?: string
          line_discount_minor?: number
          line_tax_minor?: number
          line_total_minor: number
          name_snapshot: string
          organization_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          track_inventory_snapshot: boolean
          unit_price_minor: number
        }
        Update: {
          branch_id?: string
          business_id?: string
          catalog_item_id?: string
          created_at?: string
          id?: string
          line_discount_minor?: number
          line_tax_minor?: number
          line_total_minor?: number
          name_snapshot?: string
          organization_id?: string
          quantity?: number
          sale_id?: string
          sku_snapshot?: string
          track_inventory_snapshot?: boolean
          unit_price_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_lines_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_refunds: {
        Row: {
          branch_id: string
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string | null
          organization_id: string
          reason: string | null
          sale_id: string
          total_refunded_minor: number
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          organization_id: string
          reason?: string | null
          sale_id: string
          total_refunded_minor: number
        }
        Update: {
          branch_id?: string
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          organization_id?: string
          reason?: string | null
          sale_id?: string
          total_refunded_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          checkout_request: Json | null
          settlement_type: string
          branch_id: string
          business_id: string
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string | null
          discount_minor: number
          id: string
          idempotency_key: string | null
          organization_id: string
          posted_at: string
          status: string
          subtotal_minor: number
          tax_minor: number
          total_minor: number
        }
        ComputedFields: never
        Insert: {
          checkout_request?: Json | null
          settlement_type?: string
          branch_id: string
          business_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string | null
          discount_minor?: number
          id?: string
          idempotency_key?: string | null
          organization_id: string
          posted_at?: string
          status?: string
          subtotal_minor: number
          tax_minor?: number
          total_minor: number
        }
        Update: {
          checkout_request?: Json | null
          settlement_type?: string
          branch_id?: string
          business_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string | null
          discount_minor?: number
          id?: string
          idempotency_key?: string | null
          organization_id?: string
          posted_at?: string
          status?: string
          subtotal_minor?: number
          tax_minor?: number
          total_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "sales_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      service_completions: {
        Row: {
          appointment_id: string
          branch_id: string
          business_id: string
          completed_at: string
          completed_by: string | null
          id: string
          organization_id: string
          sale_id: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          branch_id: string
          business_id: string
          completed_at?: string
          completed_by?: string | null
          id?: string
          organization_id: string
          sale_id?: string | null
        }
        Update: {
          appointment_id?: string
          branch_id?: string
          business_id?: string
          completed_at?: string
          completed_by?: string | null
          id?: string
          organization_id?: string
          sale_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_completions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_completions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_ledger: {
        Row: {
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string | null
          location_id: string
          movement_type: string
          notes: string | null
          organization_id: string
          quantity_delta: number
          reference_id: string | null
          reference_type: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          catalog_item_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          location_id: string
          movement_type: string
          notes?: string | null
          organization_id: string
          quantity_delta: number
          reference_id?: string | null
          reference_type?: string | null
        }
        Update: {
          branch_id?: string
          business_id?: string
          catalog_item_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          location_id?: string
          movement_type?: string
          notes?: string | null
          organization_id?: string
          quantity_delta?: number
          reference_id?: string | null
          reference_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_ledger_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "stock_ledger_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_ledger_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_locations: {
        Row: {
          branch_id: string
          business_id: string
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          code: string
          created_at?: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_locations_branch_scope_fkey"
            columns: ["branch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "stock_locations_business_scope_fkey"
            columns: ["business_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
    }
    Views: {
      stock_balances: {
        Row: {
          branch_id: string | null
          catalog_item_id: string | null
          location_id: string | null
          quantity_on_hand: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "stock_ledger_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_ledger_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      branch_has_capability: {
        Args: {
          p_branch_id: string
          p_capability: string
        }
        Returns: boolean
      }
      cancel_scheduled_booking: {
        Args: {
          p_type: string
          p_id: string
          p_reason: string
        }
        Returns: Json
      }
      checkout_pos_sale: {
        Args: {
          p_branch_id: string
          p_customer_id: string
          p_lines: Json
          p_payment_method: string
          p_idempotency_key: string
          p_amount_minor?: number | null
          p_kind?: string | null
          p_reference?: string | null
        }
        Returns: Json
      }
      complete_pos_attachment: {
        Args: {
          p_id: string
        }
        Returns: undefined
      }
      finalize_booking_sale: {
        Args: {
          p_type: string
          p_id: string
          p_lines?: Json | null
          p_amount_minor?: number | null
          p_method?: string | null
          p_kind?: string | null
          p_reference?: string | null
          p_idempotency_key?: string | null
        }
        Returns: Json
      }
      get_billing_detail: {
        Args: {
          p_type: string
          p_id: string
        }
        Returns: Json
      }
      get_customer_spending: {
        Args: {
          p_customer_id: string
          p_from?: string | null
          p_to?: string | null
          p_limit?: number | null
          p_offset?: number | null
        }
        Returns: Json
      }
      link_booking_customer: {
        Args: {
          p_type: string
          p_id: string
          p_customer_id?: string | null
          p_create?: boolean | null
        }
        Returns: Json
      }
      list_branch_bookings: {
        Args: {
          p_branch_id: string
          p_from?: string | null
          p_to?: string | null
          p_include_cancelled?: boolean | null
          p_search?: string | null
          p_limit?: number | null
          p_offset?: number | null
        }
        Returns: Json
      }
      list_pos_attachments: {
        Args: {
          p_type: string
          p_id: string
        }
        Returns: Json
      }
      list_sales_billing: {
        Args: {
          p_branch_id: string
          p_sale_ids: string[]
        }
        Returns: Json
      }
      prepare_pos_attachment: {
        Args: {
          p_type: string
          p_id: string
          p_mime_type: string
          p_size_bytes: number
        }
        Returns: Json
      }
      public_request_hotel_stay: {
        Args: {
          p_room_type: string
          p_check_in: string
          p_check_out: string
          p_guest_name: string
          p_email: string
          p_idempotency_key: string
          p_phone?: string | null
          p_guests?: number
          p_extra_beds?: number
          p_customer_note?: string | null
        }
        Returns: Json
      }
      hotel_request_available_rooms: {
        Args: { p_request_id: string }
        Returns: Json
      }
      hotel_allocate_booking_request: {
        Args: { p_request_id: string; p_room_id: string }
        Returns: string
      }
      hotel_cancel_booking_request: {
        Args: { p_request_id: string; p_reason: string }
        Returns: undefined
      }
      public_book_with_note: {
        Args: {
          p_journey: string
          p_args: Json
          p_customer_note?: string | null
        }
        Returns: Json
      }
      record_billing_payment: {
        Args: {
          p_type: string
          p_id: string
          p_amount_minor: number
          p_method: string
          p_kind: string
          p_reference?: string | null
          p_idempotency_key?: string | null
          p_expected_total_minor?: number | null
        }
        Returns: Json
      }
      refund_cancelled_booking: {
        Args: {
          p_type: string
          p_id: string
          p_amount_minor: number
          p_method: string
          p_reason: string
          p_idempotency_key: string
        }
        Returns: Json
      }
      remove_pos_attachment: {
        Args: {
          p_id: string
        }
        Returns: undefined
      }
      _branch_kpi_core: {
        Args: {
          p_branch_id: string
          p_from: string
          p_include_payroll: boolean
          p_to: string
        }
        Returns: Json
      }
      _period_bounds: {
        Args: { p_from: string; p_to: string }
        Returns: {
          ts_from: string
          ts_to_exclusive: string
        }[]
      }
      approve_payroll_run: { Args: { p_run_id: string }; Returns: string }
      assert_branch_capability: {
        Args: { p_branch_id: string; p_capability: string }
        Returns: {
          business_id: string
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        SetofOptions: {
          from: "*"
          to: "branches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assert_reports_branch_access: {
        Args: { p_branch_id: string }
        Returns: {
          business_id: string
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        SetofOptions: {
          from: "*"
          to: "branches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      book_hotel_stay: {
        Args: {
          p_branch_id: string
          p_check_in: string
          p_check_out: string
          p_confirm?: boolean
          p_guest_name: string
          p_room_id: string
        }
        Returns: string
      }
      hotel_cancel_stay: { Args: { p_stay_id: string }; Returns: undefined }
      hotel_add_extra_beds: {
        Args: {
          p_adults?: number
          p_children?: number
          p_expected_extra_beds: number
          p_extra_beds: number
          p_stay_id: string
        }
        Returns: undefined
      }
      hotel_check_in_stay: {
        Args: {
          p_adults?: number
          p_children?: number
          p_extra_beds?: number
          p_stay_id: string
        }
        Returns: undefined
      }
      hotel_check_out_stay: {
        Args: {
          p_payment_method?: string
          p_payment_minor?: number
          p_stay_id: string
        }
        Returns: undefined
      }
      hotel_create_reservation: {
        Args: {
          p_adults?: number
          p_booking_source?: string
          p_branch_id: string
          p_check_in: string
          p_check_in_now?: boolean
          p_check_out: string
          p_children?: number
          p_customer_id?: string
          p_extra_beds?: number
          p_expected_arrival?: string
          p_expected_departure?: string
          p_guest_email?: string
          p_guest_name: string
          p_guest_phone?: string
          p_room_id: string
          p_special_requests?: string
        }
        Returns: string
      }
      hotel_folio_detail: { Args: { p_stay_id: string }; Returns: Json }
      hotel_list_chargeable_stays: { Args: { p_hotel_branch_id: string }; Returns: Json }
      hotel_mark_room_ready: { Args: { p_room_id: string }; Returns: undefined }
      hotel_room_type_labels: { Args: { p_branch_id: string }; Returns: Json }
      hotel_room_allocation_board: {
        Args: { p_branch_id: string; p_on_date?: string }
        Returns: Json
      }
      hotel_set_room_status: {
        Args: { p_branch_id?: string; p_room_id: string; p_status: string }
        Returns: undefined
      }
      hotel_update_room_settings: {
        Args: {
          p_display_name?: string
          p_is_active?: boolean
          p_room_id: string
          p_room_number?: string
          p_room_type_id?: string
        }
        Returns: undefined
      }
      hotel_update_room_type_settings: {
        Args: { p_payload: Json; p_room_type_id: string }
        Returns: undefined
      }
      pos_charge_to_room: {
        Args: {
          p_idempotency_key?: string
          p_lines: Json
          p_source_branch_id: string
          p_stay_id: string
        }
        Returns: string
      }
      can_access_branch: { Args: { p_branch_id: string }; Returns: boolean }
      checkout_sale: {
        Args: {
          p_branch_id: string
          p_customer_id: string
          p_idempotency_key?: string
          p_lines: Json
          p_payment_method: string
        }
        Returns: string
      }
      complete_appointment: {
        Args: { p_appointment_id: string; p_commission_minor?: number }
        Returns: string
      }
      create_branch_service: {
        Args: {
          p_branch_id: string
          p_name: string
          p_unit_price_minor: number
          p_sku?: string
          p_duration_minutes?: number
          p_bookable_online?: boolean
        }
        Returns: string
      }
      set_appointment_status: {
        Args: { p_appointment_id: string; p_status: string }
        Returns: undefined
      }
      confirm_event_reservation: {
        Args: {
          p_deposit_minor?: number
          p_inquiry_id: string
          p_quote_amount_minor: number
        }
        Returns: string
      }
      create_event_inquiry: {
        Args: {
          p_branch_id: string
          p_contact_email?: string
          p_contact_name: string
          p_contact_phone?: string
          p_event_date: string
          p_guest_count: number
          p_requirements?: string
        }
        Returns: string
      }
      default_stock_location_id: {
        Args: { p_branch_id: string }
        Returns: string
      }
      has_capability: { Args: { p_capability_code: string }; Returns: boolean }
      has_org_wide_access: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      item_quantity_on_hand: {
        Args: {
          p_branch_id: string
          p_catalog_item_id: string
          p_location_id: string
        }
        Returns: number
      }
      list_org_recent_expenses: {
        Args: { p_limit?: number }
        Returns: {
          id: string
          branch_id: string
          branch_name: string
          category: string
          description: string
          amount_minor: number
          expense_date: string
          created_at: string
        }[]
      }
      my_capabilities: { Args: Record<PropertyKey, never>; Returns: string[] }
      post_sale_refund: {
        Args: {
          p_idempotency_key?: string
          p_lines: Json
          p_reason?: string
          p_sale_id: string
        }
        Returns: string
      }
      public_assert_rate_limit: {
        Args: { p_email: string }
        Returns: undefined
      }
      public_book_hotel_stay: {
        Args: {
          p_branch_code: string
          p_check_in: string
          p_check_out: string
          p_email: string
          p_guest_name: string
          p_idempotency_key?: string
          p_phone?: string
          p_room_type_id: string
        }
        Returns: Json
      }
      public_book_salon_appointment: {
        Args: {
          p_branch_code: string
          p_email: string
          p_full_name: string
          p_idempotency_key?: string
          p_phone?: string
          p_service_id: string
          p_staff_user_id: string | null
          p_start_at: string
        }
        Returns: Json
      }
      public_branch_directory: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_hotel_availability: {
        Args: {
          p_branch_code?: string
          p_check_in?: string
          p_check_out?: string
        }
        Returns: Json
      }
      public_list_bookable_staff: {
        Args: { p_branch_code: string }
        Returns: Json
      }
      public_list_services: { Args: { p_branch_code: string }; Returns: Json }
      public_submit_reception_inquiry: {
        Args: {
          p_branch_code?: string
          p_contact_name?: string
          p_email?: string
          p_event_date?: string
          p_guest_count?: number
          p_idempotency_key?: string
          p_phone?: string
          p_requirements?: string
        }
        Returns: Json
      }
      receive_stock: {
        Args: {
          p_branch_id: string
          p_catalog_item_id: string
          p_notes?: string
          p_quantity: number
        }
        Returns: string
      }
      report_branch_kpis: {
        Args: { p_branch_id: string; p_from: string; p_to: string }
        Returns: Json
      }
      report_owner_kpis: {
        Args: { p_from: string; p_include_profit?: boolean; p_to: string }
        Returns: Json
      }
      resolve_branch_by_code: {
        Args: { p_branch_code: string }
        Returns: {
          business_id: string
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        SetofOptions: {
          from: "*"
          to: "branches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      schedule_appointment: {
        Args: {
          p_branch_id: string
          p_catalog_item_id: string
          p_customer_id: string
          p_duration_minutes: number
          p_notes?: string
          p_staff_user_id: string
          p_start_at: string
        }
        Returns: string
      }
      upsert_public_customer: {
        Args: {
          p_branch: Omit<
            Database["public"]["Tables"]["branches"]["Row"],
            Database["public"]["Tables"]["branches"]["ComputedFields"]
          >
          p_email: string
          p_full_name: string
          p_phone?: string
        }
        Returns: string
      }
      write_audit_log: {
        Args: {
          p_action: string
          p_branch_id: string
          p_entity_id: string
          p_entity_type: string
          p_metadata?: Json
          p_organization_id: string
        }
        Returns: string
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
