// Variáveis de ambiente centralizadas.
// Nada aqui é avaliado em tempo de módulo (build): os getters só lançam
// quando chamados em runtime sem a variável configurada.

export function getSupabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL não configurada.");
  }
  return value.replace(/\/+$/, "");
}

export function getSupabaseAnonKey(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!value) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY não configurada.");
  }
  return value;
}

export function getSupabaseServiceRoleKey(): string {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada.");
  }
  return value;
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

/**
 * E-mail público de suporte e privacidade/LGPD (exibido em /contato, /termos,
 * /privacidade e Configurações). Usa CONTACT_EMAIL; se ausente, cai no
 * SUPER_ADMIN_NOTIFICATION_EMAIL (Gmail dedicado da comunidade). Retorna null
 * quando não configurado ou com formato inválido.
 */
export function getContactEmail(): string | null {
  const raw = (process.env.CONTACT_EMAIL || process.env.SUPER_ADMIN_NOTIFICATION_EMAIL || "").trim();
  if (!raw || raw.length > 254) return null;
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(raw)) return null;
  return raw;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Segredo HMAC do cookie de atividade. Retorna null quando ausente/curto
 * para que o chamador aplique fail-closed (sessão expirada), em vez de
 * derrubar a aplicação inteira em produção.
 */
export function getSessionIdleSecretOrNull(): string | null {
  const value = process.env.SESSION_IDLE_HMAC_SECRET;
  if (!value || value.length < 32) return null;
  return value;
}

export function getSessionIdleSecret(): string {
  const value = getSessionIdleSecretOrNull();
  if (!value) {
    throw new Error("SESSION_IDLE_HMAC_SECRET ausente ou com menos de 32 caracteres.");
  }
  return value;
}

export function getB2Config() {
  const endpoint = process.env.B2_ENDPOINT;
  const bucketName = process.env.B2_BUCKET_NAME;
  const keyId = process.env.B2_APPLICATION_KEY_ID;
  const applicationKey = process.env.B2_APPLICATION_KEY;
  if (!endpoint || !bucketName || !keyId || !applicationKey) {
    throw new Error("Configuração do Backblaze B2 incompleta.");
  }
  const bucketId = process.env.B2_BUCKET_ID || "";
  let region = process.env.B2_REGION || "";
  if (!region) {
    const match = endpoint.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
    region = match?.[1] ?? "us-west-004";
  }
  return {
    endpoint: endpoint.replace(/\/+$/, ""),
    bucketName,
    bucketId,
    keyId,
    applicationKey,
    region,
  };
}

export function hasB2Config(): boolean {
  return Boolean(
    process.env.B2_ENDPOINT &&
      process.env.B2_BUCKET_NAME &&
      process.env.B2_APPLICATION_KEY_ID &&
      process.env.B2_APPLICATION_KEY,
  );
}
