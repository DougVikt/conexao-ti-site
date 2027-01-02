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
  | "support"
  | "forum";
export type ForumTopicType = "discussao" | "duvida" | "tutorial" | "material" | "projeto";
export type ForumNotificationType = "resposta" | "acompanhado";
export type ForumReportStatus = "aberta" | "resolvida";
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

export interface ForumAuthorRow {
  id: string;
  full_name: string;
  avatar_url: string;
  profile_type: ProfileType;
  bio: string;
  signature: string;
  joined_at: string;
}

export interface ForumMemberRow extends ForumAuthorRow {
  total_count: number;
}

export interface ForumRecentPostRow {
  post_id: string;
  topic_id: string;
  topic_title: string;
  category_name: string;
  category_slug: string;
  created_at: string;
}

export interface ForumIndexStatRow {
  category_id: string;
  topic_count: number;
  post_count: number;
  last_post_id: string | null;
  last_post_topic_id: string | null;
  last_post_title: string | null;
  last_post_created_at: string | null;
  last_post_author_id: string | null;
}

export interface ForumGlobalStatsRow {
  members: number;
  topics: number;
  posts: number;
  newest_member_id: string | null;
  newest_member_name: string | null;
}

export interface ForumStorageStatusRow {
  used_bytes: number;
  limit_bytes: number;
  percent: number;
  is_warning: boolean;
  is_blocked: boolean;
}

export interface ForumTopicListRow {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  parent_id: string | null;
  parent_name: string | null;
  parent_slug: string | null;
  author_id: string | null;
  title: string;
  type: ForumTopicType;
  is_pinned: boolean;
  is_locked: boolean;
  is_solved: boolean;
  is_hidden: boolean;
  is_announcement: boolean;
  moved_from: string | null;
  moved_from_name: string | null;
  created_at: string;
  last_post_id: string | null;
  last_post_at: string | null;
  last_post_author_id: string | null;
  replies: number;
  tags: string[];
  total_count: number;
}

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
      forum_profiles: Table<
        { profile_id: string; bio: string; signature: string; created_at: string; updated_at: string },
        { profile_id: string; bio?: string; signature?: string },
        Partial<{ bio: string; signature: string }>
      >;
      forum_categories: Table<
        {
          id: string;
          parent_id: string | null;
          slug: string;
          name: string;
          description: string;
          rules: string;
          position: number;
          is_hidden: boolean;
          is_archived: boolean;
          staff_only: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          parent_id?: string | null;
          slug: string;
          name: string;
          description?: string;
          rules?: string;
          position?: number;
          is_hidden?: boolean;
          is_archived?: boolean;
          staff_only?: boolean;
        },
        Partial<{
          parent_id: string | null;
          slug: string;
          name: string;
          description: string;
          rules: string;
          position: number;
          is_hidden: boolean;
          is_archived: boolean;
          staff_only: boolean;
        }>
      >;
      forum_topics: Table<
        {
          id: string;
          category_id: string;
          author_id: string | null;
          title: string;
          type: ForumTopicType;
          is_pinned: boolean;
          is_locked: boolean;
          is_solved: boolean;
          is_announcement: boolean;
          is_hidden: boolean;
          moved_from: string | null;
          solved_at: string | null;
          solved_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          category_id: string;
          author_id?: string | null;
          title: string;
          type?: ForumTopicType;
          is_pinned?: boolean;
          is_locked?: boolean;
          is_solved?: boolean;
          is_announcement?: boolean;
          is_hidden?: boolean;
          moved_from?: string | null;
          solved_at?: string | null;
          solved_by?: string | null;
        },
        Partial<{
          category_id: string;
          title: string;
          type: ForumTopicType;
          is_pinned: boolean;
          is_locked: boolean;
          is_solved: boolean;
          is_announcement: boolean;
          is_hidden: boolean;
          moved_from: string | null;
          solved_at: string | null;
          solved_by: string | null;
        }>
      >;
      forum_posts: Table<
        {
          id: string;
          topic_id: string;
          author_id: string | null;
          body: string;
          reply_to: string | null;
          is_hidden: boolean;
          edited_at: string | null;
          edited_by: string | null;
          created_at: string;
        },
        {
          id?: string;
          topic_id: string;
          author_id?: string | null;
          body: string;
          reply_to?: string | null;
          is_hidden?: boolean;
          edited_at?: string | null;
          edited_by?: string | null;
        },
        Partial<{
          body: string;
          reply_to: string | null;
          is_hidden: boolean;
          edited_at: string | null;
          edited_by: string | null;
        }>
      >;
      forum_tags: Table<
        { id: string; name: string; created_at: string },
        { id?: string; name: string },
        Partial<{ name: string }>
      >;
      forum_topic_tags: Table<
        { topic_id: string; tag_id: string },
        { topic_id: string; tag_id: string },
        Record<string, never>
      >;
      forum_reactions: Table<
        { topic_id: string; profile_id: string; created_at: string },
        { topic_id: string; profile_id: string; created_at?: string },
        Record<string, never>
      >;
      forum_bookmarks: Table<
        { topic_id: string; profile_id: string; created_at: string },
        { topic_id: string; profile_id: string; created_at?: string },
        Record<string, never>
      >;
      forum_subscriptions: Table<
        { topic_id: string; profile_id: string; created_at: string },
        { topic_id: string; profile_id: string; created_at?: string },
        Record<string, never>
      >;
      forum_notifications: Table<
        {
          id: string;
          profile_id: string;
          actor_id: string | null;
          topic_id: string;
          post_id: string;
          type: ForumNotificationType;
          read_at: string | null;
          created_at: string;
        },
        {
          id?: string;
          profile_id: string;
          actor_id?: string | null;
          topic_id: string;
          post_id: string;
          type: ForumNotificationType;
          read_at?: string | null;
          created_at?: string;
        },
        Partial<{ read_at: string | null }>
      >;
      forum_reports: Table<
        {
          id: string;
          post_id: string | null;
          reporter_id: string | null;
          reason: string;
          status: ForumReportStatus;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
        },
        {
          id?: string;
          post_id?: string | null;
          reporter_id?: string | null;
          reason: string;
          status?: ForumReportStatus;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        },
        Partial<{
          status: ForumReportStatus;
          resolved_by: string | null;
          resolved_at: string | null;
        }>
      >;
      forum_warnings: Table<
        { id: string; user_id: string | null; moderator_id: string | null; reason: string; created_at: string },
        { id?: string; user_id?: string | null; moderator_id?: string | null; reason: string; created_at?: string },
        Record<string, never>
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
      forum_storage_status: { Args: Record<string, never>; Returns: ForumStorageStatusRow[] };
      forum_authors: { Args: { p_ids: string[] }; Returns: ForumAuthorRow[] };
      forum_members: {
        Args: { p_search?: string | null; p_limit?: number; p_offset?: number };
        Returns: ForumMemberRow[];
      };
      forum_member_recent_posts: {
        Args: { p_profile_id: string; p_limit?: number };
        Returns: ForumRecentPostRow[];
      };
      forum_index_stats: { Args: Record<string, never>; Returns: ForumIndexStatRow[] };
      forum_global_stats: { Args: Record<string, never>; Returns: ForumGlobalStatsRow[] };
      forum_list_topics: {
        Args: {
          p_category_id?: string | null;
          p_search?: string | null;
          p_filter?: string | null;
          p_type?: string | null;
          p_list?: string | null;
          p_tag?: string | null;
          p_sort?: string | null;
          p_page?: number;
          p_size?: number;
          p_pinned_first?: boolean;
        };
        Returns: ForumTopicListRow[];
      };
      forum_post_page: {
        Args: { p_post_id: string; p_page_size?: number };
        Returns: number;
      };
      forum_create_topic: {
        Args: {
          p_category_id: string;
          p_title: string;
          p_body: string;
          p_type?: string;
          p_tags?: string[];
        };
        Returns: string;
      };
      forum_create_reply: {
        Args: { p_topic_id: string; p_body: string; p_reply_to?: string | null };
        Returns: string;
      };
      forum_edit_post: {
        Args: { p_post_id: string; p_body: string; p_title?: string | null };
        Returns: undefined;
      };
      forum_moderate_topic: {
        Args: { p_topic_id: string; p_action: string; p_value?: string | null };
        Returns: undefined;
      };
      forum_set_topic_solved: {
        Args: { p_topic_id: string; p_solved: boolean };
        Returns: undefined;
      };
      forum_moderate_post: {
        Args: { p_post_id: string; p_action: string };
        Returns: undefined;
      };
      forum_delete_post: { Args: { p_post_id: string }; Returns: string };
      forum_delete_topic: { Args: { p_topic_id: string }; Returns: undefined };
      forum_warn_user: { Args: { p_user_id: string; p_reason: string }; Returns: string };
      forum_report_post: { Args: { p_post_id: string; p_reason: string }; Returns: string };
      cleanup_forum_notifications: { Args: Record<string, never>; Returns: number };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Update"];
