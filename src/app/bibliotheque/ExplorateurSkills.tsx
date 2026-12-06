"use client";

import { useState } from "react";
import {
  filtrerSkills,
  type Bibliotheque,
  type Divisions,
  type Statut,
  type TypeSkill,
} from "@/moteur/bibliotheque";

const TYPES: Record<TypeSkill, string> = {
  stunt: "Stunts",
  pyramide: "Pyramides",
  toss: "Tosses",
  tumbling_debout: "Tumbling debout",
  tumbling_couru: "Tumbling couru",
  saut: "Sauts",
};

const ROLES: Record<string, string> = {
  base: "base",
  back_spot: "back spot",
  front_spot: "front spot",
  flyer: "flyer",
  tumbler: "tumbler",
};

const STATUTS: Record<Statut, string> = {
  brouillon: "Brouillon",
  a_verifier: "À vérifier par un juge expert",
  verifiee: "Vérifiée",
  incoherente: "Sources contradictoires",
};

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 && !mot.endsWith("s") ? "s" : ""}`;

function texteRoles(roles: Partial<Record<string, number>>) {
  const parts = Object.entries(roles).map(([r, n]) => pluriel(n ?? 1, ROLES[r] ?? r));
  return parts.length ? parts.join(", ") : "Tout athlète";
}

const duree = (s: number) => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`;

const bouton = (actif: boolean) =>
  `min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${
    actif ? "border-violet-700 bg-violet-700 text-white" : "border-gray-300 dark:border-gray-600"
  }`;

export function ExplorateurSkills({
  bibliotheque,
  divisions,
}: {
  bibliotheque: Bibliotheque;
  divisions: Divisions;
}) {
  const [codeDivision, setCodeDivision] = useState(divisions.divisions[0].code);
  const [niveau, setNiveau] = useState(1);
  const [type, setType] = useState<TypeSkill | undefined>();
  const [recherche, setRecherche] = useState("");

  const division = divisions.divisions.find((d) => d.code === codeDivision)!;
  const niveauValide = division.niveaux.includes(niveau) ? niveau : division.niveaux[0];
  const skills = filtrerSkills(bibliotheque.skills, { niveau: niveauValide, type, recherche });
  const nomDe = (code: string) => bibliotheque.skills.find((s) => s.code === code)?.nom ?? code;
  const sourceDe = (id: string, sources = bibliotheque.sources) => sources.find((s) => s.id === id);
  const sourceDivision = sourceDe(division.source, divisions.sources);
  const typesPresents = (Object.keys(TYPES) as TypeSkill[]).filter((t) =>
    bibliotheque.skills.some((s) => s.type === t),
  );

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Mon équipe" className="flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Division</legend>
          <div className="flex flex-wrap gap-2">
            {divisions.divisions.map((d) => (
              <button
                key={d.code}
                type="button"
                aria-pressed={d.code === codeDivision}
                className={bouton(d.code === codeDivision)}
                onClick={() => setCodeDivision(d.code)}
              >
                {d.libelle}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Niveau</legend>
          <div className="flex flex-wrap gap-2">
            {division.niveaux.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === niveauValide}
                className={bouton(n === niveauValide)}
                onClick={() => setNiveau(n)}
              >
                Niveau {n}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="rounded-lg border border-gray-200 p-4 text-sm dark:border-gray-700">
          <p className="font-semibold">{division.libelle}, niveau {niveauValide}</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            <li>
              Effectif : {division.effectif.min} à {division.effectif.max} athlètes
            </li>
            <li>Durée maximale : {duree(division.duree_max_s)}</li>
            <li>
              Nés entre {division.annees_naissance.de} et {division.annees_naissance.a}
            </li>
          </ul>
          {division.note && <p className="mt-2 opacity-80">{division.note}</p>}
          <p className="mt-2 text-xs opacity-70">
            {STATUTS[division.statut]}.{" "}
            {sourceDivision && (
              <a className="underline" href={sourceDivision.url} target="_blank" rel="noreferrer">
                Source : {sourceDivision.titre}
              </a>
            )}
          </p>
        </div>
      </section>

      <section aria-label="Skills" className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Rechercher un skill</span>
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="ex. extension, back tuck…"
            className="min-h-11 rounded-lg border border-gray-300 bg-transparent px-3 text-base dark:border-gray-600"
          />
        </label>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Type de skill">
          <button type="button" aria-pressed={!type} className={bouton(!type)} onClick={() => setType(undefined)}>
            Tous
          </button>
          {typesPresents.map((t) => (
            <button key={t} type="button" aria-pressed={type === t} className={bouton(type === t)} onClick={() => setType(t)}>
              {TYPES[t]}
            </button>
          ))}
        </div>

        <p aria-live="polite" className="text-sm opacity-80">
          {skills.length === 0
            ? "Aucun skill ne correspond à ces filtres."
            : `${pluriel(skills.length, "skill")} autorisé${skills.length > 1 ? "s" : ""} au niveau ${niveauValide}`}
        </p>

        <ul className="flex flex-col gap-2">
          {skills.map((s) => {
            const source = sourceDe(s.source);
            return (
              <li key={s.code}>
                <details className="rounded-lg border border-gray-200 dark:border-gray-700">
                  <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-3">
                    <span className="font-medium">{s.nom}</span>
                    <span className="shrink-0 text-xs opacity-70">
                      {TYPES[s.type]} · niv. {s.niveau_min}+
                    </span>
                  </summary>
                  <div className="flex flex-col gap-2 border-t border-gray-200 px-4 py-3 text-sm dark:border-gray-700">
                    <p>{s.description}</p>
                    <p>
                      <span className="font-semibold">Qui : </span>
                      {texteRoles(s.roles_requis)}
                    </p>
                    {s.prerequis.length > 0 && (
                      <p>
                        <span className="font-semibold">À maîtriser avant : </span>
                        {s.prerequis.map(nomDe).join(", ")}
                      </p>
                    )}
                    {s.variantes.length > 0 && (
                      <p>
                        <span className="font-semibold">Variantes : </span>
                        {s.variantes.map(nomDe).join(", ")}
                      </p>
                    )}
                    {s.note && <p className="opacity-80">{s.note}</p>}
                    <p className="text-xs opacity-70">
                      {STATUTS[s.statut]}.{" "}
                      {source && (
                        <a className="underline" href={source.url} target="_blank" rel="noreferrer">
                          Règle officielle : {source.titre}
                        </a>
                      )}
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
