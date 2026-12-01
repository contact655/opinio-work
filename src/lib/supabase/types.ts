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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      ow_activities: {
        Row: {
          actor_user_id: string | null
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          target_id: string | null
          target_type: string | null
          type: string
        }
        Insert: {
          actor_user_id?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          type: string
        }
        Update: {
          actor_user_id?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_agent_agencies: {
        Row: {
          agency_name: string
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          memo: string | null
          updated_at: string
        }
        Insert: {
          agency_name: string
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          memo?: string | null
          updated_at?: string
        }
        Update: {
          agency_name?: string
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          memo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_agent_agencies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_agent_contacts: {
        Row: {
          agency_id: string
          created_at: string
          email: string
          id: string
          is_primary: boolean
          name: string
        }
        Insert: {
          agency_id: string
          created_at?: string
          email: string
          id?: string
          is_primary?: boolean
          name: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          email?: string
          id?: string
          is_primary?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_agent_contacts_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "ow_agent_agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_agent_jobs: {
        Row: {
          agency_id: string
          created_at: string
          job_id: string
        }
        Insert: {
          agency_id: string
          created_at?: string
          job_id: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          job_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_agent_jobs_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "ow_agent_agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_agent_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_application_interviewers: {
        Row: {
          application_id: string
          assigned_by: string | null
          company_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          application_id: string
          assigned_by?: string | null
          company_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          application_id?: string
          assigned_by?: string | null
          company_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_application_interviewers_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "ow_job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_application_interviewers_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_application_interviewers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_application_interviewers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_applications: {
        Row: {
          applied_at: string | null
          candidate_id: string | null
          first_round_at: string | null
          id: string
          job_id: string | null
          message: string | null
          offer_at: string | null
          rejected_at: string | null
          replied_at: string | null
          second_round_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          applied_at?: string | null
          candidate_id?: string | null
          first_round_at?: string | null
          id?: string
          job_id?: string | null
          message?: string | null
          offer_at?: string | null
          rejected_at?: string | null
          replied_at?: string | null
          second_round_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          applied_at?: string | null
          candidate_id?: string | null
          first_round_at?: string | null
          id?: string
          job_id?: string | null
          message?: string | null
          offer_at?: string | null
          rejected_at?: string | null
          replied_at?: string | null
          second_round_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_approach_blocked_companies: {
        Row: {
          company_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_approach_blocked_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_approach_blocked_companies_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_approach_preferences: {
        Row: {
          industries: string[] | null
          job_categories: string[] | null
          prefectures: string[] | null
          remote_ok: boolean | null
          size_groups: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          industries?: string[] | null
          job_categories?: string[] | null
          prefectures?: string[] | null
          remote_ok?: boolean | null
          size_groups?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          industries?: string[] | null
          job_categories?: string[] | null
          prefectures?: string[] | null
          remote_ok?: boolean | null
          size_groups?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_approach_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_approach_range_fields: {
        Row: {
          enabled: boolean
          field: string
          updated_at: string
        }
        Insert: {
          enabled?: boolean
          field: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          field?: string
          updated_at?: string
        }
        Relationships: []
      }
      ow_articles: {
        Row: {
          body_blocks: Json | null
          chapters: Json | null
          company_gradient_text: string | null
          company_id: string | null
          company_initial_text: string | null
          company_name_text: string | null
          company_slug: string | null
          created_at: string | null
          editor_note: string | null
          editor_outro: string | null
          eyecatch_gradient: string | null
          id: string
          is_published: boolean | null
          published_at: string | null
          qa_blocks: Json | null
          quote: string | null
          read_min: number | null
          related_article_slugs: string[] | null
          related_job_ids: string[] | null
          slug: string
          subject_freeze: Json | null
          subjects_freeze: Json | null
          subtitle: string | null
          themes_blocks: Json | null
          title: string
          type: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          body_blocks?: Json | null
          chapters?: Json | null
          company_gradient_text?: string | null
          company_id?: string | null
          company_initial_text?: string | null
          company_name_text?: string | null
          company_slug?: string | null
          created_at?: string | null
          editor_note?: string | null
          editor_outro?: string | null
          eyecatch_gradient?: string | null
          id?: string
          is_published?: boolean | null
          published_at?: string | null
          qa_blocks?: Json | null
          quote?: string | null
          read_min?: number | null
          related_article_slugs?: string[] | null
          related_job_ids?: string[] | null
          slug: string
          subject_freeze?: Json | null
          subjects_freeze?: Json | null
          subtitle?: string | null
          themes_blocks?: Json | null
          title: string
          type: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          body_blocks?: Json | null
          chapters?: Json | null
          company_gradient_text?: string | null
          company_id?: string | null
          company_initial_text?: string | null
          company_name_text?: string | null
          company_slug?: string | null
          created_at?: string | null
          editor_note?: string | null
          editor_outro?: string | null
          eyecatch_gradient?: string | null
          id?: string
          is_published?: boolean | null
          published_at?: string | null
          qa_blocks?: Json | null
          quote?: string | null
          read_min?: number | null
          related_article_slugs?: string[] | null
          related_job_ids?: string[] | null
          slug?: string
          subject_freeze?: Json | null
          subjects_freeze?: Json | null
          subtitle?: string | null
          themes_blocks?: Json | null
          title?: string
          type?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_articles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_articles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_bookmarks: {
        Row: {
          created_at: string
          id: string
          target_id: string
          target_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          target_id: string
          target_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          target_id?: string
          target_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_business_domain_proposals: {
        Row: {
          company_id: string
          created_at: string
          domain_id: string
          id: string
          proposed_by: string | null
          reviewed_at: string | null
          reviewed_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          domain_id: string
          id?: string
          proposed_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          domain_id?: string
          id?: string
          proposed_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_business_domain_proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_business_domain_proposals_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "ow_business_domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_business_domain_proposals_proposed_by_fkey"
            columns: ["proposed_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_business_domain_proposals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_business_domains: {
        Row: {
          aliases: string[]
          created_at: string
          description: string | null
          display_kind: string
          display_order: number
          id: string
          industry_id: string | null
          is_active: boolean
          merged_into: string | null
          name: string
          parent_domain_id: string | null
          slug: string
          status: string
        }
        Insert: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          display_kind?: string
          display_order?: number
          id?: string
          industry_id?: string | null
          is_active?: boolean
          merged_into?: string | null
          name: string
          parent_domain_id?: string | null
          slug: string
          status?: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          display_kind?: string
          display_order?: number
          id?: string
          industry_id?: string | null
          is_active?: boolean
          merged_into?: string | null
          name?: string
          parent_domain_id?: string | null
          slug?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_business_domains_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "ow_industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_business_domains_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "ow_business_domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_business_domains_parent_domain_id_fkey"
            columns: ["parent_domain_id"]
            isOneToOne: false
            referencedRelation: "ow_business_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_candidate_hidden: {
        Row: {
          candidate_user_id: string
          company_id: string
          created_at: string
          hidden_by: string | null
        }
        Insert: {
          candidate_user_id: string
          company_id: string
          created_at?: string
          hidden_by?: string | null
        }
        Update: {
          candidate_user_id?: string
          company_id?: string
          created_at?: string
          hidden_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_candidate_hidden_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_hidden_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_hidden_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_candidate_notes: {
        Row: {
          author_id: string | null
          body: string
          candidate_user_id: string
          company_id: string
          created_at: string
          id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          candidate_user_id: string
          company_id: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          candidate_user_id?: string
          company_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_candidate_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_notes_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_notes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_candidate_stars: {
        Row: {
          candidate_user_id: string
          company_id: string
          created_at: string
          starred_by: string | null
        }
        Insert: {
          candidate_user_id: string
          company_id: string
          created_at?: string
          starred_by?: string | null
        }
        Update: {
          candidate_user_id?: string
          company_id?: string
          created_at?: string
          starred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_candidate_stars_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_stars_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_stars_starred_by_fkey"
            columns: ["starred_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_candidate_tracking: {
        Row: {
          candidate_user_id: string
          company_id: string
          owner_id: string | null
          stage: string | null
          updated_at: string
        }
        Insert: {
          candidate_user_id: string
          company_id: string
          owner_id?: string | null
          stage?: string | null
          updated_at?: string
        }
        Update: {
          candidate_user_id?: string
          company_id?: string
          owner_id?: string | null
          stage?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_candidate_tracking_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_tracking_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_candidate_tracking_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_career_agent_leads: {
        Row: {
          admin_note: string | null
          assigned_to: string | null
          created_at: string
          current_job: string
          email: string
          id: string
          message: string | null
          name: string
          status: string
          timeline: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_note?: string | null
          assigned_to?: string | null
          created_at?: string
          current_job: string
          email: string
          id?: string
          message?: string | null
          name: string
          status?: string
          timeline: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          assigned_to?: string | null
          created_at?: string
          current_job?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          status?: string
          timeline?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_career_agent_leads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_career_profiles: {
        Row: {
          birth_year: number | null
          created_at: string
          gender: string | null
          headline: string | null
          id: string
          is_published: boolean
          updated_at: string
          user_id: string
          years_of_experience: number | null
        }
        Insert: {
          birth_year?: number | null
          created_at?: string
          gender?: string | null
          headline?: string | null
          id?: string
          is_published?: boolean
          updated_at?: string
          user_id: string
          years_of_experience?: number | null
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          gender?: string | null
          headline?: string | null
          id?: string
          is_published?: boolean
          updated_at?: string
          user_id?: string
          years_of_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_career_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_career_routes: {
        Row: {
          created_at: string
          display_order: number
          from_label: string
          id: string
          is_published: boolean
          slug: string
          to_label: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          from_label: string
          id?: string
          is_published?: boolean
          slug: string
          to_label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          from_label?: string
          id?: string
          is_published?: boolean
          slug?: string
          to_label?: string
          updated_at?: string
        }
        Relationships: []
      }
      ow_career_turn_axes: {
        Row: {
          axis_key: string
          experience_id: string
          value: number
        }
        Insert: {
          axis_key: string
          experience_id: string
          value: number
        }
        Update: {
          axis_key?: string
          experience_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_career_turn_axes_axis_key_fkey"
            columns: ["axis_key"]
            isOneToOne: false
            referencedRelation: "ow_review_axes"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "ow_career_turn_axes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_career_turns"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      ow_career_turns: {
        Row: {
          answered_at: string | null
          copied_from_legacy_at: string | null
          created_at: string
          decisive_reasons: string[] | null
          detail_english: number | null
          detail_memo: string | null
          detail_office: number | null
          detail_overtime: number | null
          experience_id: string
          fit_after_year: number | null
          fit_answered_at: string | null
          next_priority: string | null
          skipped_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          answered_at?: string | null
          copied_from_legacy_at?: string | null
          created_at?: string
          decisive_reasons?: string[] | null
          detail_english?: number | null
          detail_memo?: string | null
          detail_office?: number | null
          detail_overtime?: number | null
          experience_id: string
          fit_after_year?: number | null
          fit_answered_at?: string | null
          next_priority?: string | null
          skipped_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answered_at?: string | null
          copied_from_legacy_at?: string | null
          created_at?: string
          decisive_reasons?: string[] | null
          detail_english?: number | null
          detail_memo?: string | null
          detail_office?: number | null
          detail_overtime?: number | null
          experience_id?: string
          fit_after_year?: number | null
          fit_answered_at?: string | null
          next_priority?: string | null
          skipped_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_career_turns_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_career_turns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_casual_meetings: {
        Row: {
          assignee_user_id: string | null
          company_id: string
          company_internal_memo: string | null
          company_read_at: string | null
          completed_at: string | null
          contact_email: string
          conversation_id: string | null
          created_at: string
          id: string
          intent: string | null
          interest_reason: string | null
          job_id: string | null
          preferred_format: string | null
          questions: string | null
          requested_user_id: string | null
          share_profile: boolean
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assignee_user_id?: string | null
          company_id: string
          company_internal_memo?: string | null
          company_read_at?: string | null
          completed_at?: string | null
          contact_email: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          intent?: string | null
          interest_reason?: string | null
          job_id?: string | null
          preferred_format?: string | null
          questions?: string | null
          requested_user_id?: string | null
          share_profile?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assignee_user_id?: string | null
          company_id?: string
          company_internal_memo?: string | null
          company_read_at?: string | null
          completed_at?: string | null
          contact_email?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          intent?: string | null
          interest_reason?: string | null
          job_id?: string | null
          preferred_format?: string | null
          questions?: string | null
          requested_user_id?: string | null
          share_profile?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_casual_meetings_assignee_user_id_fkey"
            columns: ["assignee_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_casual_meetings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_casual_meetings_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_casual_meetings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_casual_meetings_requested_user_id_fkey"
            columns: ["requested_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_casual_meetings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_companies: {
        Row: {
          about_markdown: string | null
          accepting_casual_meetings: boolean
          annual_hire_count: string | null
          annual_holiday_days: number | null
          arr_scale: string | null
          autonomy_level: string | null
          availability_days: string[] | null
          availability_notes: string | null
          availability_times: string[] | null
          avg_age: number | null
          avg_overtime: number | null
          avg_overtime_hours: string | null
          avg_salary: string | null
          avg_selection_weeks: number | null
          avg_tenure: string | null
          avg_tenure_years: string | null
          benefits: Json | null
          biz_model_deal_size: string | null
          biz_model_new_pct: number | null
          biz_model_note: string | null
          biz_model_types: string[] | null
          bonus_times: number | null
          branch_locations: string[] | null
          brand_color: string | null
          brand_name: string | null
          business_model: string | null
          business_stage: string | null
          canonical_company_id: string | null
          capital_amount_yen: number | null
          capital_notes: string | null
          capital_type: string | null
          careers_url: string | null
          casual_interview_url: string | null
          ceo_message: string | null
          ceo_name: string | null
          childcare_leave_rate: string | null
          company_features: Json | null
          company_stage: string | null
          contracted_at: string | null
          core_time: string | null
          cover_color: string | null
          created_at: string | null
          culture_description: string | null
          culture_keywords: string[] | null
          current_member_count: number
          customer_all_industries: boolean
          customer_cases: Json | null
          description: string | null
          draft_data: Json | null
          employee_count: string | null
          employee_count_as_of: string | null
          employee_count_band: string | null
          engagement_status: Database["public"]["Enums"]["engagement_status_enum"]
          engineer_ratio: string | null
          english_frequency: string | null
          established_at: string | null
          evaluation_cycle: string | null
          evaluation_system: string | null
          female_manager_ratio: number | null
          female_ratio: string | null
          fit_negatives: Json | null
          fit_positives: Json | null
          flex_time: boolean | null
          founded_at: string | null
          founded_year: number | null
          funding_stage: string | null
          funding_total: string | null
          gender_ratio: string | null
          global_employee_count: string | null
          has_book_allowance: boolean | null
          has_health_support: boolean | null
          has_housing_allowance: boolean | null
          has_incentive: boolean | null
          has_internal_transfer: boolean | null
          has_learning_support: boolean | null
          has_meal_allowance: boolean | null
          has_stock_option: boolean | null
          headcount_3y_ago: number | null
          header_image_url: string | null
          headquarters_address: string | null
          hq_country: string | null
          id: string
          incentive_detail: string | null
          industry: string | null
          industry_id: string | null
          is_approved: boolean
          is_foreign: boolean
          is_published: boolean
          is_test: boolean
          jobs_public: boolean
          linkedin_url: string | null
          listed_exchange: string | null
          listing_requested_at: string | null
          listing_status: Database["public"]["Enums"]["listing_status_enum"]
          location: string | null
          logo_gradient: string | null
          logo_letter: string | null
          logo_url: string | null
          main_customers: string[] | null
          main_products: string[] | null
          main_sales_targets: string[] | null
          management_style: string | null
          market_customer_size: string[] | null
          market_deal_days: number | null
          market_decision_maker: string | null
          market_industry_focus: string[] | null
          market_note: string | null
          maternity_leave_female: number | null
          maternity_leave_male: number | null
          mid_career_ratio: number | null
          mission: string | null
          name: string
          name_en: string | null
          nearest_station: string | null
          normalized_name: string | null
          notification_emails: string[] | null
          numbers_updated_at: string | null
          obog_count: number
          office_count: string | null
          office_days_per_week: string | null
          official_language: string | null
          one_on_one_freq: string | null
          opinio_comment: string | null
          org_teams: Json | null
          paid_leave_rate: number | null
          parent_company_country: string | null
          parent_company_name: string | null
          phase: string | null
          prev_career_note: string | null
          published_at: string | null
          reality_disclosure: Json | null
          recruiter_avatar_url: string | null
          recruiter_message: string | null
          recruiter_name: string | null
          recruiter_role: string | null
          remote_rate: number | null
          remote_work_status: string | null
          saas_category_id: string | null
          salary_raise_frequency: string | null
          salary_review_times: number | null
          search_aliases: string | null
          search_key: string | null
          selection_count: number | null
          selection_flow: string[] | null
          serves_consumers: boolean
          show_fit_negatives: boolean
          side_job_ok: boolean | null
          slug: string | null
          sort_order: number | null
          source: string | null
          status: string | null
          suspended_at: string | null
          suspended_by: string | null
          suspended_prev_is_published: boolean | null
          suspended_prev_listing_status:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          suspension_reason: string | null
          tagline: string | null
          target_industry_scope: string | null
          top_down_ratio: number | null
          turnover_rate: string | null
          unsuspend_requested_at: string | null
          updated_at: string | null
          url: string | null
          user_id: string | null
          verified_at: string | null
          why_join: string | null
          withdrawn_at: string | null
          work_time_system: string | null
          workstyle_description: string | null
          x_url: string | null
        }
        Insert: {
          about_markdown?: string | null
          accepting_casual_meetings?: boolean
          annual_hire_count?: string | null
          annual_holiday_days?: number | null
          arr_scale?: string | null
          autonomy_level?: string | null
          availability_days?: string[] | null
          availability_notes?: string | null
          availability_times?: string[] | null
          avg_age?: number | null
          avg_overtime?: number | null
          avg_overtime_hours?: string | null
          avg_salary?: string | null
          avg_selection_weeks?: number | null
          avg_tenure?: string | null
          avg_tenure_years?: string | null
          benefits?: Json | null
          biz_model_deal_size?: string | null
          biz_model_new_pct?: number | null
          biz_model_note?: string | null
          biz_model_types?: string[] | null
          bonus_times?: number | null
          branch_locations?: string[] | null
          brand_color?: string | null
          brand_name?: string | null
          business_model?: string | null
          business_stage?: string | null
          canonical_company_id?: string | null
          capital_amount_yen?: number | null
          capital_notes?: string | null
          capital_type?: string | null
          careers_url?: string | null
          casual_interview_url?: string | null
          ceo_message?: string | null
          ceo_name?: string | null
          childcare_leave_rate?: string | null
          company_features?: Json | null
          company_stage?: string | null
          contracted_at?: string | null
          core_time?: string | null
          cover_color?: string | null
          created_at?: string | null
          culture_description?: string | null
          culture_keywords?: string[] | null
          current_member_count?: number
          customer_all_industries?: boolean
          customer_cases?: Json | null
          description?: string | null
          draft_data?: Json | null
          employee_count?: string | null
          employee_count_as_of?: string | null
          employee_count_band?: string | null
          engagement_status?: Database["public"]["Enums"]["engagement_status_enum"]
          engineer_ratio?: string | null
          english_frequency?: string | null
          established_at?: string | null
          evaluation_cycle?: string | null
          evaluation_system?: string | null
          female_manager_ratio?: number | null
          female_ratio?: string | null
          fit_negatives?: Json | null
          fit_positives?: Json | null
          flex_time?: boolean | null
          founded_at?: string | null
          founded_year?: number | null
          funding_stage?: string | null
          funding_total?: string | null
          gender_ratio?: string | null
          global_employee_count?: string | null
          has_book_allowance?: boolean | null
          has_health_support?: boolean | null
          has_housing_allowance?: boolean | null
          has_incentive?: boolean | null
          has_internal_transfer?: boolean | null
          has_learning_support?: boolean | null
          has_meal_allowance?: boolean | null
          has_stock_option?: boolean | null
          headcount_3y_ago?: number | null
          header_image_url?: string | null
          headquarters_address?: string | null
          hq_country?: string | null
          id?: string
          incentive_detail?: string | null
          industry?: string | null
          industry_id?: string | null
          is_approved?: boolean
          is_foreign?: boolean
          is_published?: boolean
          is_test?: boolean
          jobs_public?: boolean
          linkedin_url?: string | null
          listed_exchange?: string | null
          listing_requested_at?: string | null
          listing_status?: Database["public"]["Enums"]["listing_status_enum"]
          location?: string | null
          logo_gradient?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          main_customers?: string[] | null
          main_products?: string[] | null
          main_sales_targets?: string[] | null
          management_style?: string | null
          market_customer_size?: string[] | null
          market_deal_days?: number | null
          market_decision_maker?: string | null
          market_industry_focus?: string[] | null
          market_note?: string | null
          maternity_leave_female?: number | null
          maternity_leave_male?: number | null
          mid_career_ratio?: number | null
          mission?: string | null
          name: string
          name_en?: string | null
          nearest_station?: string | null
          normalized_name?: string | null
          notification_emails?: string[] | null
          numbers_updated_at?: string | null
          obog_count?: number
          office_count?: string | null
          office_days_per_week?: string | null
          official_language?: string | null
          one_on_one_freq?: string | null
          opinio_comment?: string | null
          org_teams?: Json | null
          paid_leave_rate?: number | null
          parent_company_country?: string | null
          parent_company_name?: string | null
          phase?: string | null
          prev_career_note?: string | null
          published_at?: string | null
          reality_disclosure?: Json | null
          recruiter_avatar_url?: string | null
          recruiter_message?: string | null
          recruiter_name?: string | null
          recruiter_role?: string | null
          remote_rate?: number | null
          remote_work_status?: string | null
          saas_category_id?: string | null
          salary_raise_frequency?: string | null
          salary_review_times?: number | null
          search_aliases?: string | null
          search_key?: string | null
          selection_count?: number | null
          selection_flow?: string[] | null
          serves_consumers?: boolean
          show_fit_negatives?: boolean
          side_job_ok?: boolean | null
          slug?: string | null
          sort_order?: number | null
          source?: string | null
          status?: string | null
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_prev_is_published?: boolean | null
          suspended_prev_listing_status?:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          suspension_reason?: string | null
          tagline?: string | null
          target_industry_scope?: string | null
          top_down_ratio?: number | null
          turnover_rate?: string | null
          unsuspend_requested_at?: string | null
          updated_at?: string | null
          url?: string | null
          user_id?: string | null
          verified_at?: string | null
          why_join?: string | null
          withdrawn_at?: string | null
          work_time_system?: string | null
          workstyle_description?: string | null
          x_url?: string | null
        }
        Update: {
          about_markdown?: string | null
          accepting_casual_meetings?: boolean
          annual_hire_count?: string | null
          annual_holiday_days?: number | null
          arr_scale?: string | null
          autonomy_level?: string | null
          availability_days?: string[] | null
          availability_notes?: string | null
          availability_times?: string[] | null
          avg_age?: number | null
          avg_overtime?: number | null
          avg_overtime_hours?: string | null
          avg_salary?: string | null
          avg_selection_weeks?: number | null
          avg_tenure?: string | null
          avg_tenure_years?: string | null
          benefits?: Json | null
          biz_model_deal_size?: string | null
          biz_model_new_pct?: number | null
          biz_model_note?: string | null
          biz_model_types?: string[] | null
          bonus_times?: number | null
          branch_locations?: string[] | null
          brand_color?: string | null
          brand_name?: string | null
          business_model?: string | null
          business_stage?: string | null
          canonical_company_id?: string | null
          capital_amount_yen?: number | null
          capital_notes?: string | null
          capital_type?: string | null
          careers_url?: string | null
          casual_interview_url?: string | null
          ceo_message?: string | null
          ceo_name?: string | null
          childcare_leave_rate?: string | null
          company_features?: Json | null
          company_stage?: string | null
          contracted_at?: string | null
          core_time?: string | null
          cover_color?: string | null
          created_at?: string | null
          culture_description?: string | null
          culture_keywords?: string[] | null
          current_member_count?: number
          customer_all_industries?: boolean
          customer_cases?: Json | null
          description?: string | null
          draft_data?: Json | null
          employee_count?: string | null
          employee_count_as_of?: string | null
          employee_count_band?: string | null
          engagement_status?: Database["public"]["Enums"]["engagement_status_enum"]
          engineer_ratio?: string | null
          english_frequency?: string | null
          established_at?: string | null
          evaluation_cycle?: string | null
          evaluation_system?: string | null
          female_manager_ratio?: number | null
          female_ratio?: string | null
          fit_negatives?: Json | null
          fit_positives?: Json | null
          flex_time?: boolean | null
          founded_at?: string | null
          founded_year?: number | null
          funding_stage?: string | null
          funding_total?: string | null
          gender_ratio?: string | null
          global_employee_count?: string | null
          has_book_allowance?: boolean | null
          has_health_support?: boolean | null
          has_housing_allowance?: boolean | null
          has_incentive?: boolean | null
          has_internal_transfer?: boolean | null
          has_learning_support?: boolean | null
          has_meal_allowance?: boolean | null
          has_stock_option?: boolean | null
          headcount_3y_ago?: number | null
          header_image_url?: string | null
          headquarters_address?: string | null
          hq_country?: string | null
          id?: string
          incentive_detail?: string | null
          industry?: string | null
          industry_id?: string | null
          is_approved?: boolean
          is_foreign?: boolean
          is_published?: boolean
          is_test?: boolean
          jobs_public?: boolean
          linkedin_url?: string | null
          listed_exchange?: string | null
          listing_requested_at?: string | null
          listing_status?: Database["public"]["Enums"]["listing_status_enum"]
          location?: string | null
          logo_gradient?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          main_customers?: string[] | null
          main_products?: string[] | null
          main_sales_targets?: string[] | null
          management_style?: string | null
          market_customer_size?: string[] | null
          market_deal_days?: number | null
          market_decision_maker?: string | null
          market_industry_focus?: string[] | null
          market_note?: string | null
          maternity_leave_female?: number | null
          maternity_leave_male?: number | null
          mid_career_ratio?: number | null
          mission?: string | null
          name?: string
          name_en?: string | null
          nearest_station?: string | null
          normalized_name?: string | null
          notification_emails?: string[] | null
          numbers_updated_at?: string | null
          obog_count?: number
          office_count?: string | null
          office_days_per_week?: string | null
          official_language?: string | null
          one_on_one_freq?: string | null
          opinio_comment?: string | null
          org_teams?: Json | null
          paid_leave_rate?: number | null
          parent_company_country?: string | null
          parent_company_name?: string | null
          phase?: string | null
          prev_career_note?: string | null
          published_at?: string | null
          reality_disclosure?: Json | null
          recruiter_avatar_url?: string | null
          recruiter_message?: string | null
          recruiter_name?: string | null
          recruiter_role?: string | null
          remote_rate?: number | null
          remote_work_status?: string | null
          saas_category_id?: string | null
          salary_raise_frequency?: string | null
          salary_review_times?: number | null
          search_aliases?: string | null
          search_key?: string | null
          selection_count?: number | null
          selection_flow?: string[] | null
          serves_consumers?: boolean
          show_fit_negatives?: boolean
          side_job_ok?: boolean | null
          slug?: string | null
          sort_order?: number | null
          source?: string | null
          status?: string | null
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_prev_is_published?: boolean | null
          suspended_prev_listing_status?:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          suspension_reason?: string | null
          tagline?: string | null
          target_industry_scope?: string | null
          top_down_ratio?: number | null
          turnover_rate?: string | null
          unsuspend_requested_at?: string | null
          updated_at?: string | null
          url?: string | null
          user_id?: string | null
          verified_at?: string | null
          why_join?: string | null
          withdrawn_at?: string | null
          work_time_system?: string | null
          workstyle_description?: string | null
          x_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_companies_canonical_fkey"
            columns: ["canonical_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_companies_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "ow_industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_companies_saas_category_id_fkey"
            columns: ["saas_category_id"]
            isOneToOne: false
            referencedRelation: "ow_saas_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_companies_suspended_by_fkey"
            columns: ["suspended_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_admins: {
        Row: {
          accepted_at: string | null
          agreed_at: string | null
          agreed_fee_15pct: boolean | null
          agreed_terms_business: boolean | null
          agreed_terms_version: string | null
          company_id: string
          created_at: string
          created_via: string | null
          department: string | null
          hiring_note: string | null
          hiring_updated_at: string | null
          id: string
          invitation_token: string | null
          invited_at: string | null
          invited_by_user_id: string | null
          invited_email: string | null
          is_active: boolean
          is_ambassador: boolean
          is_default: boolean
          is_hiring: boolean
          joined_at: string | null
          permission: string
          role_title: string | null
          scheduling_url: string | null
          user_id: string | null
        }
        Insert: {
          accepted_at?: string | null
          agreed_at?: string | null
          agreed_fee_15pct?: boolean | null
          agreed_terms_business?: boolean | null
          agreed_terms_version?: string | null
          company_id: string
          created_at?: string
          created_via?: string | null
          department?: string | null
          hiring_note?: string | null
          hiring_updated_at?: string | null
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          invited_by_user_id?: string | null
          invited_email?: string | null
          is_active?: boolean
          is_ambassador?: boolean
          is_default?: boolean
          is_hiring?: boolean
          joined_at?: string | null
          permission?: string
          role_title?: string | null
          scheduling_url?: string | null
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          agreed_at?: string | null
          agreed_fee_15pct?: boolean | null
          agreed_terms_business?: boolean | null
          agreed_terms_version?: string | null
          company_id?: string
          created_at?: string
          created_via?: string | null
          department?: string | null
          hiring_note?: string | null
          hiring_updated_at?: string | null
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          invited_by_user_id?: string | null
          invited_email?: string | null
          is_active?: boolean
          is_ambassador?: boolean
          is_default?: boolean
          is_hiring?: boolean
          joined_at?: string | null
          permission?: string
          role_title?: string | null
          scheduling_url?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_admins_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_admins_invited_by_user_id_fkey"
            columns: ["invited_by_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_approaches: {
        Row: {
          accepted_at: string | null
          attribution_recorded: boolean
          body: string | null
          candidate_user_id: string
          company_id: string
          company_seen_at: string | null
          conversation_id: string | null
          created_at: string
          declined_at: string | null
          id: string
          job_id: string | null
          reason: string
          sender_user_id: string | null
          template_id: string | null
        }
        Insert: {
          accepted_at?: string | null
          attribution_recorded?: boolean
          body?: string | null
          candidate_user_id: string
          company_id: string
          company_seen_at?: string | null
          conversation_id?: string | null
          created_at?: string
          declined_at?: string | null
          id?: string
          job_id?: string | null
          reason: string
          sender_user_id?: string | null
          template_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          attribution_recorded?: boolean
          body?: string | null
          candidate_user_id?: string
          company_id?: string
          company_seen_at?: string | null
          conversation_id?: string | null
          created_at?: string
          declined_at?: string | null
          id?: string
          job_id?: string | null
          reason?: string
          sender_user_id?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_approaches_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_approaches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_approaches_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_approaches_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_approaches_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_awards: {
        Row: {
          company_id: string
          created_at: string
          id: string
          issuer: string
          name: string
          sort_order: number
          updated_at: string
          url: string | null
          year: number
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          issuer: string
          name: string
          sort_order?: number
          updated_at?: string
          url?: string | null
          year: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          issuer?: string
          name?: string
          sort_order?: number
          updated_at?: string
          url?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_awards_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_business_domains: {
        Row: {
          company_id: string
          created_at: string
          display_order: number
          domain_id: string
          is_primary: boolean
        }
        Insert: {
          company_id: string
          created_at?: string
          display_order?: number
          domain_id: string
          is_primary?: boolean
        }
        Update: {
          company_id?: string
          created_at?: string
          display_order?: number
          domain_id?: string
          is_primary?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_business_domains_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_business_domains_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "ow_business_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_creations: {
        Row: {
          company_id: string
          created_at: string
          created_by_ow_user_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by_ow_user_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by_ow_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_creations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_creations_created_by_ow_user_id_fkey"
            columns: ["created_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_culture_tags: {
        Row: {
          company_id: string | null
          id: string
          tag_category: string | null
          tag_value: string | null
        }
        Insert: {
          company_id?: string | null
          id?: string
          tag_category?: string | null
          tag_value?: string | null
        }
        Update: {
          company_id?: string | null
          id?: string
          tag_category?: string | null
          tag_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_culture_tags_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_customer_industries: {
        Row: {
          company_id: string
          created_at: string
          industry_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          industry_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          industry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_customer_industries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_customer_industries_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "ow_industries"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_data_sources: {
        Row: {
          company_id: string
          created_at: string
          field: string
          note: string | null
          source_kind: string
          source_url: string | null
          updated_at: string
          verified_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          field: string
          note?: string | null
          source_kind: string
          source_url?: string | null
          updated_at?: string
          verified_at: string
        }
        Update: {
          company_id?: string
          created_at?: string
          field?: string
          note?: string | null
          source_kind?: string
          source_url?: string | null
          updated_at?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_data_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_departments: {
        Row: {
          company_id: string
          created_at: string | null
          deleted_at: string | null
          display_order: number
          id: string
          name: string
          parent_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          deleted_at?: string | null
          display_order?: number
          id?: string
          name: string
          parent_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          deleted_at?: string | null
          display_order?: number
          id?: string
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_departments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "ow_company_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_domain_verifications: {
        Row: {
          company_id: string
          created_at: string
          domain: string
          email: string
          expires_at: string
          id: string
          token: string
          verified_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          domain: string
          email: string
          expires_at: string
          id?: string
          token: string
          verified_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          domain?: string
          email?: string
          expires_at?: string
          id?: string
          token?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_domain_verifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_employee_categories: {
        Row: {
          company_id: string
          created_at: string | null
          custom_name: string | null
          display_order: number
          id: string
          parent_role_id: string | null
          role_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          custom_name?: string | null
          display_order?: number
          id?: string
          parent_role_id?: string | null
          role_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          custom_name?: string | null
          display_order?: number
          id?: string
          parent_role_id?: string | null
          role_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_employee_categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_employee_categories_parent_role_id_fkey"
            columns: ["parent_role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_employee_categories_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_external_links: {
        Row: {
          company_id: string
          created_at: string
          created_by_role: string
          created_by_user_id: string | null
          description: string | null
          id: string
          is_published: boolean
          published_at: string | null
          sort_order: number
          source_name: string | null
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string
          url: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by_role: string
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          published_at?: string | null
          sort_order?: number
          source_name?: string | null
          thumbnail_url?: string | null
          title: string
          type: string
          updated_at?: string
          url: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by_role?: string
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          published_at?: string | null
          sort_order?: number
          source_name?: string | null
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_external_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_follows: {
        Row: {
          company_id: string
          created_at: string
          follower_user_id: string
          id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          follower_user_id: string
          id?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          follower_user_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_follows_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_follows_follower_user_id_fkey"
            columns: ["follower_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_genres: {
        Row: {
          ai_confidence: number | null
          approved_at: string | null
          approved_by: string | null
          company_id: string
          created_at: string
          genre_id: string
          is_ai_suggested: boolean
          is_human_approved: boolean
        }
        Insert: {
          ai_confidence?: number | null
          approved_at?: string | null
          approved_by?: string | null
          company_id: string
          created_at?: string
          genre_id: string
          is_ai_suggested?: boolean
          is_human_approved?: boolean
        }
        Update: {
          ai_confidence?: number | null
          approved_at?: string | null
          approved_by?: string | null
          company_id?: string
          created_at?: string
          genre_id?: string
          is_ai_suggested?: boolean
          is_human_approved?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_genres_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_genres_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_genres_genre_id_fkey"
            columns: ["genre_id"]
            isOneToOne: false
            referencedRelation: "ow_genres"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_hidden_experiences: {
        Row: {
          company_id: string
          experience_id: string
          hidden_at: string
          hidden_by: string | null
          id: string
        }
        Insert: {
          company_id: string
          experience_id: string
          hidden_at?: string
          hidden_by?: string | null
          id?: string
        }
        Update: {
          company_id?: string
          experience_id?: string
          hidden_at?: string
          hidden_by?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_hidden_experiences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_hidden_experiences_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_hidden_experiences_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "ow_company_admins"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_invite_signups: {
        Row: {
          company_id: string
          created_at: string
          ow_user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          ow_user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          ow_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_invite_signups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_invite_signups_ow_user_id_fkey"
            columns: ["ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_job_role_departments: {
        Row: {
          company_id: string
          created_at: string
          department_id: string
          job_role_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          department_id: string
          job_role_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          department_id?: string
          job_role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_job_role_departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_job_role_departments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "ow_company_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_job_role_departments_job_role_id_fkey"
            columns: ["job_role_id"]
            isOneToOne: false
            referencedRelation: "ow_company_job_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_job_roles: {
        Row: {
          company_id: string
          created_at: string
          deleted_at: string | null
          display_order: number
          id: string
          name: string
          parent_id: string | null
          standard_role_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          name: string
          parent_id?: string | null
          standard_role_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          name?: string
          parent_id?: string | null
          standard_role_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_job_roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_job_roles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "ow_company_job_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_job_roles_standard_role_id_fkey"
            columns: ["standard_role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_join_notices: {
        Row: {
          company_id: string
          created_at: string
          notified_at: string | null
          ops_notified_at: string | null
          source: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          notified_at?: string | null
          ops_notified_at?: string | null
          source: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          notified_at?: string | null
          ops_notified_at?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_join_notices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_join_notices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_join_requests: {
        Row: {
          created_at: string
          id: string
          new_company_description: string | null
          new_company_name: string | null
          new_company_url: string | null
          request_message: string | null
          request_type: string
          requested_permission: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_company_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          new_company_description?: string | null
          new_company_name?: string | null
          new_company_url?: string | null
          request_message?: string | null
          request_type: string
          requested_permission?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_company_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          new_company_description?: string | null
          new_company_name?: string | null
          new_company_url?: string | null
          request_message?: string | null
          request_type?: string
          requested_permission?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_company_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_join_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_join_requests_target_company_id_fkey"
            columns: ["target_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_join_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_material_documents: {
        Row: {
          byte_size: number | null
          company_id: string
          created_at: string
          created_by_ow_user_id: string | null
          display_order: number | null
          error_message: string | null
          id: string
          mime_type: string | null
          source_type: string
          source_url: string | null
          status: string
          storage_path: string | null
          title: string
          updated_at: string
        }
        Insert: {
          byte_size?: number | null
          company_id: string
          created_at?: string
          created_by_ow_user_id?: string | null
          display_order?: number | null
          error_message?: string | null
          id?: string
          mime_type?: string | null
          source_type: string
          source_url?: string | null
          status?: string
          storage_path?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          byte_size?: number | null
          company_id?: string
          created_at?: string
          created_by_ow_user_id?: string | null
          display_order?: number | null
          error_message?: string | null
          id?: string
          mime_type?: string | null
          source_type?: string
          source_url?: string | null
          status?: string
          storage_path?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_material_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_material_documents_created_by_ow_user_id_fkey"
            columns: ["created_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_material_items: {
        Row: {
          ai_suggested_visibility: string | null
          category: string
          company_id: string
          confirmed_at: string | null
          confirmed_by_ow_user_id: string | null
          content: string
          created_at: string
          created_by_ow_user_id: string | null
          document_id: string | null
          id: string
          restricted_flag: boolean
          restricted_reason: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          ai_suggested_visibility?: string | null
          category: string
          company_id: string
          confirmed_at?: string | null
          confirmed_by_ow_user_id?: string | null
          content: string
          created_at?: string
          created_by_ow_user_id?: string | null
          document_id?: string | null
          id?: string
          restricted_flag?: boolean
          restricted_reason?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          ai_suggested_visibility?: string | null
          category?: string
          company_id?: string
          confirmed_at?: string | null
          confirmed_by_ow_user_id?: string | null
          content?: string
          created_at?: string
          created_by_ow_user_id?: string | null
          document_id?: string | null
          id?: string
          restricted_flag?: boolean
          restricted_reason?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_material_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_material_items_confirmed_by_ow_user_id_fkey"
            columns: ["confirmed_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_material_items_created_by_ow_user_id_fkey"
            columns: ["created_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_material_items_document_fkey"
            columns: ["document_id", "company_id"]
            isOneToOne: false
            referencedRelation: "ow_company_material_documents"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      ow_company_member_reports: {
        Row: {
          company_id: string
          experience_id: string
          id: string
          note: string | null
          reason: string
          reported_at: string
          reported_by: string | null
          resolution: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        Insert: {
          company_id: string
          experience_id: string
          id?: string
          note?: string | null
          reason: string
          reported_at?: string
          reported_by?: string | null
          resolution?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          company_id?: string
          experience_id?: string
          id?: string
          note?: string | null
          reason?: string
          reported_at?: string
          reported_by?: string | null
          resolution?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_member_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_member_reports_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_member_reports_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "ow_company_admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_member_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_members: {
        Row: {
          approved_at: string | null
          company_id: string
          consent_at: string | null
          created_at: string
          created_via: string | null
          display_consent: boolean
          id: string
          invite_token: string
          invited_at: string | null
          invited_by: string | null
          is_public: boolean
          ops_reviewed_at: string | null
          role_title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          company_id: string
          consent_at?: string | null
          created_at?: string
          created_via?: string | null
          display_consent?: boolean
          id?: string
          invite_token?: string
          invited_at?: string | null
          invited_by?: string | null
          is_public?: boolean
          ops_reviewed_at?: string | null
          role_title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          company_id?: string
          consent_at?: string | null
          created_at?: string
          created_via?: string | null
          display_consent?: boolean
          id?: string
          invite_token?: string
          invited_at?: string | null
          invited_by?: string | null
          is_public?: boolean
          ops_reviewed_at?: string | null
          role_title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_message_email_sends: {
        Row: {
          last_sent_at: string
          recipient_user_id: string
          thread_key: string
        }
        Insert: {
          last_sent_at?: string
          recipient_user_id: string
          thread_key: string
        }
        Update: {
          last_sent_at?: string
          recipient_user_id?: string
          thread_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_message_email_sends_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_milestones: {
        Row: {
          company_id: string
          created_at: string
          event: string
          id: string
          month: number | null
          sort_order: number
          updated_at: string
          year: number
        }
        Insert: {
          company_id: string
          created_at?: string
          event: string
          id?: string
          month?: number | null
          sort_order?: number
          updated_at?: string
          year: number
        }
        Update: {
          company_id?: string
          created_at?: string
          event?: string
          id?: string
          month?: number | null
          sort_order?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_milestones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_office_photos: {
        Row: {
          caption: string | null
          category: string
          company_id: string
          created_at: string
          display_order: number
          id: string
          image_url: string
          is_draft: boolean
          tagged_user_id: string | null
        }
        Insert: {
          caption?: string | null
          category: string
          company_id: string
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          is_draft?: boolean
          tagged_user_id?: string | null
        }
        Update: {
          caption?: string | null
          category?: string
          company_id?: string
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          is_draft?: boolean
          tagged_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_office_photos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_office_photos_tagged_user_id_fkey"
            columns: ["tagged_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_perspectives: {
        Row: {
          author: string | null
          body_markdown: string | null
          company_id: string
          created_at: string
          id: string
          is_featured: boolean
          published_at: string | null
          title: string | null
        }
        Insert: {
          author?: string | null
          body_markdown?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_featured?: boolean
          published_at?: string | null
          title?: string | null
        }
        Update: {
          author?: string | null
          body_markdown?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_featured?: boolean
          published_at?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_perspectives_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_plans: {
        Row: {
          billing_cycle: string
          company_id: string
          created_at: string | null
          ended_at: string | null
          id: string
          monthly_fee: number | null
          plan_type: string
          started_at: string | null
          status: string
        }
        Insert: {
          billing_cycle?: string
          company_id: string
          created_at?: string | null
          ended_at?: string | null
          id?: string
          monthly_fee?: number | null
          plan_type: string
          started_at?: string | null
          status?: string
        }
        Update: {
          billing_cycle?: string
          company_id?: string
          created_at?: string | null
          ended_at?: string | null
          id?: string
          monthly_fee?: number | null
          plan_type?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_post_drafts: {
        Row: {
          body: string
          category: string
          company_id: string
          cover_image_url: string | null
          post_id: string
          title: string
          updated_at: string
          updated_by_ow_user_id: string | null
        }
        Insert: {
          body?: string
          category?: string
          company_id: string
          cover_image_url?: string | null
          post_id: string
          title?: string
          updated_at?: string
          updated_by_ow_user_id?: string | null
        }
        Update: {
          body?: string
          category?: string
          company_id?: string
          cover_image_url?: string | null
          post_id?: string
          title?: string
          updated_at?: string
          updated_by_ow_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_post_drafts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_post_drafts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "ow_company_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_post_drafts_updated_by_ow_user_id_fkey"
            columns: ["updated_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_posts: {
        Row: {
          author_user_id: string | null
          body: string
          category: string
          company_id: string
          cover_image_url: string | null
          created_at: string
          id: string
          is_published: boolean
          published_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author_user_id?: string | null
          body?: string
          category?: string
          company_id: string
          cover_image_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_user_id?: string | null
          body?: string
          category?: string
          company_id?: string
          cover_image_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_posts_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_posts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_proposal_settings: {
        Row: {
          company_id: string
          mode: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          company_id: string
          mode: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          company_id?: string
          mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_proposal_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_proposal_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_reason_rankings: {
        Row: {
          choice_version: number
          company_id: string
          computed_at: string
          period: string
          rank: number
          reason: string
        }
        Insert: {
          choice_version: number
          company_id: string
          computed_at?: string
          period: string
          rank: number
          reason: string
        }
        Update: {
          choice_version?: number
          company_id?: string
          computed_at?: string
          period?: string
          rank?: number
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_reason_rankings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_scout_access: {
        Row: {
          company_id: string
          granted_at: string | null
          granted_by: string | null
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          source: string
          status: string
          updated_at: string
        }
        Insert: {
          company_id: string
          granted_at?: string | null
          granted_by?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          source: string
          status: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          granted_at?: string | null
          granted_by?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_scout_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_scout_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_scout_access_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_segments: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          target: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          target?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          target?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_segments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_slack_sends: {
        Row: {
          company_id: string
          last_sent_at: string
          thread_key: string
        }
        Insert: {
          company_id: string
          last_sent_at?: string
          thread_key: string
        }
        Update: {
          company_id?: string
          last_sent_at?: string
          thread_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_slack_sends_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_slack_settings: {
        Row: {
          company_id: string
          consecutive_failures: number
          include_candidate_name: boolean
          last_error_at: string | null
          last_error_status: number | null
          last_success_at: string | null
          notify_application: boolean
          notify_meeting: boolean
          notify_reply: boolean
          paused_at: string | null
          updated_at: string
          updated_by_ow_user_id: string | null
          webhook_url: string | null
        }
        Insert: {
          company_id: string
          consecutive_failures?: number
          include_candidate_name?: boolean
          last_error_at?: string | null
          last_error_status?: number | null
          last_success_at?: string | null
          notify_application?: boolean
          notify_meeting?: boolean
          notify_reply?: boolean
          paused_at?: string | null
          updated_at?: string
          updated_by_ow_user_id?: string | null
          webhook_url?: string | null
        }
        Update: {
          company_id?: string
          consecutive_failures?: number
          include_candidate_name?: boolean
          last_error_at?: string | null
          last_error_status?: number | null
          last_success_at?: string | null
          notify_application?: boolean
          notify_meeting?: boolean
          notify_reply?: boolean
          paused_at?: string | null
          updated_at?: string
          updated_by_ow_user_id?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_slack_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_slack_settings_updated_by_ow_user_id_fkey"
            columns: ["updated_by_ow_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_company_tools: {
        Row: {
          company_id: string
          created_at: string
          id: string
          note: string | null
          sort_order: number
          tool_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          note?: string | null
          sort_order?: number
          tool_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          note?: string | null
          sort_order?: number
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_company_tools_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_company_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "ow_tool_masters"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_contact_logs: {
        Row: {
          action_type: string
          actor_user_id: string | null
          candidate_user_id: string | null
          company_id: string | null
          created_at: string
          id: string
          job_id: string | null
          metadata: Json | null
        }
        Insert: {
          action_type: string
          actor_user_id?: string | null
          candidate_user_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          job_id?: string | null
          metadata?: Json | null
        }
        Update: {
          action_type?: string
          actor_user_id?: string | null
          candidate_user_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          job_id?: string | null
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_contact_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_contact_submissions: {
        Row: {
          action_type: string
          created_at: string
          email: string
          id: string
          ip: string | null
          message: string | null
          metadata: Json | null
          name: string
          service: string | null
          situation: string | null
        }
        Insert: {
          action_type: string
          created_at?: string
          email: string
          id?: string
          ip?: string | null
          message?: string | null
          metadata?: Json | null
          name: string
          service?: string | null
          situation?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          email?: string
          id?: string
          ip?: string | null
          message?: string | null
          metadata?: Json | null
          name?: string
          service?: string | null
          situation?: string | null
        }
        Relationships: []
      }
      ow_conversation_messages: {
        Row: {
          ask_company_id: string | null
          ask_format: string | null
          ask_topic: string | null
          body: string
          conversation_id: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          kind: string
          payload: Json | null
          sender_participant_id: string | null
          sent_at: string
        }
        Insert: {
          ask_company_id?: string | null
          ask_format?: string | null
          ask_topic?: string | null
          body: string
          conversation_id: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          kind?: string
          payload?: Json | null
          sender_participant_id?: string | null
          sent_at?: string
        }
        Update: {
          ask_company_id?: string | null
          ask_format?: string | null
          ask_topic?: string | null
          body?: string
          conversation_id?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          kind?: string
          payload?: Json | null
          sender_participant_id?: string | null
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_conversation_messages_ask_company_id_fkey"
            columns: ["ask_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversation_messages_sender_participant_id_fkey"
            columns: ["sender_participant_id"]
            isOneToOne: false
            referencedRelation: "ow_conversation_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_conversation_participants: {
        Row: {
          conversation_id: string
          id: string
          joined_at: string
          last_read_at: string | null
          left_at: string | null
          role: string
          user_id: string | null
        }
        Insert: {
          conversation_id: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          left_at?: string | null
          role: string
          user_id?: string | null
        }
        Update: {
          conversation_id?: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          left_at?: string | null
          role?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_conversations: {
        Row: {
          candidate_user_id: string
          company_id: string | null
          created_at: string
          id: string
          kind: string
          last_message_at: string | null
          partner_user_id: string | null
          request_company_id: string | null
          request_format: string | null
          request_status: string | null
          request_topic: string | null
          requested_at: string | null
          responded_at: string | null
          stage: string
          status: string
        }
        Insert: {
          candidate_user_id: string
          company_id?: string | null
          created_at?: string
          id?: string
          kind: string
          last_message_at?: string | null
          partner_user_id?: string | null
          request_company_id?: string | null
          request_format?: string | null
          request_status?: string | null
          request_topic?: string | null
          requested_at?: string | null
          responded_at?: string | null
          stage?: string
          status?: string
        }
        Update: {
          candidate_user_id?: string
          company_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string | null
          partner_user_id?: string | null
          request_company_id?: string | null
          request_format?: string | null
          request_status?: string | null
          request_topic?: string | null
          requested_at?: string | null
          responded_at?: string | null
          stage?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_conversations_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversations_partner_user_id_fkey"
            columns: ["partner_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_conversations_request_company_id_fkey"
            columns: ["request_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_expectations: {
        Row: {
          created_at: string
          experience_id: string
          is_primary: boolean
          rating: number | null
          reason: string
        }
        Insert: {
          created_at?: string
          experience_id: string
          is_primary?: boolean
          rating?: number | null
          reason: string
        }
        Update: {
          created_at?: string
          experience_id?: string
          is_primary?: boolean
          rating?: number | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_expectations_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_gap_shifts: {
        Row: {
          axis: string
          created_at: string
          experience_id: string
          value: number
        }
        Insert: {
          axis: string
          created_at?: string
          experience_id: string
          value: number
        }
        Update: {
          axis?: string
          created_at?: string
          experience_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_gap_shifts_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_gaps: {
        Row: {
          axis: string
          created_at: string
          experience_id: string
          id: string
          rating: string
          updated_at: string
        }
        Insert: {
          axis: string
          created_at?: string
          experience_id: string
          id?: string
          rating: string
          updated_at?: string
        }
        Update: {
          axis?: string
          created_at?: string
          experience_id?: string
          id?: string
          rating?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_gaps_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_leave_reasons: {
        Row: {
          created_at: string
          experience_id: string
          reason: string
        }
        Insert: {
          created_at?: string
          experience_id: string
          reason: string
        }
        Update: {
          created_at?: string
          experience_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_leave_reasons_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_notes: {
        Row: {
          body: string
          created_at: string
          display_consent: boolean
          display_consent_version: number | null
          display_consented_at: string | null
          experience_id: string
          prompt: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          display_consent?: boolean
          display_consent_version?: number | null
          display_consented_at?: string | null
          experience_id: string
          prompt?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          display_consent?: boolean
          display_consent_version?: number | null
          display_consented_at?: string | null
          experience_id?: string
          prompt?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_notes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experience_notes_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_reviews: {
        Row: {
          answered_at: string | null
          created_at: string
          experience_id: string
          fit_score: number | null
          reason_version: number
          updated_at: string
        }
        Insert: {
          answered_at?: string | null
          created_at?: string
          experience_id: string
          fit_score?: number | null
          reason_version: number
          updated_at?: string
        }
        Update: {
          answered_at?: string | null
          created_at?: string
          experience_id?: string
          fit_score?: number | null
          reason_version?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_reviews_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_roles: {
        Row: {
          experience_id: string
          is_primary: boolean
          role_id: string
        }
        Insert: {
          experience_id: string
          is_primary?: boolean
          role_id: string
        }
        Update: {
          experience_id?: string
          is_primary?: boolean
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_roles_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experience_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_salaries: {
        Row: {
          amount_man: number
          created_at: string
          experience_id: string
          updated_at: string
        }
        Insert: {
          amount_man: number
          created_at?: string
          experience_id: string
          updated_at?: string
        }
        Update: {
          amount_man?: number
          created_at?: string
          experience_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_salaries_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experience_stories: {
        Row: {
          created_at: string
          description: string | null
          experience_id: string
          id: string
          image_url: string | null
          link_url: string | null
          og_image_url: string | null
          og_title: string | null
          period_end: string | null
          period_start: string | null
          section_id: string | null
          sort_order: number
          title: string | null
          type: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          experience_id: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          og_image_url?: string | null
          og_title?: string | null
          period_end?: string | null
          period_start?: string | null
          section_id?: string | null
          sort_order: number
          title?: string | null
          type: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          experience_id?: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          og_image_url?: string | null
          og_title?: string | null
          period_end?: string | null
          period_start?: string | null
          section_id?: string | null
          sort_order?: number
          title?: string | null
          type?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_experience_stories_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experience_stories_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "ow_story_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_experiences: {
        Row: {
          company_anonymized: string | null
          company_id: string | null
          company_text: string | null
          created_at: string
          department: string | null
          department_id: string | null
          description: string | null
          display_order: number
          employment_type: string | null
          ended_at: string | null
          exit_reason: string | null
          id: string
          is_current: boolean
          join_reason: string | null
          join_reason_primary: string | null
          join_reasons: string[] | null
          learnings: string | null
          leave_reasons: string[] | null
          prefecture: string | null
          rank: string | null
          rank_title: string | null
          remote_work_status: string | null
          role_category_id: string
          role_title: string | null
          salary_base: number | null
          salary_bonus: number | null
          salary_man: number | null
          salary_stock: number | null
          secondment_company_id: string | null
          secondment_company_text: string | null
          started_at: string
          turning_point: string | null
          updated_at: string
          user_id: string
          visibility_company: string
          visibility_company_profile: string
          visibility_reason: boolean
          visibility_salary: boolean
        }
        Insert: {
          company_anonymized?: string | null
          company_id?: string | null
          company_text?: string | null
          created_at?: string
          department?: string | null
          department_id?: string | null
          description?: string | null
          display_order?: number
          employment_type?: string | null
          ended_at?: string | null
          exit_reason?: string | null
          id?: string
          is_current?: boolean
          join_reason?: string | null
          join_reason_primary?: string | null
          join_reasons?: string[] | null
          learnings?: string | null
          leave_reasons?: string[] | null
          prefecture?: string | null
          rank?: string | null
          rank_title?: string | null
          remote_work_status?: string | null
          role_category_id: string
          role_title?: string | null
          salary_base?: number | null
          salary_bonus?: number | null
          salary_man?: number | null
          salary_stock?: number | null
          secondment_company_id?: string | null
          secondment_company_text?: string | null
          started_at: string
          turning_point?: string | null
          updated_at?: string
          user_id: string
          visibility_company?: string
          visibility_company_profile?: string
          visibility_reason?: boolean
          visibility_salary?: boolean
        }
        Update: {
          company_anonymized?: string | null
          company_id?: string | null
          company_text?: string | null
          created_at?: string
          department?: string | null
          department_id?: string | null
          description?: string | null
          display_order?: number
          employment_type?: string | null
          ended_at?: string | null
          exit_reason?: string | null
          id?: string
          is_current?: boolean
          join_reason?: string | null
          join_reason_primary?: string | null
          join_reasons?: string[] | null
          learnings?: string | null
          leave_reasons?: string[] | null
          prefecture?: string | null
          rank?: string | null
          rank_title?: string | null
          remote_work_status?: string | null
          role_category_id?: string
          role_title?: string | null
          salary_base?: number | null
          salary_bonus?: number | null
          salary_man?: number | null
          salary_stock?: number | null
          secondment_company_id?: string | null
          secondment_company_text?: string | null
          started_at?: string
          turning_point?: string | null
          updated_at?: string
          user_id?: string
          visibility_company?: string
          visibility_company_profile?: string
          visibility_reason?: boolean
          visibility_salary?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ow_experiences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experiences_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "ow_company_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experiences_role_category_id_fkey"
            columns: ["role_category_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experiences_secondment_company_id_fkey"
            columns: ["secondment_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_experiences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_favorites: {
        Row: {
          created_at: string | null
          id: string
          target_id: string
          target_type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          target_id: string
          target_type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          target_id?: string
          target_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ow_featured_consultants: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          consent_confirmed_at: string | null
          consent_method: string | null
          created_at: string
          display_order: number
          id: string
          is_listed: boolean
          message: string | null
          stop_reason: string | null
          stopped_at: string | null
          stopped_by: string | null
          talk_tags: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          consent_confirmed_at?: string | null
          consent_method?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_listed?: boolean
          message?: string | null
          stop_reason?: string | null
          stopped_at?: string | null
          stopped_by?: string | null
          talk_tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          consent_confirmed_at?: string | null
          consent_method?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_listed?: boolean
          message?: string | null
          stop_reason?: string | null
          stopped_at?: string | null
          stopped_by?: string | null
          talk_tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_featured_consultants_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_featured_consultants_stopped_by_fkey"
            columns: ["stopped_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_featured_consultants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_fit_axis_answers: {
        Row: {
          axes_version: number
          axis_key: string
          source: string
          updated_at: string
          user_id: string
          value: number | null
        }
        Insert: {
          axes_version: number
          axis_key: string
          source: string
          updated_at?: string
          user_id: string
          value?: number | null
        }
        Update: {
          axes_version?: number
          axis_key?: string
          source?: string
          updated_at?: string
          user_id?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_fit_axis_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_for_you_reactions: {
        Row: {
          company_id: string
          consent_version: string | null
          conversation_id: string | null
          created_at: string
          delivered_at: string | null
          interest_note: string | null
          interest_source: string | null
          interest_status: string | null
          interested_at: string | null
          no_reply_notified_at: string | null
          ops_notified_at: string | null
          rank_at: number | null
          reaction: string
          reask_notified_at: string | null
          reason: string | null
          signals: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          consent_version?: string | null
          conversation_id?: string | null
          created_at?: string
          delivered_at?: string | null
          interest_note?: string | null
          interest_source?: string | null
          interest_status?: string | null
          interested_at?: string | null
          no_reply_notified_at?: string | null
          ops_notified_at?: string | null
          rank_at?: number | null
          reaction: string
          reask_notified_at?: string | null
          reason?: string | null
          signals?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          consent_version?: string | null
          conversation_id?: string | null
          created_at?: string
          delivered_at?: string | null
          interest_note?: string | null
          interest_source?: string | null
          interest_status?: string | null
          interested_at?: string | null
          no_reply_notified_at?: string | null
          ops_notified_at?: string | null
          rank_at?: number | null
          reaction?: string
          reask_notified_at?: string | null
          reason?: string | null
          signals?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_for_you_reactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_for_you_reactions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_for_you_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_genres: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      ow_industries: {
        Row: {
          aliases: string[]
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          requires_business_domain: boolean
          retired_at: string | null
          slug: string
          successor_id: string | null
        }
        Insert: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          requires_business_domain?: boolean
          retired_at?: string | null
          slug: string
          successor_id?: string | null
        }
        Update: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          requires_business_domain?: boolean
          retired_at?: string | null
          slug?: string
          successor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_industries_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "ow_industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_industries_successor_id_fkey"
            columns: ["successor_id"]
            isOneToOne: false
            referencedRelation: "ow_industries"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_invoices: {
        Row: {
          amount: number
          company_id: string
          created_at: string | null
          id: string
          invoice_date: string
          notes: string | null
          related_candidate_id: string | null
          related_job_id: string | null
          status: string
        }
        Insert: {
          amount: number
          company_id: string
          created_at?: string | null
          id?: string
          invoice_date: string
          notes?: string | null
          related_candidate_id?: string | null
          related_job_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string | null
          id?: string
          invoice_date?: string
          notes?: string | null
          related_candidate_id?: string | null
          related_job_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_invoices_related_job_id_fkey"
            columns: ["related_job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_invoices_tenant_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_applications: {
        Row: {
          agency_id: string | null
          agent_company: string | null
          billing_note: string | null
          billing_status: string
          conversation_id: string | null
          created_at: string | null
          email: string
          external_email: string | null
          external_name: string | null
          hired_confirmed_at: string | null
          hired_salary: number | null
          id: string
          invoiced_at: string | null
          job_id: string
          memo: string | null
          message: string | null
          name: string
          paid_at: string | null
          phone: string | null
          pipeline_stage_id: string | null
          resume_url: string | null
          source: string
          status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          agency_id?: string | null
          agent_company?: string | null
          billing_note?: string | null
          billing_status?: string
          conversation_id?: string | null
          created_at?: string | null
          email: string
          external_email?: string | null
          external_name?: string | null
          hired_confirmed_at?: string | null
          hired_salary?: number | null
          id?: string
          invoiced_at?: string | null
          job_id: string
          memo?: string | null
          message?: string | null
          name: string
          paid_at?: string | null
          phone?: string | null
          pipeline_stage_id?: string | null
          resume_url?: string | null
          source?: string
          status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          agency_id?: string | null
          agent_company?: string | null
          billing_note?: string | null
          billing_status?: string
          conversation_id?: string | null
          created_at?: string | null
          email?: string
          external_email?: string | null
          external_name?: string | null
          hired_confirmed_at?: string | null
          hired_salary?: number | null
          id?: string
          invoiced_at?: string | null
          job_id?: string
          memo?: string | null
          message?: string | null
          name?: string
          paid_at?: string | null
          phone?: string | null
          pipeline_stage_id?: string | null
          resume_url?: string | null
          source?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_applications_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "ow_agent_agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_applications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_applications_pipeline_stage_id_fkey"
            columns: ["pipeline_stage_id"]
            isOneToOne: false
            referencedRelation: "ow_pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_assignees: {
        Row: {
          assigned_at: string
          id: string
          job_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          id?: string
          job_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          id?: string
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_assignees_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_assignees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_favorites: {
        Row: {
          created_at: string | null
          id: string
          job_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          job_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_favorites_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_hiring_managers: {
        Row: {
          created_at: string
          created_by: string | null
          job_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          job_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_hiring_managers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_hiring_managers_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_hiring_managers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_internal_notes: {
        Row: {
          body: string
          company_id: string
          job_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body: string
          company_id: string
          job_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          company_id?: string
          job_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_internal_notes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_internal_notes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_internal_notes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_matching_tags: {
        Row: {
          id: string
          job_id: string | null
          tag_category: string | null
          tag_value: string | null
        }
        Insert: {
          id?: string
          job_id?: string | null
          tag_category?: string | null
          tag_value?: string | null
        }
        Update: {
          id?: string
          job_id?: string | null
          tag_category?: string | null
          tag_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_matching_tags_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_requirements: {
        Row: {
          content: string | null
          display_order: number | null
          id: string
          job_id: string | null
          requirement_type: string | null
        }
        Insert: {
          content?: string | null
          display_order?: number | null
          id?: string
          job_id?: string | null
          requirement_type?: string | null
        }
        Update: {
          content?: string | null
          display_order?: number | null
          id?: string
          job_id?: string | null
          requirement_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_requirements_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_job_roles: {
        Row: {
          is_primary: boolean
          job_id: string
          role_id: string
        }
        Insert: {
          is_primary?: boolean
          job_id: string
          role_id: string
        }
        Update: {
          is_primary?: boolean
          job_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_job_roles_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_job_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_jobs: {
        Row: {
          appeal: string | null
          avg_overtime: string | null
          benefits: string | null
          break_time: string | null
          business_model: string | null
          catch_copy: string | null
          company_id: string | null
          company_job_role_id: string | null
          company_suspended: boolean
          contract_period: string | null
          contract_period_detail: string | null
          contract_renewal: string | null
          contract_renewal_limit: string | null
          created_at: string | null
          culture_fit: string | null
          department: string | null
          department_id: string | null
          description: string | null
          description_markdown: string | null
          duties_change_note: string | null
          duties_change_scope: string | null
          employment_type: string | null
          expires_at: string | null
          first_90_days: string | null
          fit_negatives: Json | null
          fit_positives: Json | null
          fixed_overtime: string | null
          fixed_overtime_hours: number | null
          fixed_overtime_pay: number | null
          gradient_preset: string | null
          holidays: string | null
          id: string
          incentive_note: string | null
          is_test: boolean
          job_category: string | null
          location: string | null
          main_image_url: string | null
          message_to_candidates: string | null
          negatives: string[] | null
          one_liner: string | null
          ote_max: number | null
          ote_min: number | null
          overtime: string | null
          position_level: string | null
          positives: string[] | null
          preferred: string | null
          preferred_skills: string[] | null
          probation_period: string | null
          published_at: string | null
          rejection_date: string | null
          rejection_reason: string | null
          rejection_reviewer: string | null
          remote_work_status: string | null
          required_experience_years: number | null
          required_skills: string[] | null
          requirements: string | null
          role_category_id: string | null
          salary_max: number | null
          salary_min: number | null
          salary_negotiable: boolean
          salary_note: string | null
          sales_hunter_farmer: string | null
          sales_segment: string[] | null
          selection_duration: string | null
          selection_flow: string[] | null
          selection_process: Json | null
          selection_steps: string[] | null
          slug: string | null
          smoking_measure: string | null
          smoking_note: string | null
          social_insurance: string[] | null
          source_url: string | null
          source_verified_at: string | null
          start_date_preference: string | null
          status: string | null
          stopped_at: string | null
          stopped_by: string | null
          stopped_reason: string | null
          submitted_at: string | null
          team_composition: string | null
          tech_stack: string[]
          title: string
          trial_period: string | null
          updated_at: string | null
          urgency: string
          what_youll_do_intro: string | null
          who_we_want_intro: string | null
          why_hire: string | null
          why_we_exist: string | null
          work_hours: string | null
          work_style: string | null
          workplace_change_note: string | null
          workplace_change_scope: string | null
        }
        Insert: {
          appeal?: string | null
          avg_overtime?: string | null
          benefits?: string | null
          break_time?: string | null
          business_model?: string | null
          catch_copy?: string | null
          company_id?: string | null
          company_job_role_id?: string | null
          company_suspended?: boolean
          contract_period?: string | null
          contract_period_detail?: string | null
          contract_renewal?: string | null
          contract_renewal_limit?: string | null
          created_at?: string | null
          culture_fit?: string | null
          department?: string | null
          department_id?: string | null
          description?: string | null
          description_markdown?: string | null
          duties_change_note?: string | null
          duties_change_scope?: string | null
          employment_type?: string | null
          expires_at?: string | null
          first_90_days?: string | null
          fit_negatives?: Json | null
          fit_positives?: Json | null
          fixed_overtime?: string | null
          fixed_overtime_hours?: number | null
          fixed_overtime_pay?: number | null
          gradient_preset?: string | null
          holidays?: string | null
          id?: string
          incentive_note?: string | null
          is_test?: boolean
          job_category?: string | null
          location?: string | null
          main_image_url?: string | null
          message_to_candidates?: string | null
          negatives?: string[] | null
          one_liner?: string | null
          ote_max?: number | null
          ote_min?: number | null
          overtime?: string | null
          position_level?: string | null
          positives?: string[] | null
          preferred?: string | null
          preferred_skills?: string[] | null
          probation_period?: string | null
          published_at?: string | null
          rejection_date?: string | null
          rejection_reason?: string | null
          rejection_reviewer?: string | null
          remote_work_status?: string | null
          required_experience_years?: number | null
          required_skills?: string[] | null
          requirements?: string | null
          role_category_id?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_negotiable?: boolean
          salary_note?: string | null
          sales_hunter_farmer?: string | null
          sales_segment?: string[] | null
          selection_duration?: string | null
          selection_flow?: string[] | null
          selection_process?: Json | null
          selection_steps?: string[] | null
          slug?: string | null
          smoking_measure?: string | null
          smoking_note?: string | null
          social_insurance?: string[] | null
          source_url?: string | null
          source_verified_at?: string | null
          start_date_preference?: string | null
          status?: string | null
          stopped_at?: string | null
          stopped_by?: string | null
          stopped_reason?: string | null
          submitted_at?: string | null
          team_composition?: string | null
          tech_stack?: string[]
          title: string
          trial_period?: string | null
          updated_at?: string | null
          urgency?: string
          what_youll_do_intro?: string | null
          who_we_want_intro?: string | null
          why_hire?: string | null
          why_we_exist?: string | null
          work_hours?: string | null
          work_style?: string | null
          workplace_change_note?: string | null
          workplace_change_scope?: string | null
        }
        Update: {
          appeal?: string | null
          avg_overtime?: string | null
          benefits?: string | null
          break_time?: string | null
          business_model?: string | null
          catch_copy?: string | null
          company_id?: string | null
          company_job_role_id?: string | null
          company_suspended?: boolean
          contract_period?: string | null
          contract_period_detail?: string | null
          contract_renewal?: string | null
          contract_renewal_limit?: string | null
          created_at?: string | null
          culture_fit?: string | null
          department?: string | null
          department_id?: string | null
          description?: string | null
          description_markdown?: string | null
          duties_change_note?: string | null
          duties_change_scope?: string | null
          employment_type?: string | null
          expires_at?: string | null
          first_90_days?: string | null
          fit_negatives?: Json | null
          fit_positives?: Json | null
          fixed_overtime?: string | null
          fixed_overtime_hours?: number | null
          fixed_overtime_pay?: number | null
          gradient_preset?: string | null
          holidays?: string | null
          id?: string
          incentive_note?: string | null
          is_test?: boolean
          job_category?: string | null
          location?: string | null
          main_image_url?: string | null
          message_to_candidates?: string | null
          negatives?: string[] | null
          one_liner?: string | null
          ote_max?: number | null
          ote_min?: number | null
          overtime?: string | null
          position_level?: string | null
          positives?: string[] | null
          preferred?: string | null
          preferred_skills?: string[] | null
          probation_period?: string | null
          published_at?: string | null
          rejection_date?: string | null
          rejection_reason?: string | null
          rejection_reviewer?: string | null
          remote_work_status?: string | null
          required_experience_years?: number | null
          required_skills?: string[] | null
          requirements?: string | null
          role_category_id?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_negotiable?: boolean
          salary_note?: string | null
          sales_hunter_farmer?: string | null
          sales_segment?: string[] | null
          selection_duration?: string | null
          selection_flow?: string[] | null
          selection_process?: Json | null
          selection_steps?: string[] | null
          slug?: string | null
          smoking_measure?: string | null
          smoking_note?: string | null
          social_insurance?: string[] | null
          source_url?: string | null
          source_verified_at?: string | null
          start_date_preference?: string | null
          status?: string | null
          stopped_at?: string | null
          stopped_by?: string | null
          stopped_reason?: string | null
          submitted_at?: string | null
          team_composition?: string | null
          tech_stack?: string[]
          title?: string
          trial_period?: string | null
          updated_at?: string | null
          urgency?: string
          what_youll_do_intro?: string | null
          who_we_want_intro?: string | null
          why_hire?: string | null
          why_we_exist?: string | null
          work_hours?: string | null
          work_style?: string | null
          workplace_change_note?: string | null
          workplace_change_scope?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_jobs_company_job_role_id_fkey"
            columns: ["company_job_role_id"]
            isOneToOne: false
            referencedRelation: "ow_company_job_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_jobs_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "ow_company_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_jobs_role_category_id_fkey"
            columns: ["role_category_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_jobs_stopped_by_fkey"
            columns: ["stopped_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_join_checkin_axes: {
        Row: {
          axis_key: string
          checkpoint: string
          created_at: string
          experience_id: string
          value: number
        }
        Insert: {
          axis_key: string
          checkpoint: string
          created_at?: string
          experience_id: string
          value: number
        }
        Update: {
          axis_key?: string
          checkpoint?: string
          created_at?: string
          experience_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_join_checkin_axes_axis_key_fkey"
            columns: ["axis_key"]
            isOneToOne: false
            referencedRelation: "ow_review_axes"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "ow_join_checkin_axes_experience_id_checkpoint_fkey"
            columns: ["experience_id", "checkpoint"]
            isOneToOne: false
            referencedRelation: "ow_join_checkins"
            referencedColumns: ["experience_id", "checkpoint"]
          },
        ]
      }
      ow_join_checkins: {
        Row: {
          answered_at: string | null
          checkpoint: string
          created_at: string
          customer: string | null
          experience_id: string
          fit_score: number | null
          gap_culture: number | null
          gap_growth: number | null
          gap_job: number | null
          gap_pay: number | null
          skipped_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          answered_at?: string | null
          checkpoint: string
          created_at?: string
          customer?: string | null
          experience_id: string
          fit_score?: number | null
          gap_culture?: number | null
          gap_growth?: number | null
          gap_job?: number | null
          gap_pay?: number | null
          skipped_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answered_at?: string | null
          checkpoint?: string
          created_at?: string
          customer?: string | null
          experience_id?: string
          fit_score?: number | null
          gap_culture?: number | null
          gap_growth?: number | null
          gap_job?: number | null
          gap_pay?: number | null
          skipped_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_join_checkins_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_join_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_join_decisions: {
        Row: {
          answered_at: string | null
          choice_version: number
          created_at: string
          experience_id: string
          reasons: string[] | null
          reshown_at: string | null
          skipped_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          answered_at?: string | null
          choice_version?: number
          created_at?: string
          experience_id: string
          reasons?: string[] | null
          reshown_at?: string | null
          skipped_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answered_at?: string | null
          choice_version?: number
          created_at?: string
          experience_id?: string
          reasons?: string[] | null
          reshown_at?: string | null
          skipped_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_join_decisions_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_join_decisions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_languages: {
        Row: {
          aliases: string[]
          created_at: string
          id: string
          is_active: boolean
          iso_639_1: string | null
          label: string
          sort_order: number
        }
        Insert: {
          aliases?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          iso_639_1?: string | null
          label: string
          sort_order?: number
        }
        Update: {
          aliases?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          iso_639_1?: string | null
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      ow_manager_match_handovers: {
        Row: {
          from_user_id: string | null
          handed_over_at: string
          handed_over_by: string | null
          id: string
          match_id: string
          to_user_id: string | null
        }
        Insert: {
          from_user_id?: string | null
          handed_over_at?: string
          handed_over_by?: string | null
          id?: string
          match_id: string
          to_user_id?: string | null
        }
        Update: {
          from_user_id?: string | null
          handed_over_at?: string
          handed_over_by?: string | null
          id?: string
          match_id?: string
          to_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_manager_match_handovers_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_match_handovers_handed_over_by_fkey"
            columns: ["handed_over_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_match_handovers_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "ow_manager_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_match_handovers_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_manager_matches: {
        Row: {
          candidate_user_id: string
          company_id: string
          conversation_id: string | null
          created_at: string
          created_by: string | null
          id: string
          job_id: string | null
          manager_user_id: string | null
          matched_at: string
          memo: string | null
          met_on: string | null
          result: string | null
          self_declared: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          candidate_user_id: string
          company_id: string
          conversation_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          job_id?: string | null
          manager_user_id?: string | null
          matched_at?: string
          memo?: string | null
          met_on?: string | null
          result?: string | null
          self_declared?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          candidate_user_id?: string
          company_id?: string
          conversation_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          job_id?: string | null
          manager_user_id?: string | null
          matched_at?: string
          memo?: string | null
          met_on?: string | null
          result?: string | null
          self_declared?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_manager_matches_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_manager_user_id_fkey"
            columns: ["manager_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_manager_matches_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_match_scores: {
        Row: {
          career_score: number | null
          company_id: string
          created_at: string | null
          culture_score: number | null
          id: string
          match_reasons: string[] | null
          overall_score: number | null
          skill_score: number | null
          updated_at: string | null
          user_id: string
          workstyle_score: number | null
        }
        Insert: {
          career_score?: number | null
          company_id: string
          created_at?: string | null
          culture_score?: number | null
          id?: string
          match_reasons?: string[] | null
          overall_score?: number | null
          skill_score?: number | null
          updated_at?: string | null
          user_id: string
          workstyle_score?: number | null
        }
        Update: {
          career_score?: number | null
          company_id?: string
          created_at?: string | null
          culture_score?: number | null
          id?: string
          match_reasons?: string[] | null
          overall_score?: number | null
          skill_score?: number | null
          updated_at?: string | null
          user_id?: string
          workstyle_score?: number | null
        }
        Relationships: []
      }
      ow_matches: {
        Row: {
          company_id: string
          created_at: string
          id: string
          job_id: string | null
          match_reasons: string[] | null
          match_score: number | null
          user_id: string
          viewed_by_company: boolean
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          job_id?: string | null
          match_reasons?: string[] | null
          match_score?: number | null
          user_id: string
          viewed_by_company?: boolean
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          job_id?: string | null
          match_reasons?: string[] | null
          match_score?: number | null
          user_id?: string
          viewed_by_company?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ow_matches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_matches_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_matches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_meeting_feedbacks: {
        Row: {
          comment: string | null
          created_at: string
          helpful_tags: string[] | null
          id: string
          meeting_id: string
          rating: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          helpful_tags?: string[] | null
          id?: string
          meeting_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          helpful_tags?: string[] | null
          id?: string
          meeting_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: []
      }
      ow_meetings: {
        Row: {
          attendees: string[]
          canceled_at: string | null
          canceled_by: string | null
          candidate_user_id: string
          company_id: string
          conversation_id: string
          created_at: string
          created_by: string | null
          duration_minutes: number
          format: string
          id: string
          slots_message_id: string | null
          source: string
          starts_at: string
          status: string
        }
        Insert: {
          attendees?: string[]
          canceled_at?: string | null
          canceled_by?: string | null
          candidate_user_id: string
          company_id: string
          conversation_id: string
          created_at?: string
          created_by?: string | null
          duration_minutes: number
          format: string
          id?: string
          slots_message_id?: string | null
          source: string
          starts_at: string
          status?: string
        }
        Update: {
          attendees?: string[]
          canceled_at?: string | null
          canceled_by?: string | null
          candidate_user_id?: string
          company_id?: string
          conversation_id?: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          format?: string
          id?: string
          slots_message_id?: string | null
          source?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_meetings_canceled_by_fkey"
            columns: ["canceled_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_meetings_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_meetings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_meetings_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_meetings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_meetings_slots_message_id_fkey"
            columns: ["slots_message_id"]
            isOneToOne: false
            referencedRelation: "ow_conversation_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_message_reads: {
        Row: {
          message_id: string
          participant_id: string
          read_at: string
        }
        Insert: {
          message_id: string
          participant_id: string
          read_at?: string
        }
        Update: {
          message_id?: string
          participant_id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ow_conversation_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_message_reads_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "ow_conversation_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_message_reports: {
        Row: {
          approach_id: string | null
          conversation_id: string | null
          created_at: string
          id: string
          message_snapshot: string | null
          note: string | null
          reported_company_id: string | null
          reported_user_id: string | null
          reporter_user_id: string
          resolved_at: string | null
        }
        Insert: {
          approach_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          message_snapshot?: string | null
          note?: string | null
          reported_company_id?: string | null
          reported_user_id?: string | null
          reporter_user_id: string
          resolved_at?: string | null
        }
        Update: {
          approach_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          message_snapshot?: string | null
          note?: string | null
          reported_company_id?: string | null
          reported_user_id?: string | null
          reporter_user_id?: string
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_message_reports_approach_id_fkey"
            columns: ["approach_id"]
            isOneToOne: false
            referencedRelation: "ow_company_approaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_message_reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_message_reports_reported_company_id_fkey"
            columns: ["reported_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_message_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_message_reports_reporter_user_id_fkey"
            columns: ["reporter_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_message_request_declines: {
        Row: {
          conversation_id: string
          declined_at: string
        }
        Insert: {
          conversation_id: string
          declined_at?: string
        }
        Update: {
          conversation_id?: string
          declined_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_message_request_declines_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: true
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_moderation_actions: {
        Row: {
          action: string
          actor_company_id: string | null
          actor_user_id: string | null
          created_at: string
          id: string
          reason: string | null
          target_id: string
          target_type: string
        }
        Insert: {
          action: string
          actor_company_id?: string | null
          actor_user_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_company_id?: string | null
          actor_user_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_moderation_actions_actor_company_id_fkey"
            columns: ["actor_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_moderation_actions_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_notifications: {
        Row: {
          actor_company_id: string | null
          actor_user_id: string | null
          approach_id: string | null
          comment_id: string | null
          conversation_id: string | null
          created_at: string
          id: string
          is_read: boolean
          meeting_id: string | null
          post_id: string | null
          proposal_id: string | null
          recipient_user_id: string
          type: string
        }
        Insert: {
          actor_company_id?: string | null
          actor_user_id?: string | null
          approach_id?: string | null
          comment_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          meeting_id?: string | null
          post_id?: string | null
          proposal_id?: string | null
          recipient_user_id: string
          type: string
        }
        Update: {
          actor_company_id?: string | null
          actor_user_id?: string | null
          approach_id?: string | null
          comment_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          meeting_id?: string | null
          post_id?: string | null
          proposal_id?: string | null
          recipient_user_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_notifications_actor_company_id_fkey"
            columns: ["actor_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_approach_id_fkey"
            columns: ["approach_id"]
            isOneToOne: false
            referencedRelation: "ow_company_approaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "ow_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "ow_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts_visible"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "ow_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_notifications_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_page_view_daily: {
        Row: {
          company_id: string
          page_type: string
          target_id: string
          updated_at: string
          view_date: string
          views: number
        }
        Insert: {
          company_id: string
          page_type: string
          target_id: string
          updated_at?: string
          view_date: string
          views?: number
        }
        Update: {
          company_id?: string
          page_type?: string
          target_id?: string
          updated_at?: string
          view_date?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_page_view_daily_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_pipeline_stages: {
        Row: {
          color: string
          company_id: string
          created_at: string
          id: string
          is_hired: boolean
          is_rejected: boolean
          name: string
          order_index: number
          updated_at: string
        }
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          id?: string
          is_hired?: boolean
          is_rejected?: boolean
          name: string
          order_index?: number
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          id?: string
          is_hired?: boolean
          is_rejected?: boolean
          name?: string
          order_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_pipeline_stages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_placements: {
        Row: {
          annual_salary: number | null
          candidate_id: string
          channel: string
          company_id: string
          created_at: string
          current_role_id: string | null
          fee_amount: number | null
          id: string
          job_id: string | null
          joined_at: string
          previous_annual_salary: number | null
          previous_industry: string | null
          previous_role_id: string | null
          resignation_reason: string | null
          resigned_at: string | null
          updated_at: string
          years_of_experience: number | null
        }
        Insert: {
          annual_salary?: number | null
          candidate_id: string
          channel: string
          company_id: string
          created_at?: string
          current_role_id?: string | null
          fee_amount?: number | null
          id?: string
          job_id?: string | null
          joined_at: string
          previous_annual_salary?: number | null
          previous_industry?: string | null
          previous_role_id?: string | null
          resignation_reason?: string | null
          resigned_at?: string | null
          updated_at?: string
          years_of_experience?: number | null
        }
        Update: {
          annual_salary?: number | null
          candidate_id?: string
          channel?: string
          company_id?: string
          created_at?: string
          current_role_id?: string | null
          fee_amount?: number | null
          id?: string
          job_id?: string | null
          joined_at?: string
          previous_annual_salary?: number | null
          previous_industry?: string | null
          previous_role_id?: string | null
          resignation_reason?: string | null
          resigned_at?: string | null
          updated_at?: string
          years_of_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_placements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_placements_current_role_id_fkey"
            columns: ["current_role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_placements_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_placements_previous_role_id_fkey"
            columns: ["previous_role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_post_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_post_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "ow_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "ow_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts_visible"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_post_hire_reports: {
        Row: {
          company_id: string | null
          concerns: string | null
          created_at: string | null
          culture_match: number | null
          gap_from_expectation: string | null
          good_points: string | null
          id: string
          is_published: boolean | null
          months_after: number
          overall_satisfaction: number | null
          salary_match: number | null
          user_id: string | null
          workstyle_match: number | null
          would_recommend: boolean | null
        }
        Insert: {
          company_id?: string | null
          concerns?: string | null
          created_at?: string | null
          culture_match?: number | null
          gap_from_expectation?: string | null
          good_points?: string | null
          id?: string
          is_published?: boolean | null
          months_after: number
          overall_satisfaction?: number | null
          salary_match?: number | null
          user_id?: string | null
          workstyle_match?: number | null
          would_recommend?: boolean | null
        }
        Update: {
          company_id?: string | null
          concerns?: string | null
          created_at?: string | null
          culture_match?: number | null
          gap_from_expectation?: string | null
          good_points?: string | null
          id?: string
          is_published?: boolean | null
          months_after?: number
          overall_satisfaction?: number | null
          salary_match?: number | null
          user_id?: string | null
          workstyle_match?: number | null
          would_recommend?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_post_hire_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ow_posts_visible"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_posts: {
        Row: {
          career_change_kind: string | null
          career_company_id: string | null
          career_company_name: string | null
          career_department: string | null
          career_role: string | null
          content: string
          created_at: string
          event_location: string | null
          event_starts_at: string | null
          event_title: string | null
          id: string
          image_url: string | null
          link_description: string | null
          link_domain: string | null
          link_image_url: string | null
          link_title: string | null
          link_url: string | null
          post_type: string
          ref_article_id: string | null
          ref_company_id: string | null
          ref_experience_id: string | null
          ref_job_id: string | null
          ref_user_id: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          career_change_kind?: string | null
          career_company_id?: string | null
          career_company_name?: string | null
          career_department?: string | null
          career_role?: string | null
          content: string
          created_at?: string
          event_location?: string | null
          event_starts_at?: string | null
          event_title?: string | null
          id?: string
          image_url?: string | null
          link_description?: string | null
          link_domain?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          post_type?: string
          ref_article_id?: string | null
          ref_company_id?: string | null
          ref_experience_id?: string | null
          ref_job_id?: string | null
          ref_user_id?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          career_change_kind?: string | null
          career_company_id?: string | null
          career_company_name?: string | null
          career_department?: string | null
          career_role?: string | null
          content?: string
          created_at?: string
          event_location?: string | null
          event_starts_at?: string | null
          event_title?: string | null
          id?: string
          image_url?: string | null
          link_description?: string | null
          link_domain?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          post_type?: string
          ref_article_id?: string | null
          ref_company_id?: string | null
          ref_experience_id?: string | null
          ref_job_id?: string | null
          ref_user_id?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_posts_career_company_id_fkey"
            columns: ["career_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_article_id_fkey"
            columns: ["ref_article_id"]
            isOneToOne: false
            referencedRelation: "ow_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_company_id_fkey"
            columns: ["ref_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_experience_id_fkey"
            columns: ["ref_experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_job_id_fkey"
            columns: ["ref_job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_user_id_fkey"
            columns: ["ref_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_profile_desired_roles: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          role_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          role_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_profile_desired_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_profiles: {
        Row: {
          accept_company_approaches: boolean | null
          bio: string | null
          career_history_complete_at: string | null
          career_stance: string | null
          career_stance_updated_at: string | null
          created_at: string | null
          desired_phase: string[] | null
          desired_prefectures: string[] | null
          desired_salary_max: number | null
          desired_salary_min: number | null
          desired_work_style: string | null
          desired_work_styles: string[] | null
          email_company_message_enabled: boolean
          email_person_message_enabled: boolean
          email_weekly_enabled: boolean
          id: string
          job_type: string | null
          location: string | null
          name: string | null
          name_kana: string | null
          onboarding_completed: boolean | null
          photo_url: string | null
          show_as_connection: boolean
          stance_updated_at: string | null
          transfer_timing: string | null
          transfer_timing_updated_at: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          accept_company_approaches?: boolean | null
          bio?: string | null
          career_history_complete_at?: string | null
          career_stance?: string | null
          career_stance_updated_at?: string | null
          created_at?: string | null
          desired_phase?: string[] | null
          desired_prefectures?: string[] | null
          desired_salary_max?: number | null
          desired_salary_min?: number | null
          desired_work_style?: string | null
          desired_work_styles?: string[] | null
          email_company_message_enabled?: boolean
          email_person_message_enabled?: boolean
          email_weekly_enabled?: boolean
          id?: string
          job_type?: string | null
          location?: string | null
          name?: string | null
          name_kana?: string | null
          onboarding_completed?: boolean | null
          photo_url?: string | null
          show_as_connection?: boolean
          stance_updated_at?: string | null
          transfer_timing?: string | null
          transfer_timing_updated_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          accept_company_approaches?: boolean | null
          bio?: string | null
          career_history_complete_at?: string | null
          career_stance?: string | null
          career_stance_updated_at?: string | null
          created_at?: string | null
          desired_phase?: string[] | null
          desired_prefectures?: string[] | null
          desired_salary_max?: number | null
          desired_salary_min?: number | null
          desired_work_style?: string | null
          desired_work_styles?: string[] | null
          email_company_message_enabled?: boolean
          email_person_message_enabled?: boolean
          email_weekly_enabled?: boolean
          id?: string
          job_type?: string | null
          location?: string | null
          name?: string | null
          name_kana?: string | null
          onboarding_completed?: boolean | null
          photo_url?: string | null
          show_as_connection?: boolean
          stance_updated_at?: string | null
          transfer_timing?: string | null
          transfer_timing_updated_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ow_proposal_declines: {
        Row: {
          created_at: string
          id: string
          note: string | null
          proposal_id: string
          reason: string
          side: string
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          proposal_id: string
          reason: string
          side: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          proposal_id?: string
          reason?: string
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_proposal_declines_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "ow_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_proposals: {
        Row: {
          candidate_note: string | null
          candidate_responded_at: string | null
          candidate_response: string | null
          candidate_user_id: string
          company_id: string
          company_respond_by: string | null
          company_responded_at: string | null
          company_response: string | null
          company_seen_at: string | null
          computed_at: string
          conversation_id: string | null
          counter_evidence: Json
          created_at: string
          delivery_mode: string | null
          evidence: Json
          id: string
          introduced_at: string | null
          job_id: string
          respond_by: string
          updated_at: string
        }
        Insert: {
          candidate_note?: string | null
          candidate_responded_at?: string | null
          candidate_response?: string | null
          candidate_user_id: string
          company_id: string
          company_respond_by?: string | null
          company_responded_at?: string | null
          company_response?: string | null
          company_seen_at?: string | null
          computed_at?: string
          conversation_id?: string | null
          counter_evidence: Json
          created_at?: string
          delivery_mode?: string | null
          evidence: Json
          id?: string
          introduced_at?: string | null
          job_id: string
          respond_by?: string
          updated_at?: string
        }
        Update: {
          candidate_note?: string | null
          candidate_responded_at?: string | null
          candidate_response?: string | null
          candidate_user_id?: string
          company_id?: string
          company_respond_by?: string | null
          company_responded_at?: string | null
          company_response?: string | null
          company_seen_at?: string | null
          computed_at?: string
          conversation_id?: string | null
          counter_evidence?: Json
          created_at?: string
          delivery_mode?: string | null
          evidence?: Json
          id?: string
          introduced_at?: string | null
          job_id?: string
          respond_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_proposals_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_proposals_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_proposals_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_reason_modal_closes: {
        Row: {
          created_at: string
          experience_id: string | null
          id: string
          step: string
          user_id: string
          via: string
        }
        Insert: {
          created_at?: string
          experience_id?: string | null
          id?: string
          step: string
          user_id: string
          via: string
        }
        Update: {
          created_at?: string
          experience_id?: string | null
          id?: string
          step?: string
          user_id?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_reason_modal_closes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_reason_modal_closes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_review_axes: {
        Row: {
          created_at: string
          display_order: number
          is_active: boolean
          key: string
          left_headline_end: string
          left_headline_join: string
          left_text: string
          name: string
          right_headline_end: string
          right_headline_join: string
          right_text: string
        }
        Insert: {
          created_at?: string
          display_order: number
          is_active?: boolean
          key: string
          left_headline_end: string
          left_headline_join: string
          left_text: string
          name: string
          right_headline_end: string
          right_headline_join: string
          right_text: string
        }
        Update: {
          created_at?: string
          display_order?: number
          is_active?: boolean
          key?: string
          left_headline_end?: string
          left_headline_join?: string
          left_text?: string
          name?: string
          right_headline_end?: string
          right_headline_join?: string
          right_text?: string
        }
        Relationships: []
      }
      ow_review_fit_tags: {
        Row: {
          created_at: string
          display_order: number
          is_active: boolean
          key: string
          label: string
        }
        Insert: {
          created_at?: string
          display_order: number
          is_active?: boolean
          key: string
          label: string
        }
        Update: {
          created_at?: string
          display_order?: number
          is_active?: boolean
          key?: string
          label?: string
        }
        Relationships: []
      }
      ow_role_aliases: {
        Row: {
          alias: string
          created_at: string
          id: string
          role_id: string
        }
        Insert: {
          alias: string
          created_at?: string
          id?: string
          role_id: string
        }
        Update: {
          alias?: string
          created_at?: string
          id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_role_aliases_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_roles: {
        Row: {
          created_at: string
          display_order: number
          icon_color: string | null
          id: string
          is_active: boolean
          is_it_saas: boolean
          level: number | null
          merged_into_id: string | null
          name: string
          name_en: string | null
          parent_id: string | null
          slug: string | null
        }
        Insert: {
          created_at?: string
          display_order?: number
          icon_color?: string | null
          id?: string
          is_active?: boolean
          is_it_saas?: boolean
          level?: number | null
          merged_into_id?: string | null
          name: string
          name_en?: string | null
          parent_id?: string | null
          slug?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          icon_color?: string | null
          id?: string
          is_active?: boolean
          is_it_saas?: boolean
          level?: number | null
          merged_into_id?: string | null
          name?: string
          name_en?: string | null
          parent_id?: string | null
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_roles_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_roles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_route_hosts: {
        Row: {
          accepting_consult: boolean
          approved_at: string | null
          approved_by: string | null
          consent_confirmed_at: string | null
          consent_method: string | null
          created_at: string
          id: string
          is_listed: boolean
          message: string | null
          moved_year: number | null
          route_id: string
          talk_tags: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          accepting_consult?: boolean
          approved_at?: string | null
          approved_by?: string | null
          consent_confirmed_at?: string | null
          consent_method?: string | null
          created_at?: string
          id?: string
          is_listed?: boolean
          message?: string | null
          moved_year?: number | null
          route_id: string
          talk_tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          accepting_consult?: boolean
          approved_at?: string | null
          approved_by?: string | null
          consent_confirmed_at?: string | null
          consent_method?: string | null
          created_at?: string
          id?: string
          is_listed?: boolean
          message?: string | null
          moved_year?: number | null
          route_id?: string
          talk_tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_route_hosts_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_route_hosts_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "ow_career_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_route_hosts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_saas_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      ow_saved_candidate_searches: {
        Row: {
          company_id: string
          created_at: string
          filters: Json
          id: string
          is_shared: boolean
          last_notified_at: string | null
          name: string
          notify_frequency: string
          owner_user_id: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          filters: Json
          id?: string
          is_shared?: boolean
          last_notified_at?: string | null
          name: string
          notify_frequency?: string
          owner_user_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          filters?: Json
          id?: string
          is_shared?: boolean
          last_notified_at?: string | null
          name?: string
          notify_frequency?: string
          owner_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_saved_candidate_searches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_saved_candidate_searches_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_saved_companies: {
        Row: {
          company_id: string | null
          id: string
          saved_at: string | null
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          id?: string
          saved_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          id?: string
          saved_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_saved_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_saved_jobs: {
        Row: {
          id: string
          job_id: string | null
          saved_at: string | null
          user_id: string | null
        }
        Insert: {
          id?: string
          job_id?: string | null
          saved_at?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          job_id?: string | null
          saved_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_saved_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_saved_search_views: {
        Row: {
          last_viewed_at: string
          search_id: string
          viewer_user_id: string
        }
        Insert: {
          last_viewed_at?: string
          search_id: string
          viewer_user_id: string
        }
        Update: {
          last_viewed_at?: string
          search_id?: string
          viewer_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_saved_search_views_search_id_fkey"
            columns: ["search_id"]
            isOneToOne: false
            referencedRelation: "ow_saved_candidate_searches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_saved_search_views_viewer_user_id_fkey"
            columns: ["viewer_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_school_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          approved_school_id: string | null
          created_at: string
          id: string
          requested_by: string
          school_name: string
          school_name_kana: string | null
          status: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          approved_school_id?: string | null
          created_at?: string
          id?: string
          requested_by: string
          school_name: string
          school_name_kana?: string | null
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          approved_school_id?: string | null
          created_at?: string
          id?: string
          requested_by?: string
          school_name?: string
          school_name_kana?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_school_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_school_requests_approved_school_id_fkey"
            columns: ["approved_school_id"]
            isOneToOne: false
            referencedRelation: "ow_schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_school_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_schools: {
        Row: {
          closed_at: string | null
          country: string
          created_at: string
          id: string
          logo_gradient: string | null
          logo_letter: string | null
          logo_url: string | null
          name: string
          name_kana: string | null
          prefecture: string | null
          school_code: string | null
          type: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          country?: string
          created_at?: string
          id?: string
          logo_gradient?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          name: string
          name_kana?: string | null
          prefecture?: string | null
          school_code?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          country?: string
          created_at?: string
          id?: string
          logo_gradient?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          name?: string
          name_kana?: string | null
          prefecture?: string | null
          school_code?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      ow_scout_access_requests: {
        Row: {
          company_id: string
          created_at: string
          decline_reason: string | null
          id: string
          message: string | null
          outcome: string | null
          requested_by: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          decline_reason?: string | null
          id?: string
          message?: string | null
          outcome?: string | null
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          decline_reason?: string | null
          id?: string
          message?: string | null
          outcome?: string | null
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_scout_access_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_scout_access_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_scout_access_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_scout_blocks: {
        Row: {
          candidate_id: string
          company_id: string
          created_at: string
          id: string
        }
        Insert: {
          candidate_id: string
          company_id: string
          created_at?: string
          id?: string
        }
        Update: {
          candidate_id?: string
          company_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_scout_blocks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_search_logs: {
        Row: {
          conditions: Json | null
          created_at: string
          id: string
          primary_kind: string
          query: string
          result_count: number | null
          unresolved: string[] | null
          user_id: string | null
        }
        Insert: {
          conditions?: Json | null
          created_at?: string
          id?: string
          primary_kind: string
          query: string
          result_count?: number | null
          unresolved?: string[] | null
          user_id?: string | null
        }
        Update: {
          conditions?: Json | null
          created_at?: string
          id?: string
          primary_kind?: string
          query?: string
          result_count?: number | null
          unresolved?: string[] | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_search_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_self_hiring: {
        Row: {
          company_id: string
          created_at: string
          is_hiring: boolean
          note: string | null
          removed_at: string | null
          removed_by: string | null
          removed_by_role: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          is_hiring?: boolean
          note?: string | null
          removed_at?: string | null
          removed_by?: string | null
          removed_by_role?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          is_hiring?: boolean
          note?: string | null
          removed_at?: string | null
          removed_by?: string | null
          removed_by_role?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_self_hiring_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_self_hiring_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_self_hiring_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      ow_skills: {
        Row: {
          aliases: string[]
          category: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
          tool_id: string | null
        }
        Insert: {
          aliases?: string[]
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          sort_order?: number
          tool_id?: string | null
        }
        Update: {
          aliases?: string[]
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          tool_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_skills_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "ow_tool_masters"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_story_sections: {
        Row: {
          created_at: string
          experience_id: string
          id: string
          name: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          experience_id: string
          id?: string
          name: string
          sort_order: number
        }
        Update: {
          created_at?: string
          experience_id?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_story_sections_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_talk_requests: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          requester_user_id: string
          resolved_at: string | null
          status: string
          target_user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          requester_user_id: string
          resolved_at?: string | null
          status?: string
          target_user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          requester_user_id?: string
          resolved_at?: string | null
          status?: string
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_talk_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: true
            referencedRelation: "ow_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_talk_requests_requester_user_id_fkey"
            columns: ["requester_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_talk_requests_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_talk_settings: {
        Row: {
          capacity: string
          stance: string | null
          stance_company_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          capacity?: string
          stance?: string | null
          stance_company_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          capacity?: string
          stance?: string | null
          stance_company_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_talk_settings_stance_company_id_fkey"
            columns: ["stance_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_talk_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_terms_agreements: {
        Row: {
          agreed_at: string
          company_id: string | null
          id: string
          ip_address: unknown
          terms_type: string
          terms_version: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          agreed_at?: string
          company_id?: string | null
          id?: string
          ip_address?: unknown
          terms_type: string
          terms_version: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          agreed_at?: string
          company_id?: string | null
          id?: string
          ip_address?: unknown
          terms_type?: string
          terms_version?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_terms_agreements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_tool_masters: {
        Row: {
          aliases: string[]
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          sort_order: number
        }
        Insert: {
          aliases?: string[]
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          sort_order?: number
        }
        Update: {
          aliases?: string[]
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      ow_transitions: {
        Row: {
          age_at_move: number | null
          built_at: string
          from_company_id: string | null
          from_company_text: string | null
          from_industry: string | null
          from_role_category_id: string | null
          id: string
          industry_change: string
          moved_at: string
          role_change: string
          to_company_id: string | null
          to_company_text: string | null
          to_industry: string | null
          to_role_category_id: string | null
          user_id: string
          years_of_experience_at_move: number | null
        }
        Insert: {
          age_at_move?: number | null
          built_at?: string
          from_company_id?: string | null
          from_company_text?: string | null
          from_industry?: string | null
          from_role_category_id?: string | null
          id?: string
          industry_change: string
          moved_at: string
          role_change: string
          to_company_id?: string | null
          to_company_text?: string | null
          to_industry?: string | null
          to_role_category_id?: string | null
          user_id: string
          years_of_experience_at_move?: number | null
        }
        Update: {
          age_at_move?: number | null
          built_at?: string
          from_company_id?: string | null
          from_company_text?: string | null
          from_industry?: string | null
          from_role_category_id?: string | null
          id?: string
          industry_change?: string
          moved_at?: string
          role_change?: string
          to_company_id?: string | null
          to_company_text?: string | null
          to_industry?: string | null
          to_role_category_id?: string | null
          user_id?: string
          years_of_experience_at_move?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_transitions_from_company_id_fkey"
            columns: ["from_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_transitions_from_role_category_id_fkey"
            columns: ["from_role_category_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_transitions_to_company_id_fkey"
            columns: ["to_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_transitions_to_role_category_id_fkey"
            columns: ["to_role_category_id"]
            isOneToOne: false
            referencedRelation: "ow_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_transitions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_achievements: {
        Row: {
          created_at: string
          description: string | null
          experience_id: string | null
          id: string
          period_end: string | null
          period_start: string | null
          sort_order: number
          title: string
          unit: string | null
          user_id: string
          value: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          experience_id?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          sort_order: number
          title: string
          unit?: string | null
          user_id: string
          value?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          experience_id?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          sort_order?: number
          title?: string
          unit?: string | null
          user_id?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_achievements_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_awards: {
        Row: {
          awarded_at: string | null
          created_at: string
          description: string | null
          experience_id: string | null
          id: string
          issuer: string | null
          sort_order: number
          title: string
          user_id: string
        }
        Insert: {
          awarded_at?: string | null
          created_at?: string
          description?: string | null
          experience_id?: string | null
          id?: string
          issuer?: string | null
          sort_order: number
          title: string
          user_id: string
        }
        Update: {
          awarded_at?: string | null
          created_at?: string
          description?: string | null
          experience_id?: string | null
          id?: string
          issuer?: string | null
          sort_order?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_awards_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_awards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_blocks: {
        Row: {
          blocked_user_id: string
          blocker_user_id: string
          created_at: string
        }
        Insert: {
          blocked_user_id: string
          blocker_user_id: string
          created_at?: string
        }
        Update: {
          blocked_user_id?: string
          blocker_user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_blocks_blocked_user_id_fkey"
            columns: ["blocked_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_blocks_blocker_user_id_fkey"
            columns: ["blocker_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_certifications: {
        Row: {
          created_at: string
          credential_id: string | null
          credential_url: string | null
          id: string
          issued_at: string | null
          issuer: string | null
          name: string
          sort_order: number
          user_id: string
        }
        Insert: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          id?: string
          issued_at?: string | null
          issuer?: string | null
          name: string
          sort_order: number
          user_id: string
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          id?: string
          issued_at?: string | null
          issuer?: string | null
          name?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_certifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_content_links: {
        Row: {
          created_at: string
          description: string | null
          id: string
          platform: string | null
          sort_order: number
          thumbnail_url: string | null
          title: string | null
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          platform?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          platform?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_content_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_educations: {
        Row: {
          created_at: string
          degree: string | null
          enrolled_at: string | null
          faculty: string | null
          graduated_at: string | null
          id: string
          is_current: boolean
          school: string
          school_id: string | null
          sort_order: number
          user_id: string
        }
        Insert: {
          created_at?: string
          degree?: string | null
          enrolled_at?: string | null
          faculty?: string | null
          graduated_at?: string | null
          id?: string
          is_current?: boolean
          school: string
          school_id?: string | null
          sort_order: number
          user_id: string
        }
        Update: {
          created_at?: string
          degree?: string | null
          enrolled_at?: string | null
          faculty?: string | null
          graduated_at?: string | null
          id?: string
          is_current?: boolean
          school?: string
          school_id?: string | null
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_educations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "ow_schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_educations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_follows: {
        Row: {
          created_at: string
          follower_user_id: string
          id: string
          target_user_id: string
        }
        Insert: {
          created_at?: string
          follower_user_id: string
          id?: string
          target_user_id: string
        }
        Update: {
          created_at?: string
          follower_user_id?: string
          id?: string
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_career_follows_follower_user_id_fkey"
            columns: ["follower_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_follows_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_languages: {
        Row: {
          created_at: string
          id: string
          language_id: string | null
          proficiency: string | null
          sort_order: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          language_id?: string | null
          proficiency?: string | null
          sort_order: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          language_id?: string | null
          proficiency?: string | null
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_languages_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "ow_languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_media_appearances: {
        Row: {
          appeared_at: string | null
          created_at: string
          description: string | null
          id: string
          media_name: string | null
          sort_order: number
          thumbnail_url: string | null
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          appeared_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          media_name?: string | null
          sort_order: number
          thumbnail_url?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          appeared_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          media_name?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_media_appearances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_profiles: {
        Row: {
          created_at: string | null
          current_job_type: string | null
          experience_years: number | null
          id: string
          preferred_job_types: string[] | null
          preferred_locations: string[] | null
          salary_max: number | null
          salary_min: number | null
          updated_at: string | null
          user_id: string
          work_style: string | null
        }
        Insert: {
          created_at?: string | null
          current_job_type?: string | null
          experience_years?: number | null
          id?: string
          preferred_job_types?: string[] | null
          preferred_locations?: string[] | null
          salary_max?: number | null
          salary_min?: number | null
          updated_at?: string | null
          user_id: string
          work_style?: string | null
        }
        Update: {
          created_at?: string | null
          current_job_type?: string | null
          experience_years?: number | null
          id?: string
          preferred_job_types?: string[] | null
          preferred_locations?: string[] | null
          salary_max?: number | null
          salary_min?: number | null
          updated_at?: string | null
          user_id?: string
          work_style?: string | null
        }
        Relationships: []
      }
      ow_user_recommendations: {
        Row: {
          content: string
          created_at: string
          id: string
          is_visible: boolean
          recommender_company: string | null
          recommender_name: string
          recommender_title: string | null
          recommender_user_id: string | null
          relationship: string | null
          target_user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_visible?: boolean
          recommender_company?: string | null
          recommender_name: string
          recommender_title?: string | null
          recommender_user_id?: string | null
          relationship?: string | null
          target_user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          recommender_company?: string | null
          recommender_name?: string
          recommender_title?: string | null
          recommender_user_id?: string | null
          relationship?: string | null
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_recommendations_recommender_user_id_fkey"
            columns: ["recommender_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_recommendations_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_skills: {
        Row: {
          created_at: string
          id: string
          skill_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          skill_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          skill_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "ow_skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_user_suggestion_dismissals: {
        Row: {
          dismissed_at: string
          target_user_id: string
          viewer_user_id: string
        }
        Insert: {
          dismissed_at?: string
          target_user_id: string
          viewer_user_id: string
        }
        Update: {
          dismissed_at?: string
          target_user_id?: string
          viewer_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_user_suggestion_dismissals_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_user_suggestion_dismissals_viewer_user_id_fkey"
            columns: ["viewer_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_users: {
        Row: {
          about_me: string | null
          auth_id: string | null
          auth_linked_at: string | null
          avatar_color: string | null
          avatar_url: string | null
          birth_date: string | null
          can_casual_meeting: boolean
          can_talk_to_candidates: boolean
          can_talk_to_hr: boolean
          catchphrase: string | null
          cover_color: string | null
          cover_photo_url: string | null
          created_at: string
          email: string
          family_name: string | null
          family_name_kana: string | null
          future_aspirations: string | null
          gender: string | null
          given_name: string | null
          given_name_kana: string | null
          headline: string | null
          id: string
          is_open_to_work: boolean
          is_system: boolean
          is_test: boolean
          last_active_at: string | null
          location: string | null
          name: string
          phone: string | null
          profile_edited_at: string | null
          profile_setup_at: string | null
          signup_ref: string | null
          social_links: Json | null
          statistics_opt_out: boolean
          updated_at: string
          username: string | null
          visibility: string
          welcome_sent_at: string | null
        }
        Insert: {
          about_me?: string | null
          auth_id?: string | null
          auth_linked_at?: string | null
          avatar_color?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          can_casual_meeting?: boolean
          can_talk_to_candidates?: boolean
          can_talk_to_hr?: boolean
          catchphrase?: string | null
          cover_color?: string | null
          cover_photo_url?: string | null
          created_at?: string
          email: string
          family_name?: string | null
          family_name_kana?: string | null
          future_aspirations?: string | null
          gender?: string | null
          given_name?: string | null
          given_name_kana?: string | null
          headline?: string | null
          id?: string
          is_open_to_work?: boolean
          is_system?: boolean
          is_test?: boolean
          last_active_at?: string | null
          location?: string | null
          name: string
          phone?: string | null
          profile_edited_at?: string | null
          profile_setup_at?: string | null
          signup_ref?: string | null
          social_links?: Json | null
          statistics_opt_out?: boolean
          updated_at?: string
          username?: string | null
          visibility?: string
          welcome_sent_at?: string | null
        }
        Update: {
          about_me?: string | null
          auth_id?: string | null
          auth_linked_at?: string | null
          avatar_color?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          can_casual_meeting?: boolean
          can_talk_to_candidates?: boolean
          can_talk_to_hr?: boolean
          catchphrase?: string | null
          cover_color?: string | null
          cover_photo_url?: string | null
          created_at?: string
          email?: string
          family_name?: string | null
          family_name_kana?: string | null
          future_aspirations?: string | null
          gender?: string | null
          given_name?: string | null
          given_name_kana?: string | null
          headline?: string | null
          id?: string
          is_open_to_work?: boolean
          is_system?: boolean
          is_test?: boolean
          last_active_at?: string | null
          location?: string | null
          name?: string
          phone?: string | null
          profile_edited_at?: string | null
          profile_setup_at?: string | null
          signup_ref?: string | null
          social_links?: Json | null
          statistics_opt_out?: boolean
          updated_at?: string
          username?: string | null
          visibility?: string
          welcome_sent_at?: string | null
        }
        Relationships: []
      }
      ow_workplace_review_axes: {
        Row: {
          axis_key: string
          created_at: string
          review_id: string
          value: number
        }
        Insert: {
          axis_key: string
          created_at?: string
          review_id: string
          value: number
        }
        Update: {
          axis_key?: string
          created_at?: string
          review_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "ow_workplace_review_axes_axis_key_fkey"
            columns: ["axis_key"]
            isOneToOne: false
            referencedRelation: "ow_review_axes"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "ow_workplace_review_axes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "ow_workplace_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      ow_workplace_review_tags: {
        Row: {
          created_at: string
          review_id: string
          tag_key: string
        }
        Insert: {
          created_at?: string
          review_id: string
          tag_key: string
        }
        Update: {
          created_at?: string
          review_id?: string
          tag_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_workplace_review_tags_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "ow_workplace_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_workplace_review_tags_tag_key_fkey"
            columns: ["tag_key"]
            isOneToOne: false
            referencedRelation: "ow_review_fit_tags"
            referencedColumns: ["key"]
          },
        ]
      }
      ow_workplace_reviews: {
        Row: {
          company_id: string | null
          created_at: string
          english: number | null
          experience_id: string
          fit_score: number | null
          gap_culture: number | null
          gap_growth: number | null
          gap_job: number | null
          gap_pay: number | null
          id: string
          memo: string | null
          office: number | null
          overtime: number | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          english?: number | null
          experience_id: string
          fit_score?: number | null
          gap_culture?: number | null
          gap_growth?: number | null
          gap_job?: number | null
          gap_pay?: number | null
          id?: string
          memo?: string | null
          office?: number | null
          overtime?: number | null
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          english?: number | null
          experience_id?: string
          fit_score?: number | null
          gap_culture?: number | null
          gap_growth?: number | null
          gap_job?: number | null
          gap_pay?: number | null
          id?: string
          memo?: string | null
          office?: number | null
          overtime?: number | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ow_workplace_reviews_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_workplace_reviews_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: true
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_workplace_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      ow_follows_v: {
        Row: {
          created_at: string | null
          follower_user_id: string | null
          id: string | null
          target_id: string | null
          target_type: string | null
        }
        Relationships: []
      }
      ow_posts_visible: {
        Row: {
          career_change_kind: string | null
          career_company_id: string | null
          career_company_name: string | null
          career_department: string | null
          career_role: string | null
          content: string | null
          created_at: string | null
          event_location: string | null
          event_starts_at: string | null
          event_title: string | null
          id: string | null
          image_url: string | null
          link_description: string | null
          link_domain: string | null
          link_image_url: string | null
          link_title: string | null
          link_url: string | null
          post_type: string | null
          ref_article_id: string | null
          ref_company_id: string | null
          ref_experience_id: string | null
          ref_job_id: string | null
          ref_user_id: string | null
          updated_at: string | null
          user_id: string | null
          visibility: string | null
        }
        Insert: {
          career_change_kind?: string | null
          career_company_id?: string | null
          career_company_name?: string | null
          career_department?: string | null
          career_role?: string | null
          content?: string | null
          created_at?: string | null
          event_location?: string | null
          event_starts_at?: string | null
          event_title?: string | null
          id?: string | null
          image_url?: string | null
          link_description?: string | null
          link_domain?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          post_type?: string | null
          ref_article_id?: string | null
          ref_company_id?: string | null
          ref_experience_id?: string | null
          ref_job_id?: string | null
          ref_user_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          visibility?: string | null
        }
        Update: {
          career_change_kind?: string | null
          career_company_id?: string | null
          career_company_name?: string | null
          career_department?: string | null
          career_role?: string | null
          content?: string | null
          created_at?: string | null
          event_location?: string | null
          event_starts_at?: string | null
          event_title?: string | null
          id?: string | null
          image_url?: string | null
          link_description?: string | null
          link_domain?: string | null
          link_image_url?: string | null
          link_title?: string | null
          link_url?: string | null
          post_type?: string | null
          ref_article_id?: string | null
          ref_company_id?: string | null
          ref_experience_id?: string | null
          ref_job_id?: string | null
          ref_user_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ow_posts_career_company_id_fkey"
            columns: ["career_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_article_id_fkey"
            columns: ["ref_article_id"]
            isOneToOne: false
            referencedRelation: "ow_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_company_id_fkey"
            columns: ["ref_company_id"]
            isOneToOne: false
            referencedRelation: "ow_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_experience_id_fkey"
            columns: ["ref_experience_id"]
            isOneToOne: false
            referencedRelation: "ow_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_job_id_fkey"
            columns: ["ref_job_id"]
            isOneToOne: false
            referencedRelation: "ow_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_ref_user_id_fkey"
            columns: ["ref_user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ow_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "ow_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      approach_company_matches_field: {
        Args: { p_company_id: string; p_field: string; p_values: string[] }
        Returns: boolean
      }
      approach_range_field_coverage: {
        Args: never
        Returns: {
          enabled: boolean
          field: string
          total: number
          with_clue: number
        }[]
      }
      approach_range_option_counts: {
        Args: { p_field: string; p_ow_user_id: string; p_values: string[] }
        Returns: {
          companies: number
          value: string
        }[]
      }
      approve_school_request: {
        Args: {
          p_approved_by: string
          p_logo_gradient: string
          p_logo_letter: string
          p_request_id: string
        }
        Returns: {
          school_id: string
          updated_educations_count: number
        }[]
      }
      auth_company_can: {
        Args: { p_action: string; p_company_id: string }
        Returns: boolean
      }
      auth_is_admin: { Args: never; Returns: boolean }
      auth_is_test_user: { Args: never; Returns: boolean }
      auth_ow_user_id: { Args: never; Returns: string }
      can_contact_without_stance: {
        Args: { p_candidate_id: string; p_company_id: string }
        Returns: boolean
      }
      can_send_company_approach: {
        Args: {
          p_candidate_ow_user_id: string
          p_company_id: string
          p_sender_ow_user_id?: string
        }
        Returns: boolean
      }
      can_send_company_approach_many: {
        Args: {
          p_candidate_ow_user_ids: string[]
          p_company_id: string
          p_sender_ow_user_id?: string
        }
        Returns: {
          candidate_ow_user_id: string
          ok: boolean
        }[]
      }
      can_send_scout: {
        Args: { p_candidate_id: string; p_company_id: string }
        Returns: boolean
      }
      can_send_scout_many: {
        Args: { p_candidate_ids: string[]; p_company_id: string }
        Returns: {
          candidate_id: string
          ok: boolean
        }[]
      }
      company_in_approach_range: {
        Args: { p_company_id: string; p_ow_user_id: string }
        Returns: boolean
      }
      company_search_key: {
        Args: {
          p_brand_name: string
          p_name: string
          p_name_en: string
          p_search_aliases: string
          p_slug: string
        }
        Returns: string
      }
      count_companies_in_approach_range: {
        Args: { p_ow_user_id: string }
        Returns: number
      }
      create_conversation: {
        Args: {
          p_candidate_user_id: string
          p_company_id?: string
          p_kind: string
          p_partner_user_id?: string
        }
        Returns: {
          conversation_id: string
          created: boolean
        }[]
      }
      find_companies_by_normalized_name: {
        Args: { p_name: string }
        Returns: {
          canonical_company_id: string
          created_at: string
          id: string
          is_approved: boolean
          is_published: boolean
          matched_on: string
          name: string
          slug: string
          source: string
        }[]
      }
      get_blocked_companies: {
        Args: { p_auth_user_id: string }
        Returns: {
          block_reason: string
          company_id: string
          company_name: string
        }[]
      }
      get_public_career_steps: {
        Args: { p_user_id: string }
        Returns: {
          company_anonymized: string
          company_id: string
          company_text: string
          created_at: string
          description: string
          display_order: number
          employment_type: string
          ended_at: string
          id: string
          is_current: boolean
          join_reason: string
          role_category_id: string
          role_title: string
          started_at: string
          updated_at: string
          user_id: string
          visibility_company: string
          visibility_reason: boolean
        }[]
      }
      increment_page_view: {
        Args: {
          p_company_id: string
          p_page_type: string
          p_target_id: string
          p_view_date: string
        }
        Returns: undefined
      }
      is_solicitation_blocked: {
        Args: { p_candidate_id: string }
        Returns: boolean
      }
      join_and_send_company_message: {
        Args: {
          p_body: string
          p_conversation_id: string
          p_fail_at_end?: boolean
          p_sender_ow_user_id: string
        }
        Returns: string
      }
      merge_role: {
        Args: { from_role_id: string; to_role_id: string }
        Returns: Json
      }
      normalize_company_name: { Args: { p_name: string }; Returns: string }
      ow_uploads_can_write: { Args: { object_name: string }; Returns: boolean }
      purge_withdrawn_company_candidate_notes: {
        Args: never
        Returns: {
          notes: number
          tracking: number
        }[]
      }
      rebuild_ow_transitions: { Args: never; Returns: number }
      reject_school_request: {
        Args: { p_approved_by: string; p_request_id: string }
        Returns: {
          rejected_at: string
        }[]
      }
      reply_to_company_approach: {
        Args: {
          p_approach_id: string
          p_body: string
          p_candidate_ow_user_id: string
          p_fail_at_end?: boolean
        }
        Returns: string
      }
      reply_to_message_request: {
        Args: {
          p_body: string
          p_conversation_id: string
          p_fail_at_end?: boolean
          p_recipient_ow_user_id: string
        }
        Returns: string
      }
      set_company_business_domains: {
        Args: {
          p_company_id: string
          p_domain_ids: string[]
          p_primary_domain_id: string
        }
        Returns: number
      }
    }
    Enums: {
      engagement_status_enum: "none" | "verified" | "contracted"
      listing_status_enum: "draft" | "listed"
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
      engagement_status_enum: ["none", "verified", "contracted"],
      listing_status_enum: ["draft", "listed"],
    },
  },
} as const
