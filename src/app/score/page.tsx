import type { Metadata } from "next";
import Link from "next/link";
import { MentionNonOfficielle } from "@/components/MentionNonOfficielle";
import type { Bibliotheque } from "@/moteur/bibliotheque";
import type { Bareme } from "@/moteur/score";
import bibliotheque from "../../../donnees/bibliotheque-skills.json";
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
          Ajoute les skills de ta routine, catégorie par catégorie, avec le nombre de groupes ou
          d&apos;athlètes qui les réalisent. L&apos;app calcule la difficulté, le score avec une exécution parfaite et te dit quoi ajouter pour aller chercher le maximum. Prochaine étape :
          l&apos;éditeur de routine en 8-counts remplira cet écran pour toi.
        </p>
      </header>
      <MentionNonOfficielle />
      <p className="rounded-lg border border-sky-300 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Version de travail : le barème a été recalé sur de vraies feuilles de score United Scoring
        (décembre 2026), mais il n&apos;a pas encore été relu par un juge. Vérifie toujours avec
        les règles officielles.
      </p>
      <EstimateurScore bareme={bareme as Bareme} skills={(bibliotheque as Bibliotheque).skills} />
    </main>
  );
}
