// Tipos do banco (espelho de supabase/migrations/0001_init.sql).
// Formato compatível com `supabase gen types typescript`. Quando o projeto
// Supabase estiver linkado, regenere com:
//   npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ProfileType = "super_admin" | "admin" | "user";
export type ProfileStatus = "pendente" | "ativo" | "inativo";
export type QuestionVisibility = "public" | "admins" | "super_admin";
export type SupportCategory = "suporte" | "feedback" | "sugestao" | "outro";
export type SupportStatus = "aberto" | "em_analise" | "respondido" | "arquivado";
export type AdminModule =
  | "posts"
  | "projects"
  | "courses"
  | "complementary_courses"
  | "library"
  | "calendar"
  | "notices"
  | "team_members"
  | "questions"
  | "channels"
  | "support";
export type ProjectStatus = "em_andamento" | "concluido" | "arquivado";
export type CalendarEventType = "prova" | "trabalho" | "evento" | "atividade" | "materia" | "outro";
export type CourseArea = "dev" | "dados" | "infra" | "seguranca" | "gestao";
export type DegreeType = "tecnologo" | "bacharelado";
export type ComplementaryCategory =
  | "programacao"
  | "dados"
  | "infra"
  | "seguranca"
  | "gestao"
  | "ingles"
  | "design";
export type AccessType = "gratuito" | "freemium" | "pago";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      groups: Table<
        { id: string; name: string; slug: string; description: string | null; created_at: string; updated_at: string },
        { id?: string; name: string; slug: string; description?: string | null; created_at?: string; updated_at?: string },
        { id?: string; name?: string; slug?: string; description?: string | null; updated_at?: string }
      >;
      profile_avatars: Table<
        {
          id: string;
          slug: string;
          image_url: string;
          display_order: number;
          is_default: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        },
        { id?: string; slug: string; image_url: string; display_order?: number; is_default?: boolean; is_active?: boolean },
        Partial<{ slug: string; image_url: string; display_order: number; is_default: boolean; is_active: boolean }>
      >;
      profiles: Table<
        {
          id: string;
          full_name: string;
          avatar_id: string | null;
          profile_type: ProfileType;
          group_id: string | null;
          status: ProfileStatus;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          full_name: string;
          avatar_id?: string | null;
          profile_type?: ProfileType;
          group_id?: string | null;
          status?: ProfileStatus;
          approved_by?: string | null;
          approved_at?: string | null;
        },
        Partial<{
          full_name: string;
          avatar_id: string | null;
          profile_type: ProfileType;
          group_id: string | null;
          status: ProfileStatus;
          approved_by: string | null;
          approved_at: string | null;
        }>
      >;
      admin_permissions: Table<
        {
          profile_id: string;
          module: AdminModule;
          can_create: boolean;
          can_update: boolean;
          can_delete: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          profile_id: string;
          module: AdminModule;
          can_create?: boolean;
          can_update?: boolean;
          can_delete?: boolean;
          created_by?: string | null;
        },
        Partial<{ can_create: boolean; can_update: boolean; can_delete: boolean }>
      >;
      team_members: Table<
        {
          id: string;
          name: string;
          role_title: string;
          bio: string | null;
          initials: string | null;
          photo_url: string | null;
          github_url: string | null;
          linkedin_url: string | null;
          instagram_url: string | null;
          display_order: number;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          name: string;
          role_title: string;
          bio?: string | null;
          initials?: string | null;
          photo_url?: string | null;
          github_url?: string | null;
          linkedin_url?: string | null;
          instagram_url?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_by?: string | null;
        },
        Partial<{
          name: string;
          role_title: string;
          bio: string | null;
          initials: string | null;
          photo_url: string | null;
          github_url: string | null;
          linkedin_url: string | null;
          instagram_url: string | null;
          display_order: number;
          is_active: boolean;
        }>
      >;
      team_member_tags: Table<
        { team_member_id: string; tag: string },
        { team_member_id: string; tag: string },
        { tag?: string }
      >;
      access_keys: Table<
        {
          id: string;
          code_hash: string;
          code_prefix: string;
          group_id: string | null;
          max_uses: number | null;
          expires_at: string;
          created_by: string | null;
          revoked_by: string | null;
          revoked_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          code_hash: string;
          code_prefix: string;
          group_id?: string | null;
          max_uses?: number | null;
          expires_at: string;
          created_by?: string | null;
        },
        Partial<{ group_id: string | null; max_uses: number | null; revoked_by: string | null; revoked_at: string | null }>
      >;
      access_key_redemptions: Table<
        { access_key_id: string; profile_id: string; redeemed_at: string },
        { access_key_id: string; profile_id: string; redeemed_at?: string },
        Record<string, never>
      >;
      audit_logs: Table<
        { id: string; actor_id: string | null; action: string; entity: string; entity_id: string | null; created_at: string },
        { id?: string; actor_id?: string | null; action: string; entity: string; entity_id?: string | null; created_at?: string },
        Record<string, never>
      >;
      audit_log_changes: Table<
        { audit_log_id: string; field: string; old_value: string | null; new_value: string | null },
        { audit_log_id: string; field: string; old_value?: string | null; new_value?: string | null },
        Partial<{ old_value: string | null; new_value: string | null }>
      >;
      posts: Table<
        {
          id: string;
          title: string;
          slug: string;
          excerpt: string | null;
          content: string;
          cover_image_url: string | null;
          author_id: string | null;
          published_at: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          title: string;
          slug: string;
          excerpt?: string | null;
          content: string;
          cover_image_url?: string | null;
          author_id?: string | null;
          published_at?: string | null;
          deleted_at?: string | null;
        },
        Partial<{
          title: string;
          slug: string;
          excerpt: string | null;
          content: string;
          cover_image_url: string | null;
          published_at: string | null;
          deleted_at: string | null;
        }>
      >;
      social_channels: Table<
        {
          id: string;
          name: string;
          handle: string | null;
          url: string;
          icon: string | null;
          badge: string | null;
          description: string | null;
          cta: string | null;
          display_order: number;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          name: string;
          handle?: string | null;
          url: string;
          icon?: string | null;
          badge?: string | null;
          description?: string | null;
          cta?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_by?: string | null;
        },
        Partial<{
          name: string;
          handle: string | null;
          url: string;
          icon: string | null;
          badge: string | null;
          description: string | null;
          cta: string | null;
          display_order: number;
          is_active: boolean;
        }>
      >;
      projects: Table<
        {
          id: string;
          title: string;
          slug: string;
          description: string | null;
          repo_url: string;
          github_repo_id: number;
          status: ProjectStatus;
          author_id: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          title: string;
          slug: string;
          description?: string | null;
          repo_url: string;
          github_repo_id: number;
          status?: ProjectStatus;
          author_id?: string | null;
          deleted_at?: string | null;
        },
        Partial<{
          title: string;
          slug: string;
          description: string | null;
          repo_url: string;
          github_repo_id: number;
          status: ProjectStatus;
          deleted_at: string | null;
        }>
      >;
      courses: Table<
        {
          id: string;
          slug: string;
          name: string;
          degree_type: DegreeType;
          semesters: number;
          area: CourseArea;
          icon: string | null;
          summary: string | null;
          objective: string | null;
          example_project: string | null;
          work_areas: string | null;
          strengths: string | null;
          display_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          slug: string;
          name: string;
          degree_type: DegreeType;
          semesters: number;
          area: CourseArea;
          icon?: string | null;
          summary?: string | null;
          objective?: string | null;
          example_project?: string | null;
          work_areas?: string | null;
          strengths?: string | null;
          display_order?: number;
          created_by?: string | null;
        },
        Partial<{
          slug: string;
          name: string;
          degree_type: DegreeType;
          semesters: number;
          area: CourseArea;
          icon: string | null;
          summary: string | null;
          objective: string | null;
          example_project: string | null;
          work_areas: string | null;
          strengths: string | null;
          display_order: number;
        }>
      >;
      course_curriculum_items: Table<
        { course_id: string; position: number; name: string },
        { course_id: string; position: number; name: string },
        { name?: string }
      >;
      complementary_courses: Table<
        {
          id: string;
          title: string;
          platform: string;
          category: ComplementaryCategory;
          description: string;
          level: string | null;
          duration_label: string | null;
          access_type: AccessType;
          language: string | null;
          url: string;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          title: string;
          platform: string;
          category: ComplementaryCategory;
          description: string;
          level?: string | null;
          duration_label?: string | null;
          access_type: AccessType;
          language?: string | null;
          url: string;
          is_active?: boolean;
          created_by?: string | null;
        },
        Partial<{
          title: string;
          platform: string;
          category: ComplementaryCategory;
          description: string;
          level: string | null;
          duration_label: string | null;
          access_type: AccessType;
          language: string | null;
          url: string;
          is_active: boolean;
        }>
      >;
      complementary_course_tags: Table<
        { complementary_course_id: string; tag: string },
        { complementary_course_id: string; tag: string },
        { tag?: string }
      >;
      library_items: Table<
        {
          id: string;
          title: string;
          slug: string;
          description: string | null;
          display_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        { id?: string; title: string; slug: string; description?: string | null; display_order?: number; created_by?: string | null },
        Partial<{ title: string; slug: string; description: string | null; display_order: number }>
      >;
      library_files: Table<
        {
          id: string;
          library_item_id: string;
          title: string;
          original_name: string;
          b2_file_id: string;
          b2_object_key: string;
          mime_type: string | null;
          size_bytes: number | null;
          display_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          library_item_id: string;
          title: string;
          original_name: string;
          b2_file_id: string;
          b2_object_key: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          display_order?: number;
          created_by?: string | null;
        },
        Partial<{
          library_item_id: string;
          title: string;
          original_name: string;
          mime_type: string | null;
          size_bytes: number | null;
          display_order: number;
        }>
      >;
      calendar_events: Table<
        {
          id: string;
          title: string;
          event_type: CalendarEventType;
          event_date: string;
          start_time: string | null;
          subject: string | null;
          location: string | null;
          description: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          title: string;
          event_type?: CalendarEventType;
          event_date: string;
          start_time?: string | null;
          subject?: string | null;
          location?: string | null;
          description?: string | null;
          created_by?: string | null;
        },
        Partial<{
          title: string;
          event_type: CalendarEventType;
          event_date: string;
          start_time: string | null;
          subject: string | null;
          location: string | null;
          description: string | null;
        }>
      >;
      notices: Table<
        {
          id: string;
          title: string;
          content: string;
          created_by: string | null;
          expires_at: string;
          created_at: string;
          updated_at: string;
        },
        { id?: string; title: string; content: string; created_by?: string | null; expires_at?: string },
        Partial<{ title: string; content: string; expires_at: string }>
      >;
      notice_reads: Table<
        { notice_id: string; profile_id: string; read_at: string },
        { notice_id: string; profile_id: string; read_at?: string },
        Record<string, never>
      >;
      question_categories: Table<
        { id: string; slug: string; label: string; display_order: number; is_active: boolean; created_at: string; updated_at: string },
        { id?: string; slug: string; label: string; display_order?: number; is_active?: boolean },
        Partial<{ slug: string; label: string; display_order: number; is_active: boolean }>
      >;
      questions: Table<
        {
          id: string;
          question: string;
          answer: string | null;
          category_id: string;
          author_id: string | null;
          author_label: string | null;
          visibility: QuestionVisibility;
          answered_by: string | null;
          answered_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          question: string;
          answer?: string | null;
          category_id: string;
          author_id?: string | null;
          author_label?: string | null;
          visibility?: QuestionVisibility;
          answered_by?: string | null;
          answered_at?: string | null;
          created_at?: string;
        },
        Partial<{
          question: string;
          answer: string | null;
          category_id: string;
          visibility: QuestionVisibility;
          author_label: string | null;
          answered_by: string | null;
          answered_at: string | null;
        }>
      >;
      support_messages: Table<
        {
          id: string;
          profile_id: string | null;
          category: SupportCategory;
          message: string;
          status: SupportStatus;
          reply: string | null;
          replied_by: string | null;
          replied_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          profile_id?: string | null;
          category?: SupportCategory;
          message: string;
          status?: SupportStatus;
          reply?: string | null;
          replied_by?: string | null;
          replied_at?: string | null;
          created_at?: string;
        },
        Partial<{
          status: SupportStatus;
          reply: string | null;
          replied_by: string | null;
          replied_at: string | null;
        }>
      >;
    };
    Views: {
      public_questions: {
        Row: {
          id: string;
          question: string;
          answer: string | null;
          category_id: string;
          category: string | null;
          author_name: string;
          created_at: string;
          answered_at: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      consume_access_key: {
        Args: { p_code_hash: string; p_profile_id: string };
        Returns: string;
      };
      is_super_admin: { Args: Record<string, never>; Returns: boolean };
      has_admin_permission: { Args: { p_module: string; p_action: string }; Returns: boolean };
      has_admin_module_access: { Args: { p_module: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Update"];
