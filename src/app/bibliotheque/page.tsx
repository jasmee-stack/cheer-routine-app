import type { Metadata } from "next";
import Link from "next/link";
import { MentionNonOfficielle } from "@/components/MentionNonOfficielle";
import type { Bibliotheque, Divisions } from "@/moteur/bibliotheque";
import bibliotheque from "../../../donnees/bibliotheque-skills.json";
import divisions from "../../../donnees/divisions-international.json";
import { ExplorateurSkills } from "./ExplorateurSkills";

export const metadata: Metadata = { title: "Bibliothèque de skills · Cheer Routine" };

export default function PageBibliotheque() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm underline">
        ← Accueil
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Bibliothèque de skills</h1>
        <p className="text-sm opacity-80">
          Choisis la division et le niveau de ton équipe : la liste montre les skills autorisés.
        </p>
      </header>
      <MentionNonOfficielle />
      <p className="rounded-lg border border-sky-300 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Version de travail : les niveaux et les effectifs ont été saisis d&apos;après les règles
        officielles mais n&apos;ont pas encore été relus par un juge expert. Vérifie toujours la
        règle officielle avant une compétition.
      </p>
      <ExplorateurSkills
        bibliotheque={bibliotheque as Bibliotheque}
        divisions={divisions as Divisions}
      />
    </main>
  );
}
