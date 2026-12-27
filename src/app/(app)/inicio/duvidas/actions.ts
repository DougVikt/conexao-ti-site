"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { mapDatabaseError, runAsActiveProfile, zodResult } from "@/lib/actions/helpers";
import { formString } from "@/lib/form-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
import { questionSubmissionSchema } from "@/lib/validations/community";

const RATE_LIMIT_MESSAGE = "Muitas perguntas enviadas em pouco tempo. Aguarde alguns minutos e tente novamente.";

/** Envio de pergunta por usuário ativo: nasce com visibility = 'admins' e sem resposta. */
export async function submitQuestionAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const ip = await getClientIp();
    const [userLimit, ipLimit] = await Promise.all([
      checkRateLimit("question:user", profile.id, 5, 600),
      checkRateLimit("question:ip", ip, 15, 600),
    ]);
    if (!userLimit.success || !ipLimit.success) {
      return fail(RATE_LIMIT_MESSAGE, "rate_limited");
    }

    const parsed = questionSubmissionSchema.safeParse({
      category_id: formString(formData, "category_id"),
      question: formString(formData, "question"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { data: category } = await supabase
      .from("question_categories")
      .select("id, is_active")
      .eq("id", parsed.data.category_id)
      .maybeSingle();
    if (!category || !category.is_active) {
      return fail("Selecione uma categoria válida.", "validation_error", {
        category_id: "Categoria inválida ou indisponível.",
      });
    }

    const { error } = await supabase.from("questions").insert({
      category_id: category.id,
      question: parsed.data.question,
      author_id: profile.id,
      visibility: "admins",
    });
    if (error) return mapDatabaseError(error);

    revalidatePath("/inicio/duvidas");
    return {
      ok: true,
      message: "Pergunta enviada! Nossa equipe vai analisar e responder em breve. Você não poderá editá-la nem excluí-la depois.",
    };
  });
}
