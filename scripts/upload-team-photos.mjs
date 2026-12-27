/**
 * Envia as 8 fotos dos ADMs para o bucket público `public-assets/team/`
 * (processadas com sharp → WebP ≤ 150 KB) e atualiza `team_members.photo_url`.
 *
 * Uso (somente servidor, com SUPABASE_SERVICE_ROLE_KEY em .env.local ou .env):
 *   node scripts/upload-team-photos.mjs
 *
 * Os 2 ADMs sem foto continuam usando as iniciais estilizadas (photo_url NULL).
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const BUCKET = "public-assets";
const TEAM_FOLDER = "team";
const TARGET_BYTES = 150 * 1024;

const PHOTOS = [
  { slug: "gabriel-cunha", member: "Gabriel Cunha" },
  { slug: "douglas-viktor", member: "Douglas Viktor" },
  { slug: "railana", member: "Railana" },
  { slug: "vanessa", member: "Vanessa" },
  { slug: "denis", member: "Denis" },
  { slug: "kauan-oliveira", member: "Kauan Oliveira" },
  { slug: "joao-calil", member: "João Calil" },
  { slug: "viviane-santos", member: "Viviane Santos" },
];

function loadEnvFile(file) {
  if (!existsSync(file)) return;
  const content = readFileSync(file, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.join(ROOT, ".env.local"));
loadEnvFile(path.join(ROOT, ".env"));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local (ou .env).");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function resolvePhotoPath(slug) {
  const candidates = [
    path.join(ROOT, "public", "equipe", `${slug}.jpg`),
    path.join(ROOT, "main", "img", "adms", `${slug}.jpg`),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

async function processToWebp(input) {
  let width = 1200;
  let quality = 82;
  let output = await sharp(input, { failOn: "none" })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer();

  let attempts = 0;
  while (output.length > TARGET_BYTES && quality > 40 && attempts < 8) {
    quality -= 8;
    attempts += 1;
    output = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
  }

  if (output.length > TARGET_BYTES) {
    width = 900;
    quality = 62;
    for (let i = 0; i < 4 && output.length > TARGET_BYTES && quality >= 38; i += 1) {
      output = await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality })
        .toBuffer();
      quality -= 8;
    }
  }

  return output;
}

async function ensureBucket() {
  const { data, error } = await supabase.storage.getBucket(BUCKET);
  if (!error && data) return;
  const { error: createError } = await supabase.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  });
  if (createError && !/already exists/i.test(createError.message ?? "")) {
    throw new Error(`Não foi possível garantir o bucket ${BUCKET}: ${createError.message}`);
  }
}

async function main() {
  await ensureBucket();

  let failures = 0;
  for (const photo of PHOTOS) {
    const sourcePath = resolvePhotoPath(photo.slug);
    if (!sourcePath) {
      console.warn(`[aviso] Foto não encontrada para ${photo.member} (${photo.slug}.jpg); ignorando.`);
      continue;
    }

    try {
      const original = readFileSync(sourcePath);
      const webp = await processToWebp(original);
      const objectPath = `${TEAM_FOLDER}/${photo.slug}.webp`;

      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, webp, {
        contentType: "image/webp",
        upsert: true,
        cacheControl: "31536000",
      });
      if (uploadError) throw new Error(uploadError.message);

      const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
      const publicUrl = publicData?.publicUrl;
      if (!publicUrl) throw new Error("URL pública não retornada pelo Storage.");

      const { data: updated, error: updateError } = await supabase
        .from("team_members")
        .update({ photo_url: publicUrl })
        .eq("name", photo.member)
        .select("id");
      if (updateError) throw new Error(updateError.message);
      if (!updated || updated.length === 0) {
        throw new Error(`Nenhum registro em team_members com name = "${photo.member}".`);
      }

      console.log(`ok ${photo.member}: ${objectPath} (${Math.round(webp.length / 1024)} KB)`);
    } catch (error) {
      failures += 1;
      console.error(`erro ${photo.member}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (failures > 0) {
    console.error(`${failures} foto(s) falharam.`);
    process.exit(1);
  }
  console.log("Fotos da equipe enviadas e team_members.photo_url atualizado.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
