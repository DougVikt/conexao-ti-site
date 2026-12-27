import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { CalendarEventType, ComplementaryCategory, AccessType, CourseArea, DegreeType, ProjectStatus } from "@/types/database";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function safeQuery<T>(fallback: T, fn: (supabase: Supabase) => Promise<T>): Promise<T> {
  try {
    const supabase = await createClient();
    return await fn(supabase);
  } catch (error) {
    console.error("[data] falha ao consultar dados:", error instanceof Error ? error.name : "erro");
    return fallback;
  }
}

/* ----------------------------- Tipos públicos ----------------------------- */

export interface PublicChannel {
  id: string;
  name: string;
  handle: string | null;
  url: string;
  icon: string | null;
  badge: string | null;
  description: string | null;
  cta: string | null;
  display_order: number;
}

export interface PublicPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string;
  created_at: string;
}

export interface CurriculumItem {
  position: number;
  name: string;
}

export interface CourseData {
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
  curriculum: CurriculumItem[];
}

export interface ComplementaryCourseData {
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
  tags: string[];
}

export interface LibraryFileData {
  id: string;
  title: string;
  original_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  display_order: number;
}

export interface LibraryItemData {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  display_order: number;
  files: LibraryFileData[] | null;
}

export interface PublicQuestionData {
  id: string;
  question: string;
  answer: string | null;
  category_id: string;
  category: string | null;
  author_name: string;
  created_at: string;
  answered_at: string | null;
}

export interface QuestionCategoryData {
  id: string;
  slug: string;
  label: string;
  display_order: number;
  is_active: boolean;
}

export interface TeamMemberData {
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
  tags: string[];
}

export interface PublicProjectData {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  repo_url: string;
  github_repo_id: number;
  status: ProjectStatus;
  created_at: string;
}

export interface GlobalCalendarEvent {
  id: string;
  title: string;
  event_type: CalendarEventType;
  event_date: string;
  start_time: string | null;
  subject: string | null;
  location: string | null;
  description: string | null;
}

/* ------------------------------- Consultas -------------------------------- */

export async function getActiveChannels(limit?: number): Promise<PublicChannel[]> {
  return safeQuery<PublicChannel[]>([], async (supabase) => {
    let query = supabase
      .from("social_channels")
      .select("id, name, handle, url, icon, badge, description, cta, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    if (limit) query = query.limit(limit);
    const { data } = await query;
    return data ?? [];
  });
}

export async function getPublishedPosts(limit = 6): Promise<PublicPost[]> {
  return safeQuery<PublicPost[]>([], async (supabase) => {
    const { data } = await supabase
      .from("posts")
      .select("id, title, slug, excerpt, content, cover_image_url, published_at, created_at")
      .is("deleted_at", null)
      .not("published_at", "is", null)
      .order("published_at", { ascending: false })
      .limit(limit);
    return (data ?? []).filter((post): post is PublicPost => Boolean(post.published_at));
  });
}

export async function getCoursesWithCurriculum(): Promise<CourseData[]> {
  return safeQuery<CourseData[]>([], async (supabase) => {
    const [{ data: courses }, { data: items }] = await Promise.all([
      supabase
        .from("courses")
        .select(
          "id, slug, name, degree_type, semesters, area, icon, summary, objective, example_project, work_areas, strengths, display_order",
        )
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("course_curriculum_items")
        .select("course_id, position, name")
        .order("position", { ascending: true }),
    ]);
    const byCourse = new Map<string, CurriculumItem[]>();
    for (const item of items ?? []) {
      const list = byCourse.get(item.course_id) ?? [];
      list.push({ position: item.position, name: item.name });
      byCourse.set(item.course_id, list);
    }
    return (courses ?? []).map((course) => ({
      ...course,
      curriculum: byCourse.get(course.id) ?? [],
    }));
  });
}

export async function getComplementaryCoursesWithTags(activeOnly = true): Promise<ComplementaryCourseData[]> {
  return safeQuery<ComplementaryCourseData[]>([], async (supabase) => {
    let query = supabase
      .from("complementary_courses")
      .select(
        "id, title, platform, category, description, level, duration_label, access_type, language, url, is_active",
      )
      .order("title", { ascending: true });
    if (activeOnly) query = query.eq("is_active", true);
    const [{ data: courses }, { data: tags }] = await Promise.all([
      query,
      supabase.from("complementary_course_tags").select("complementary_course_id, tag").order("tag"),
    ]);
    const byCourse = new Map<string, string[]>();
    for (const tag of tags ?? []) {
      const list = byCourse.get(tag.complementary_course_id) ?? [];
      list.push(tag.tag);
      byCourse.set(tag.complementary_course_id, list);
    }
    return (courses ?? []).map((course) => ({
      ...course,
      tags: byCourse.get(course.id) ?? [],
    }));
  });
}

export async function getPublicProjects(): Promise<PublicProjectData[]> {
  return safeQuery<PublicProjectData[]>([], async (supabase) => {
    const { data } = await supabase
      .from("projects")
      .select("id, title, slug, description, repo_url, github_repo_id, status, created_at")
      .is("deleted_at", null)
      .neq("status", "arquivado")
      .order("created_at", { ascending: false })
      .limit(100);
    return data ?? [];
  });
}

export async function getLibraryItems(options: { includeFiles: boolean }): Promise<LibraryItemData[]> {
  return safeQuery<LibraryItemData[]>([], async (supabase) => {
    const { data: items } = await supabase
      .from("library_items")
      .select("id, title, slug, description, display_order")
      .order("display_order", { ascending: true })
      .order("title", { ascending: true });
    if (!items) return [];
    if (!options.includeFiles) {
      return items.map((item) => ({ ...item, files: null }));
    }
    const { data: files } = await supabase
      .from("library_files")
      .select("id, library_item_id, title, original_name, mime_type, size_bytes, display_order")
      .order("display_order", { ascending: true })
      .order("title", { ascending: true });
    const byItem = new Map<string, LibraryFileData[]>();
    for (const file of files ?? []) {
      const list = byItem.get(file.library_item_id) ?? [];
      const { library_item_id: _itemId, ...rest } = file;
      void _itemId;
      list.push(rest);
      byItem.set(file.library_item_id, list);
    }
    return items.map((item) => ({ ...item, files: byItem.get(item.id) ?? [] }));
  });
}

export async function getPublicQuestions(): Promise<PublicQuestionData[]> {
  // A view public_questions é security_invoker e resolve o nome do autor via
  // profiles (cuja RLS não libera leitura para anon). Consultamos a view no
  // servidor com service_role: ela só expõe visibility = 'public' e colunas
  // selecionadas, e profiles continua inacessível pelo browser.
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("public_questions")
      .select("id, question, answer, category_id, category, author_name, created_at, answered_at")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[data] falha ao consultar dúvidas públicas:", error.code);
      return [];
    }
    return data ?? [];
  } catch (error) {
    console.error("[data] falha ao consultar dúvidas públicas:", error instanceof Error ? error.name : "erro");
    return [];
  }
}

export async function getQuestionCategories(activeOnly = true): Promise<QuestionCategoryData[]> {
  return safeQuery<QuestionCategoryData[]>([], async (supabase) => {
    let query = supabase
      .from("question_categories")
      .select("id, slug, label, display_order, is_active")
      .order("display_order", { ascending: true })
      .order("label", { ascending: true });
    if (activeOnly) query = query.eq("is_active", true);
    const { data } = await query;
    return data ?? [];
  });
}

export async function getTeamMembers(activeOnly = true): Promise<TeamMemberData[]> {
  return safeQuery<TeamMemberData[]>([], async (supabase) => {
    let query = supabase
      .from("team_members")
      .select("id, name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    if (activeOnly) query = query.eq("is_active", true);
    const [{ data: members }, { data: tags }] = await Promise.all([
      query,
      supabase.from("team_member_tags").select("team_member_id, tag").order("tag"),
    ]);
    const byMember = new Map<string, string[]>();
    for (const tag of tags ?? []) {
      const list = byMember.get(tag.team_member_id) ?? [];
      list.push(tag.tag);
      byMember.set(tag.team_member_id, list);
    }
    return (members ?? []).map((member) => ({ ...member, tags: byMember.get(member.id) ?? [] }));
  });
}
