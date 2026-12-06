"use client";

import { useState } from "react";
import type { Confiance } from "@/moteur/bibliotheque";
import { estimerScore, type Bareme, type Palier, type Quantite, type TypeQuantite } from "@/moteur/score";

const nombre = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

const CONFIANCE: Record<Confiance, string> = {
  faible: "Confiance faible",
  moyenne: "Confiance moyenne",
  elevee: "Confiance élevée",
};

const UNITE: Record<TypeQuantite, string> = { building: "groupes", tumbling: "athlètes" };

function repere(palier: Palier, q: Quantite | undefined, type: TypeQuantite) {
  if (!q || palier === "aucun") return undefined;
  const t = q[type];
  const n = palier === "moins_majorite" ? `moins de ${t.majorite}` : `${t[palier]} ou +`;
  return `${n} ${UNITE[type]}`;
}

const bouton = (actif: boolean) =>
  `min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${
    actif ? "border-violet-700 bg-violet-700 text-white" : "border-gray-300 dark:border-gray-600"
  }`;

export function EstimateurScore({ bareme }: { bareme: Bareme }) {
  const niveaux = [...new Set(bareme.categories.flatMap((c) => c.niveaux))].sort();
  const effMin = Math.min(...bareme.quantites.map((q) => q.effectif.min));
  const effMax = Math.max(...bareme.quantites.map((q) => q.effectif.max));
  const [niveau, setNiveau] = useState(niveaux[0]);
  const [effectif, setEffectif] = useState(20);
  const [paliers, setPaliers] = useState<Partial<Record<string, Palier>>>({});

  const r = estimerScore(bareme, { niveau, effectif, paliers });
  const sourceDe = (id: string) => bareme.sources.find((s) => s.id === id);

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
        <div className="flex flex-col gap-2">
          <span id="effectif" className="font-semibold">Nombre d&apos;athlètes</span>
          <div className="flex items-center gap-3" role="group" aria-labelledby="effectif">
            <button type="button" aria-label="Un athlète de moins" className={bouton(false)} disabled={effectif <= effMin} onClick={() => setEffectif(effectif - 1)}>
              −
            </button>
            <span className="min-w-10 text-center text-xl font-bold" aria-live="polite">{effectif}</span>
            <button type="button" aria-label="Un athlète de plus" className={bouton(false)} disabled={effectif >= effMax} onClick={() => setEffectif(effectif + 1)}>
              +
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Score estimé" className="sticky top-0 z-10 rounded-lg border border-violet-300 bg-violet-50 px-4 py-3 text-violet-950 shadow-sm">
        {r.total ? (
          <>
            <p className="text-sm">Score estimé (scénario réaliste)</p>
            <p className="text-3xl font-bold" aria-live="polite">
              {nombre(r.total.realiste)} <span className="text-base font-normal">/ {nombre(r.plafond)}</span>
            </p>
            <p className="text-sm">
              Entre {nombre(r.total.prudent)} (prudent) et {nombre(r.total.optimiste)} (optimiste)
            </p>
          </>
        ) : (
          <p className="font-semibold">Score non déterminable : une règle doit d&apos;abord être vérifiée.</p>
        )}
        <p className="mt-1 text-xs opacity-80">
          {CONFIANCE[r.confiance]} · {bareme.version} · avant déductions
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
          const choix = paliers[cat.code] ?? "aucun";
          return (
            <li key={res.code} className="flex flex-col gap-2 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-semibold">{res.nom}</h2>
                <span className="shrink-0 text-sm">
                  {res.score ? <strong>{nombre(res.score.realiste)}</strong> : "?"} / {nombre(res.plafond)}
                </span>
              </div>

              {cat.mode === "calcule" && (
                <fieldset className="flex flex-col gap-1">
                  <legend className="text-sm opacity-80">Qui réalise des skills du niveau ?</legend>
                  <div className="flex flex-wrap gap-2">
                    {bareme.paliers_difficulte.paliers.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        aria-pressed={p.code === choix}
                        className={bouton(p.code === choix)}
                        onClick={() => setPaliers({ ...paliers, [cat.code]: p.code })}
                      >
                        {p.libelle}
                      </button>
                    ))}
                  </div>
                  {repere(choix, r.quantite, cat.quantite) && (
                    <p className="text-xs opacity-70">Repère pour ton effectif : {repere(choix, r.quantite, cat.quantite)}</p>
                  )}
                </fieldset>
              )}

              <div className="text-sm">
                {res.score && (
                  <p>
                    Fourchette : {nombre(res.score.prudent)} à {nombre(res.score.optimiste)}
                  </p>
                )}
                {res.difficulte && res.difficulte.points < res.difficulte.max && (
                  <p>
                    Difficulté : {nombre(res.difficulte.points)} / {nombre(res.difficulte.max)}, il reste{" "}
                    {nombre(res.difficulte.max - res.difficulte.points)} point(s) à aller chercher.
                  </p>
                )}
                {cat.mode === "jugement" && <p className="opacity-80">Note donnée par les juges : ici, fourchette de la feuille.</p>}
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
