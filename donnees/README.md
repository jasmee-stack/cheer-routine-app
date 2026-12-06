# Données de règles

Ici vivront les référentiels (divisions, niveaux, règles de scoring et de légalité) sous forme de fichiers de données, séparés du code.

Chaque règle porte : référentiel, version, code, type, expression, source (document, version, page), statut (`brouillon`, `a_verifier`, `verifiee`…), date d'effet et confiance. Voir la Phase 7, §6 et §7.

Pour mettre à jour une saison, on modifie ces fichiers, pas le code.

## Fichiers

- `bibliotheque-skills.json` : skills (type, niveau minimal, rôles, prérequis, variantes), d'après IASF Cheer Rules 2025-2028. Descriptions rédigées par nous.
- `divisions-international.json` : U12, U16, U18 International (niveaux, effectif, durée, années de naissance), d'après la grille d'âge IASF 2026-27 provisoire.

Tout est en statut `a_verifier` tant qu'un juge expert n'a pas relu. Les notes signalent les lectures incertaines. Le test `src/moteur/bibliotheque.test.ts` contrôle la cohérence de ces fichiers (codes en double, sources, liens).
- `score-united-international.json` : barème d'estimation United Scoring International 2026-2027 (niveaux 1 à 3). Les plafonds par catégorie viennent des feuilles de score ; les points par palier de difficulté et les retraits d'exécution par scénario sont des hypothèses internes (source `HYPOTHESE_INTERNE`), à calibrer avec de vraies feuilles de score. Le test `src/moteur/score.test.ts` contrôle sa cohérence.
