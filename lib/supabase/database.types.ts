export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      availability_blocks: {
        Row: {
          created_at: string
          created_by: string | null
          dealer_motorcycle_id: string
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dealer_motorcycle_id: string
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dealer_motorcycle_id?: string
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_blocks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_blocks_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          created_at: string
          day_of_week: number
          dealer_motorcycle_id: string
          end_time: string
          id: string
          is_active: boolean
          slot_duration_minutes: number
          start_time: string
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          dealer_motorcycle_id: string
          end_time: string
          id?: string
          is_active?: boolean
          slot_duration_minutes?: number
          start_time: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          day_of_week?: number
          dealer_motorcycle_id?: string
          end_time?: string
          id?: string
          is_active?: boolean
          slot_duration_minutes?: number
          start_time?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_slots: {
        Row: {
          created_at: string
          dealer_motorcycle_id: string
          ends_at: string
          id: string
          is_open: boolean
          notes: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dealer_motorcycle_id: string
          ends_at: string
          id?: string
          is_open?: boolean
          notes?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          dealer_motorcycle_id?: string
          ends_at?: string
          id?: string
          is_open?: boolean
          notes?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_slots_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      bankid_customer_identity: {
        Row: {
          created_at: string
          customer_id: string
          identity_hash: string
          personal_number_encrypted: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          identity_hash: string
          personal_number_encrypted?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          identity_hash?: string
          personal_number_encrypted?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bankid_customer_identity_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bankid_login_sessions: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          token_hash: string
          verification_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          token_hash: string
          verification_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bankid_login_sessions_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: true
            referencedRelation: "bankid_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      bankid_verifications: {
        Row: {
          auth_ocsp_response: string | null
          auth_signature: string | null
          auth_user_info: Json | null
          booking_id: string | null
          booking_request: Json | null
          booking_request_hash: string | null
          created_at: string
          customer_id: string | null
          end_user_ip: string | null
          failure_reason: string | null
          id: string
          provider_reference: string | null
          purpose: string
          qr_start_secret_encrypted: string | null
          qr_start_token: string | null
          qr_started_at: string | null
          sign_ocsp_response: string | null
          sign_signature: string | null
          sign_user_info: Json | null
          status: Database["public"]["Enums"]["bankid_status"]
          updated_at: string
          verification_stage: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_ocsp_response?: string | null
          auth_signature?: string | null
          auth_user_info?: Json | null
          booking_id?: string | null
          booking_request?: Json | null
          booking_request_hash?: string | null
          created_at?: string
          customer_id?: string | null
          end_user_ip?: string | null
          failure_reason?: string | null
          id?: string
          provider_reference?: string | null
          purpose?: string
          qr_start_secret_encrypted?: string | null
          qr_start_token?: string | null
          qr_started_at?: string | null
          sign_ocsp_response?: string | null
          sign_signature?: string | null
          sign_user_info?: Json | null
          status?: Database["public"]["Enums"]["bankid_status"]
          updated_at?: string
          verification_stage?: string
          verified_at?: string | null
        }
        Update: {
          auth_ocsp_response?: string | null
          auth_signature?: string | null
          auth_user_info?: Json | null
          booking_id?: string | null
          booking_request?: Json | null
          booking_request_hash?: string | null
          created_at?: string
          customer_id?: string | null
          end_user_ip?: string | null
          failure_reason?: string | null
          id?: string
          provider_reference?: string | null
          purpose?: string
          qr_start_secret_encrypted?: string | null
          qr_start_token?: string | null
          qr_started_at?: string | null
          sign_ocsp_response?: string | null
          sign_signature?: string | null
          sign_user_info?: Json | null
          status?: Database["public"]["Enums"]["bankid_status"]
          updated_at?: string
          verification_stage?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bankid_verifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bankid_verifications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_feedback: {
        Row: {
          additional_comments: string | null
          booking_id: string
          created_at: string
          customer_id: string
          dealer_service_rating: number
          id: string
          motorcycle_comments: string | null
          motorcycle_rating: number
          overall_rating: number
        }
        ComputedFields: never
        Insert: {
          additional_comments?: string | null
          booking_id: string
          created_at?: string
          customer_id: string
          dealer_service_rating: number
          id?: string
          motorcycle_comments?: string | null
          motorcycle_rating: number
          overall_rating: number
        }
        Update: {
          additional_comments?: string | null
          booking_id?: string
          created_at?: string
          customer_id?: string
          dealer_service_rating?: number
          id?: string
          motorcycle_comments?: string | null
          motorcycle_rating?: number
          overall_rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_feedback_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_feedback_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_status_history: {
        Row: {
          booking_id: string
          change_note: string | null
          changed_at: string
          changed_by: string | null
          id: string
          new_status: Database["public"]["Enums"]["booking_status"]
          old_status: Database["public"]["Enums"]["booking_status"] | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          change_note?: string | null
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status: Database["public"]["Enums"]["booking_status"]
          old_status?: Database["public"]["Enums"]["booking_status"] | null
        }
        Update: {
          booking_id?: string
          change_note?: string | null
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["booking_status"]
          old_status?: Database["public"]["Enums"]["booking_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_status_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          additional_comments: string | null
          availability_slot_id: string
          bankid_status: Database["public"]["Enums"]["bankid_status"]
          bankid_verified_at: string | null
          booking_reference: string
          cancellation_reason: string | null
          cancelled_at: string | null
          checked_in_at: string | null
          completed_at: string | null
          created_at: string
          customer_email: string | null
          customer_id: string
          dealer_id: string
          dealer_motorcycle_id: string
          dealer_responded_at: string | null
          dealer_responded_by: string | null
          dealer_response_message: string | null
          dealer_snapshot: NonNullable<Json>
          duration_minutes: number
          form_answers: NonNullable<Json>
          id: string
          interested_in_purchase: string | null
          inventory_unit_id: string | null
          motorcycle_snapshot: NonNullable<Json>
          motorcycle_variant_id: string | null
          privacy_policy_accepted_at: string
          purchase_timeframe:
            | Database["public"]["Enums"]["purchase_timeframe"]
            | null
          reason: Database["public"]["Enums"]["booking_reason"] | null
          special_requests: NonNullable<Json>
          status: Database["public"]["Enums"]["booking_status"]
          test_ride_ends_at: string
          test_ride_starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_comments?: string | null
          availability_slot_id: string
          bankid_status?: Database["public"]["Enums"]["bankid_status"]
          bankid_verified_at?: string | null
          booking_reference?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          checked_in_at?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id: string
          dealer_id: string
          dealer_motorcycle_id: string
          dealer_responded_at?: string | null
          dealer_responded_by?: string | null
          dealer_response_message?: string | null
          dealer_snapshot?: NonNullable<Json>
          duration_minutes: number
          form_answers?: NonNullable<Json>
          id?: string
          interested_in_purchase?: string | null
          inventory_unit_id?: string | null
          motorcycle_snapshot?: NonNullable<Json>
          motorcycle_variant_id?: string | null
          privacy_policy_accepted_at: string
          purchase_timeframe?:
            | Database["public"]["Enums"]["purchase_timeframe"]
            | null
          reason?: Database["public"]["Enums"]["booking_reason"] | null
          special_requests?: NonNullable<Json>
          status?: Database["public"]["Enums"]["booking_status"]
          test_ride_ends_at: string
          test_ride_starts_at: string
          updated_at?: string
        }
        Update: {
          additional_comments?: string | null
          availability_slot_id?: string
          bankid_status?: Database["public"]["Enums"]["bankid_status"]
          bankid_verified_at?: string | null
          booking_reference?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          checked_in_at?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id?: string
          dealer_id?: string
          dealer_motorcycle_id?: string
          dealer_responded_at?: string | null
          dealer_responded_by?: string | null
          dealer_response_message?: string | null
          dealer_snapshot?: NonNullable<Json>
          duration_minutes?: number
          form_answers?: NonNullable<Json>
          id?: string
          interested_in_purchase?: string | null
          inventory_unit_id?: string | null
          motorcycle_snapshot?: NonNullable<Json>
          motorcycle_variant_id?: string | null
          privacy_policy_accepted_at?: string
          purchase_timeframe?:
            | Database["public"]["Enums"]["purchase_timeframe"]
            | null
          reason?: Database["public"]["Enums"]["booking_reason"] | null
          special_requests?: NonNullable<Json>
          status?: Database["public"]["Enums"]["booking_status"]
          test_ride_ends_at?: string
          test_ride_starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_availability_slot_id_fkey"
            columns: ["availability_slot_id"]
            isOneToOne: false
            referencedRelation: "availability_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_dealer_responded_by_fkey"
            columns: ["dealer_responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_inventory_unit_id_fkey"
            columns: ["inventory_unit_id"]
            isOneToOne: false
            referencedRelation: "motorcycle_inventory_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_motorcycle_variant_id_fkey"
            columns: ["motorcycle_variant_id"]
            isOneToOne: false
            referencedRelation: "motorcycle_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_email_history: {
        Row: {
          created_at: string
          customer_id: string
          email: string
          id: string
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          email: string
          id?: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          email?: string
          id?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_email_history_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      customer_profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          first_name: string
          last_name: string
          phone: string | null
          postcode: string | null
          street: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          first_name?: string
          last_name?: string
          phone?: string | null
          postcode?: string | null
          street?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          first_name?: string
          last_name?: string
          phone?: string | null
          postcode?: string | null
          street?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_approval_tokens: {
        Row: {
          approve_token_hash: string
          created_at: string
          dealer_id: string
          id: string
          reject_token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          approve_token_hash: string
          created_at?: string
          dealer_id: string
          id?: string
          reject_token_hash: string
          used_at?: string | null
        }
        Update: {
          approve_token_hash?: string
          created_at?: string
          dealer_id?: string
          id?: string
          reject_token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dealer_approval_tokens_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_closed_days: {
        Row: {
          created_at: string
          created_by: string | null
          dealer_id: string
          ends_on: string
          id: string
          reason: string | null
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dealer_id: string
          ends_on: string
          id?: string
          reason?: string | null
          starts_on: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dealer_id?: string
          ends_on?: string
          id?: string
          reason?: string | null
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "dealer_closed_days_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_customer_ratings: {
        Row: {
          booking_id: string
          communication_rating: number | null
          created_at: string
          created_by: string | null
          customer_id: string
          dealer_id: string
          dealer_notes: string | null
          id: string
          motorcycle_care_rating: number | null
          overall_rating: number
          punctuality_rating: number | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          communication_rating?: number | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          dealer_id: string
          dealer_notes?: string | null
          id?: string
          motorcycle_care_rating?: number | null
          overall_rating: number
          punctuality_rating?: number | null
        }
        Update: {
          booking_id?: string
          communication_rating?: number | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          dealer_id?: string
          dealer_notes?: string | null
          id?: string
          motorcycle_care_rating?: number | null
          overall_rating?: number
          punctuality_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dealer_customer_ratings_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_customer_ratings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_customer_ratings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_customer_ratings_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_members: {
        Row: {
          created_at: string
          dealer_id: string
          id: string
          invited_by: string | null
          is_active: boolean
          member_role: Database["public"]["Enums"]["dealer_member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dealer_id: string
          id?: string
          invited_by?: string | null
          is_active?: boolean
          member_role?: Database["public"]["Enums"]["dealer_member_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          dealer_id?: string
          id?: string
          invited_by?: string | null
          is_active?: boolean
          member_role?: Database["public"]["Enums"]["dealer_member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dealer_members_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_motorcycle_variants: {
        Row: {
          dealer_motorcycle_id: string
          dealer_price_sek: number | null
          is_available: boolean
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          dealer_motorcycle_id: string
          dealer_price_sek?: number | null
          is_available?: boolean
          variant_id: string
        }
        Update: {
          dealer_motorcycle_id?: string
          dealer_price_sek?: number | null
          is_available?: boolean
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dealer_motorcycle_variants_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_motorcycle_variants_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "motorcycle_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_motorcycles: {
        Row: {
          allow_customer_configuration: boolean
          created_at: string
          currency: string
          dealer_id: string
          id: string
          is_available_for_test_rides: boolean
          minimum_booking_notice_hours: number
          motorcycle_id: string
          price_sek: number | null
          test_ride_duration_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_customer_configuration?: boolean
          created_at?: string
          currency?: string
          dealer_id: string
          id?: string
          is_available_for_test_rides?: boolean
          minimum_booking_notice_hours?: number
          motorcycle_id: string
          price_sek?: number | null
          test_ride_duration_minutes?: number
          updated_at?: string
        }
        Update: {
          allow_customer_configuration?: boolean
          created_at?: string
          currency?: string
          dealer_id?: string
          id?: string
          is_available_for_test_rides?: boolean
          minimum_booking_notice_hours?: number
          motorcycle_id?: string
          price_sek?: number | null
          test_ride_duration_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dealer_motorcycles_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dealer_motorcycles_motorcycle_id_fkey"
            columns: ["motorcycle_id"]
            isOneToOne: false
            referencedRelation: "motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_opening_hours: {
        Row: {
          closes_at: string
          day_of_week: number
          dealer_id: string
          opens_at: string
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          day_of_week: number
          dealer_id: string
          opens_at: string
        }
        Update: {
          closes_at?: string
          day_of_week?: number
          dealer_id?: string
          opens_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dealer_opening_hours_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_photos: {
        Row: {
          created_at: string
          dealer_id: string
          id: string
          image_url: string
          kind: string
          path: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dealer_id: string
          id?: string
          image_url: string
          kind: string
          path: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          dealer_id?: string
          id?: string
          image_url?: string
          kind?: string
          path?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "dealer_photos_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealers: {
        Row: {
          approval_status: string
          cancellation_policy: string | null
          city: string
          country: string
          created_at: string
          description: string | null
          email: string | null
          id: string
          is_active: boolean
          latitude: number | null
          longitude: number | null
          meeting_instructions: string | null
          name: string
          phone: string | null
          postcode: string
          street: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          cancellation_policy?: string | null
          city: string
          country?: string
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          meeting_instructions?: string | null
          name: string
          phone?: string | null
          postcode: string
          street: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          approval_status?: string
          cancellation_policy?: string | null
          city?: string
          country?: string
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          meeting_instructions?: string | null
          name?: string
          phone?: string | null
          postcode?: string
          street?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      motorcycle_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          image_url: string
          is_primary: boolean
          motorcycle_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url: string
          is_primary?: boolean
          motorcycle_id: string
          sort_order?: number
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string
          is_primary?: boolean
          motorcycle_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "motorcycle_images_motorcycle_id_fkey"
            columns: ["motorcycle_id"]
            isOneToOne: false
            referencedRelation: "motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      motorcycle_inventory_units: {
        Row: {
          created_at: string
          dealer_motorcycle_id: string
          id: string
          notes: string | null
          registration_number: string | null
          status: Database["public"]["Enums"]["inventory_unit_status"]
          unit_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dealer_motorcycle_id: string
          id?: string
          notes?: string | null
          registration_number?: string | null
          status?: Database["public"]["Enums"]["inventory_unit_status"]
          unit_label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dealer_motorcycle_id?: string
          id?: string
          notes?: string | null
          registration_number?: string | null
          status?: Database["public"]["Enums"]["inventory_unit_status"]
          unit_label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "motorcycle_inventory_units_dealer_motorcycle_id_fkey"
            columns: ["dealer_motorcycle_id"]
            isOneToOne: false
            referencedRelation: "dealer_motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      motorcycle_variants: {
        Row: {
          created_at: string
          gearbox: string | null
          id: string
          is_active: boolean
          licence_category:
            | Database["public"]["Enums"]["licence_category"]
            | null
          motorcycle_id: string
          name: string
          power_kw: number | null
          price_sek: number | null
          technical_options: NonNullable<Json>
          torque_nm: number | null
          transmission: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gearbox?: string | null
          id?: string
          is_active?: boolean
          licence_category?:
            | Database["public"]["Enums"]["licence_category"]
            | null
          motorcycle_id: string
          name: string
          power_kw?: number | null
          price_sek?: number | null
          technical_options?: NonNullable<Json>
          torque_nm?: number | null
          transmission?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          gearbox?: string | null
          id?: string
          is_active?: boolean
          licence_category?:
            | Database["public"]["Enums"]["licence_category"]
            | null
          motorcycle_id?: string
          name?: string
          power_kw?: number | null
          price_sek?: number | null
          technical_options?: NonNullable<Json>
          torque_nm?: number | null
          transmission?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "motorcycle_variants_motorcycle_id_fkey"
            columns: ["motorcycle_id"]
            isOneToOne: false
            referencedRelation: "motorcycles"
            referencedColumns: ["id"]
          },
        ]
      }
      motorcycles: {
        Row: {
          abs: boolean | null
          brand: string
          category: string | null
          cooling: string | null
          created_at: string
          created_by: string | null
          cylinders: number | null
          description: string | null
          display_name: string
          engine_capacity_cc: number | null
          engine_type: string | null
          front_brake: string | null
          fuel_consumption: number | null
          fuel_system: string | null
          fuel_tank_capacity_l: number | null
          fuel_type: string | null
          gearbox: string | null
          height_mm: number | null
          id: string
          length_mm: number | null
          minimum_age: number | null
          model: string
          model_year: number
          power_kw: number | null
          rear_brake: string | null
          seat_height_mm: number | null
          slug: string
          source_model_year: number | null
          source_name: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["motorcycle_status"]
          technical_details: string[]
          torque_nm: number | null
          transmission: string | null
          updated_at: string
          verified_fields: string[]
          weight_kg: number | null
          wheelbase_mm: number | null
          width_mm: number | null
        }
        ComputedFields: never
        Insert: {
          abs?: boolean | null
          brand: string
          category?: string | null
          cooling?: string | null
          created_at?: string
          created_by?: string | null
          cylinders?: number | null
          description?: string | null
          display_name: string
          engine_capacity_cc?: number | null
          engine_type?: string | null
          front_brake?: string | null
          fuel_consumption?: number | null
          fuel_system?: string | null
          fuel_tank_capacity_l?: number | null
          fuel_type?: string | null
          gearbox?: string | null
          height_mm?: number | null
          id?: string
          length_mm?: number | null
          minimum_age?: number | null
          model: string
          model_year: number
          power_kw?: number | null
          rear_brake?: string | null
          seat_height_mm?: number | null
          slug: string
          source_model_year?: number | null
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["motorcycle_status"]
          technical_details?: string[]
          torque_nm?: number | null
          transmission?: string | null
          updated_at?: string
          verified_fields?: string[]
          weight_kg?: number | null
          wheelbase_mm?: number | null
          width_mm?: number | null
        }
        Update: {
          abs?: boolean | null
          brand?: string
          category?: string | null
          cooling?: string | null
          created_at?: string
          created_by?: string | null
          cylinders?: number | null
          description?: string | null
          display_name?: string
          engine_capacity_cc?: number | null
          engine_type?: string | null
          front_brake?: string | null
          fuel_consumption?: number | null
          fuel_system?: string | null
          fuel_tank_capacity_l?: number | null
          fuel_type?: string | null
          gearbox?: string | null
          height_mm?: number | null
          id?: string
          length_mm?: number | null
          minimum_age?: number | null
          model?: string
          model_year?: number
          power_kw?: number | null
          rear_brake?: string | null
          seat_height_mm?: number | null
          slug?: string
          source_model_year?: number | null
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["motorcycle_status"]
          technical_details?: string[]
          torque_nm?: number | null
          transmission?: string | null
          updated_at?: string
          verified_fields?: string[]
          weight_kg?: number | null
          wheelbase_mm?: number | null
          width_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "motorcycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_booking: {
        Args: { target_booking_id: string }
        Returns: boolean
      }
      change_customer_email: {
        Args: { p_customer_id: string; p_email: string }
        Returns: string
      }
      create_booking_from_verification: {
        Args: { p_verification_id: string }
        Returns: {
          out_booking_id: string
          out_booking_reference: string
          out_status: Database["public"]["Enums"]["booking_status"]
        }[]
      }
      get_bookable_slots: {
        Args: { p_dealer_motorcycle_id: string; p_from: string; p_to: string }
        Returns: {
          ends_at: string
          id: string
          starts_at: string
        }[]
      }
      get_customer_history: { Args: { p_customer_id: string }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_dealer_admin: { Args: { target_dealer_id: string }; Returns: boolean }
      is_dealer_member: { Args: { target_dealer_id: string }; Returns: boolean }
      is_slot_bookable: { Args: { p_slot_id: string }; Returns: boolean }
      process_dealer_approval: {
        Args: { p_decision: string; p_token_hash: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "customer" | "admin"
      bankid_status:
        | "not_started"
        | "pending"
        | "verified"
        | "failed"
        | "cancelled"
      booking_reason:
        | "considering_purchase"
        | "comparing_models"
        | "try_before_deciding"
        | "upgrade_current_motorcycle"
        | "other"
      booking_status:
        | "pending_dealer_confirmation"
        | "confirmed"
        | "rejected"
        | "cancelled"
        | "completed"
      dealer_member_role: "owner" | "admin" | "manager" | "staff"
      inventory_unit_status: "available" | "maintenance" | "inactive"
      licence_category: "A1" | "A2" | "A"
      licence_verification_status:
        | "not_checked"
        | "pending"
        | "verified"
        | "failed"
        | "manual_review"
      motorcycle_status: "draft" | "published" | "archived"
      purchase_timeframe:
        | "asap"
        | "within_0_3_months"
        | "within_4_6_months"
        | "within_7_12_months"
        | "just_looking"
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
      app_role: ["customer", "admin"],
      bankid_status: [
        "not_started",
        "pending",
        "verified",
        "failed",
        "cancelled",
      ],
      booking_reason: [
        "considering_purchase",
        "comparing_models",
        "try_before_deciding",
        "upgrade_current_motorcycle",
        "other",
      ],
      booking_status: [
        "pending_dealer_confirmation",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
      ],
      dealer_member_role: ["owner", "admin", "manager", "staff"],
      inventory_unit_status: ["available", "maintenance", "inactive"],
      licence_category: ["A1", "A2", "A"],
      licence_verification_status: [
        "not_checked",
        "pending",
        "verified",
        "failed",
        "manual_review",
      ],
      motorcycle_status: ["draft", "published", "archived"],
      purchase_timeframe: [
        "asap",
        "within_0_3_months",
        "within_4_6_months",
        "within_7_12_months",
        "just_looking",
      ],
    },
  },
} as const
