import Link from "next/link";
import { MentionNonOfficielle } from "@/components/MentionNonOfficielle";

export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Cheer Routine</h1>
        <p className="text-lg">
          Construis ta routine en 8-counts, estime son score et vérifie sa
          légalité avant la compétition.
        </p>
      </header>

      <MentionNonOfficielle />

      <Link
        href="/bibliotheque"
        className="flex min-h-12 items-center justify-center rounded-lg bg-violet-700 px-4 font-semibold text-white"
      >
        Bibliothèque de skills
      </Link>

      <Link
        href="/score"
        className="flex min-h-12 items-center justify-center rounded-lg border-2 border-violet-700 px-4 font-semibold text-violet-700"
      >
        Estimer le score
      </Link>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Périmètre de la première version</h2>
        <ul className="list-disc pl-5">
          <li>Divisions U12, U16 et U18 International</li>
          <li>Niveaux 1 à 3</li>
          <li>Référentiel : United Scoring International</li>
          <li>Score de la routine seule, sans classement</li>
        </ul>
      </section>

      <p className="text-sm opacity-70">
        L&apos;application est en construction. Les fonctions arrivent une par
        une.
      </p>
    </main>
  );
}
