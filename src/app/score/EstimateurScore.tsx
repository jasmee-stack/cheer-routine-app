"use client";

import { useState } from "react";
import { filtrerSkills, type Confiance, type Skill } from "@/moteur/bibliotheque";
import { estimerScore, type Bareme, type Element, type TypeQuantite } from "@/moteur/score";

const nombre = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

const CONFIANCE: Record<Confiance, string> = {
  faible: "Confiance faible",
  moyenne: "Confiance moyenne",
  elevee: "Confiance élevée",
};

const UNITE: Record<TypeQuantite, [string, string]> = {
  building: ["groupe", "groupes"],
  tumbling: ["athlète", "athlètes"],
};
const unite = (n: number, t: TypeQuantite) => `${n} ${UNITE[t][n > 1 ? 1 : 0]}`;

const bouton = (actif: boolean) =>
  `min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium disabled:opacity-40 ${
    actif ? "border-violet-700 bg-violet-700 text-white" : "border-gray-300 dark:border-gray-600"
  }`;

function Compteur({ valeur, min, max, libelle, onChange }: {
  valeur: number; min: number; max: number; libelle: string; onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={libelle}>
      <button type="button" aria-label={`${libelle} : un de moins`} className={bouton(false)} disabled={valeur <= min} onClick={() => onChange(valeur - 1)}>
        −
      </button>
      <span className="min-w-8 text-center text-lg font-bold" aria-live="polite">{valeur}</span>
      <button type="button" aria-label={`${libelle} : un de plus`} className={bouton(false)} disabled={valeur >= max} onClick={() => onChange(valeur + 1)}>
        +
      </button>
    </div>
  );
}

export function EstimateurScore({ bareme, skills }: { bareme: Bareme; skills: Skill[] }) {
  const niveaux = [...new Set(bareme.categories.flatMap((c) => c.niveaux))].sort();
  const effMin = Math.min(...bareme.quantites.map((q) => q.effectif.min));
  const effMax = Math.max(...bareme.quantites.map((q) => q.effectif.max));
  const [niveau, setNiveau] = useState(niveaux[0]);
  const [effectif, setEffectif] = useState(20);
  const [elements, setElements] = useState<Partial<Record<string, Element[]>>>({});

  const r = estimerScore(bareme, skills, { niveau, effectif, elements });
  const sourceDe = (id: string) => bareme.sources.find((s) => s.id === id);
  const nomDe = (code: string) => skills.find((s) => s.code === code)?.nom ?? code;
  const changer = (cat: string, liste: Element[]) => setElements({ ...elements, [cat]: liste });

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Mon équipe" className="flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Niveau</legend>
          <div className="flex flex-wrap gap-2">
            {niveaux.map((n) => (
              <button key={n} type="button" aria-pressed={n === niveau} className={bouton(n === niveau)} onClick={() => setNiveau(n)}>
                Niveau {n}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">Nombre d&apos;athlètes</span>
          <Compteur valeur={effectif} min={effMin} max={effMax} libelle="Nombre d'athlètes" onChange={setEffectif} />
        </div>
      </section>

      <section aria-label="Score estimé" className="sticky top-0 z-10 rounded-lg border border-violet-300 bg-violet-50 px-4 py-3 text-violet-950 shadow-sm">
        <p className="text-sm">Difficulté de ta routine</p>
        <p className="text-3xl font-bold" aria-live="polite">
          {nombre(r.difficulte.points)} <span className="text-base font-normal">/ {nombre(r.difficulte.max)}</span>
        </p>
        <p className="mt-1 text-sm">
          {r.parfait !== undefined ? (
            <>
              Score global avec une exécution parfaite : <strong>{nombre(r.parfait)}</strong> / {nombre(r.plafond)}
            </>
          ) : (
            "Score global non déterminable : une règle doit d'abord être vérifiée."
          )}
        </p>
        <p className="mt-1 text-xs opacity-80">
          {CONFIANCE[r.confiance]} · {bareme.version} · avant déductions · danse, formations, créativité et showmanship comptés au maximum
        </p>
      </section>

      {r.alertes.length > 0 && (
        <ul className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {r.alertes.map((a) => <li key={a}>{a}</li>)}
        </ul>
      )}

      <ul className="flex flex-col gap-3">
        {r.categories.map((res) => {
          const cat = bareme.categories.find((c) => c.code === res.code)!;
          const source = sourceDe(cat.source);
          const liste = elements[cat.code] ?? [];
          return (
            <li key={res.code} className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-semibold">{res.nom}</h2>
                <span className="shrink-0 text-sm">
                  {res.difficulte ? (
                    <>
                      <strong>{nombre(res.difficulte.points)}</strong> / {nombre(res.difficulte.max)} en difficulté
                    </>
                  ) : (
                    <>Jusqu&apos;à {nombre(res.plafond)}</>
                  )}
                </span>
              </div>

              {cat.mode === "calcule" && (
                <>
                  {r.quantite && (
                    <p className="text-xs opacity-70">
                      Pour {effectif} athlètes : la majorité = {unite(r.quantite[cat.quantite].majorite, cat.quantite)}, la plupart ={" "}
                      {unite(r.quantite[cat.quantite].la_plupart, cat.quantite)}, presque toute l&apos;équipe ={" "}
                      {unite(r.quantite[cat.quantite].max, cat.quantite)}.
                    </p>
                  )}
                  {liste.length > 0 && (
                    <ul className="flex flex-col gap-2">
                      {liste.map((e, i) => (
                        <li key={i} className="flex flex-col gap-2 rounded-md bg-gray-50 p-3 dark:bg-gray-900">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{nomDe(e.skill)}</span>
                            <button
                              type="button"
                              aria-label={`Retirer ${nomDe(e.skill)}`}
                              className="min-h-11 min-w-11 text-lg"
                              onClick={() => changer(cat.code, liste.filter((_, j) => j !== i))}
                            >
                              ✕
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm">Réalisé par</span>
                            <div className="flex items-center gap-2">
                              <Compteur
                                valeur={e.nombre}
                                min={1}
                                max={effectif}
                                libelle={`Nombre de ${UNITE[cat.quantite][1]} pour ${nomDe(e.skill)}`}
                                onChange={(n) => changer(cat.code, liste.map((x, j) => (j === i ? { ...x, nombre: n } : x)))}
                              />
                              <span className="text-sm">{UNITE[cat.quantite][e.nombre > 1 ? 1 : 0]}</span>
                            </div>
                          </div>
                          {cat.bonus && (
                            <label className="flex min-h-11 items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                className="size-5"
                                checked={e.avance}
                                onChange={(ev) => changer(cat.code, liste.map((x, j) => (j === i ? { ...x, avance: ev.target.checked } : x)))}
                              />
                              Skill avancé pour le niveau
                            </label>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-medium">Ajouter un skill</span>
                    <select
                      value=""
                      className="min-h-11 rounded-lg border border-gray-300 bg-transparent px-3 text-base dark:border-gray-600"
                      onChange={(ev) =>
                        ev.target.value &&
                        changer(cat.code, [...liste, { skill: ev.target.value, nombre: r.quantite?.[cat.quantite].la_plupart ?? 1, avance: false }])
                      }
                    >
                      <option value="">Choisir…</option>
                      {cat.types_skill
                        .flatMap((type) => filtrerSkills(skills, { niveau, type }))
                        .map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.nom}
                          </option>
                        ))}
                    </select>
                  </label>
                </>
              )}

              <div className="text-sm">
                {res.difficulte && liste.length > 0 && (
                  <p>
                    Reconnu : {res.difficulte.palier ?? "aucun palier atteint"}
                    {res.difficulte.bonus > 0 && `, bonus ${nombre(res.difficulte.bonus)}`}.
                  </p>
                )}
                {res.parfait !== undefined && (
                  <p className="opacity-80">
                    {cat.mode === "jugement"
                      ? "Note des juges, sans skill à saisir : comptée au maximum."
                      : `Avec une exécution parfaite : ${nombre(res.parfait)} / ${nombre(res.plafond)}.`}
                  </p>
                )}
                {res.conseils.length > 0 && (
                  <div className="mt-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-950">
                    <p className="font-semibold">Conseil</p>
                    <ul className="flex flex-col gap-1">
                      {res.conseils.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </div>
                )}
                {res.non_determinable && <p className="text-red-800">{res.non_determinable}</p>}
              </div>

              <details className="text-xs opacity-70">
                <summary className="min-h-11 cursor-pointer py-3">D&apos;où viennent ces chiffres ?</summary>
                <ul className="flex flex-col gap-1">
                  {res.notes.map((n) => <li key={n}>{n}</li>)}
                  <li>
                    {CONFIANCE[res.confiance]}.{" "}
                    {source && (
                      <a className="underline" href={source.url} target="_blank" rel="noreferrer">
                        Source : {source.titre}
                      </a>
                    )}
                  </li>
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
