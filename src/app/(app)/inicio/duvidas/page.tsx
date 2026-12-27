import type { Metadata } from "next";
import { QuestionsView } from "@/components/content/questions-view";
import { QuestionForm } from "@/components/member/question-form";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getPublicQuestions, getQuestionCategories } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Dúvidas — Conexão TI",
};

export default async function InicioDuvidasPage() {
  await requireActiveProfileOrRedirect("/inicio/duvidas");
  const [questions, categories] = await Promise.all([getPublicQuestions(), getQuestionCategories(true)]);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Comunidade
        </p>
        <h1 className="page-title mt-2">Dúvidas</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
          Consulte as respostas publicadas pela equipe ou envie sua própria pergunta para os administradores.
        </p>
      </header>

      <QuestionForm categories={categories} />

      <section className="flex flex-col gap-4" aria-labelledby="faq-title">
        <h2 id="faq-title" className="font-title text-xl font-bold text-white">
          Perguntas frequentes
        </h2>
        <QuestionsView questions={questions} categories={categories} />
      </section>
    </div>
  );
}
