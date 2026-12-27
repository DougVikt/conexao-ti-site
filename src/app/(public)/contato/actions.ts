"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { mapDatabaseError, runAsActiveProfile, zodResult } from "@/lib/actions/helpers";
import { formString } from "@/lib/form-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { sendSupportRequestNotificationEmail } from "@/lib/resend";
import { supportCategoryLabel } from "@/lib/support";
import { createClient } from "@/lib/supabase/server";
import { supportMessageSchema } from "@/lib/validations/community";

const RATE_LIMIT_MESSAGE = "Muitas mensagens enviadas em pouco tempo. Aguarde alguns minutos e tente novamente.";

/**
 * Envio de suporte/feedback por membro ativo (página /contato).
 * A mensagem nasce com status 'aberto'; a administração responde no painel.
 */
export async function submitSupportMessageAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const ip = await getClientIp();
    const [userLimit, ipLimit] = await Promise.all([
      checkRateLimit("support:user", profile.id, 5, 600),
      checkRateLimit("support:ip", ip, 15, 600),
    ]);
    if (!userLimit.success || !ipLimit.success) {
      return fail(RATE_LIMIT_MESSAGE, "rate_limited");
    }

    const parsed = supportMessageSchema.safeParse({
      category: formString(formData, "category"),
      message: formString(formData, "message"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { error } = await supabase.from("support_messages").insert({
      profile_id: profile.id,
      category: parsed.data.category,
      message: parsed.data.message,
      status: "aberto",
    });
    if (error) return mapDatabaseError(error);

    // Aviso interno é best-effort: nunca impede o envio da solicitação.
    try {
      await sendSupportRequestNotificationEmail({
        authorName: profile.fullName,
        authorEmail: profile.email,
        categoryLabel: supportCategoryLabel(parsed.data.category),
        message: parsed.data.message,
      });
    } catch (emailError) {
      console.error("[support] falha ao notificar administração", emailError instanceof Error ? emailError.name : "erro");
    }

    revalidatePath("/contato");
    revalidatePath("/admin/suporte");
    return {
      ok: true,
      message:
        "Mensagem enviada! Nossa equipe vai analisar e responder por aqui. Acompanhe as respostas nesta página.",
    };
  });
}
