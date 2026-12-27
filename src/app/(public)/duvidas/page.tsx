import type { Metadata } from "next";
import Link from "next/link";
import { QuestionsView } from "@/components/content/questions-view";
import { getPublicQuestions, getQuestionCategories } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.duvidas, path: "/duvidas" });

export default async function DuvidasPage() {
  const [questions, categories] = await Promise.all([getPublicQuestions(), getQuestionCategories(true)]);

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Perguntas frequentes</span>
        </div>
        <h1 className="hero-title-gradient">Dúvidas e Respostas</h1>
        <p className="hero-subtitle mt-4">
          Perguntas feitas pelos alunos e respostas da coordenação. Use os filtros para buscar por categoria ou
          palavra-chave.
        </p>
        <div className="mt-5">
          <Link href="/login?next=%2Finicio%2Fduvidas" className="btn-cta-primary btn-sm">
            <i className="bi bi-patch-question" aria-hidden="true" /> Entrar para enviar uma pergunta
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="duvidas-lista-titulo">
        <div className="section-eyebrow">
          <span className="section-eyebrow__num">02</span>
          <span className="section-eyebrow__line" />
          <span>Perguntas respondidas</span>
        </div>
        <h2 id="duvidas-lista-titulo" className="sr-only">
          Perguntas respondidas
        </h2>
        <QuestionsView questions={questions} categories={categories} />
      </section>
    </div>
  );
}
