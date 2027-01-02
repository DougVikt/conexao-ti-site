// test de conexão com o banco supabase
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function testConnection() {
  const { data, error } = await supabase
    .from("public_questions")  // tabela plublica 
    .select("*")
    .limit(1);

  if (error) {
    console.error("ERROR:", error.message);
    process.exit(1);
  }
  console.log("Conexão Realizada com Sucesso !");
  console.log("Data:", data);
}

testConnection();

// Execução : npx tsx testSupabase.ts