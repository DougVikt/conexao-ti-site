/** Formato mínimo de erro retornado pelo supabase-js (PostgrestError). */
export interface SupabaseErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

export interface SiteSettingsSnapshot {
  key: string;
  value: string;
  updated_at: string;
}
