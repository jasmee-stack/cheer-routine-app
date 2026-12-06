import type { Metadata } from "next";
import Link from "next/link";
import { MentionNonOfficielle } from "@/components/MentionNonOfficielle";
import type { Bareme } from "@/moteur/score";
import bareme from "../../../donnees/score-united-international.json";
import { EstimateurScore } from "./EstimateurScore";

export const metadata: Metadata = { title: "Estimer le score · Cheer Routine" };

export default function PageScore() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm underline">
        ← Accueil
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Estimer le score</h1>
        <p className="text-sm opacity-80">
          Indique ton niveau, ton effectif et, pour chaque catégorie, combien d&apos;athlètes
          réalisent des skills du niveau. Le score se met à jour tout seul.
        </p>
      </header>
      <MentionNonOfficielle />
      <p className="rounded-lg border border-sky-300 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Première version : les plafonds viennent des feuilles United Scoring International
        2026-2027, mais les points de chaque palier et les retraits d&apos;exécution sont des
        hypothèses. Ils seront ajustés avec de vraies feuilles de score.
      </p>
      <EstimateurScore bareme={bareme as Bareme} />
    </main>
  );
}
