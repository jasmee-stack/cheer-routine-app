# Cheer Routine App : consignes pour Claude Code

@AGENTS.md

## Le produit
App mobile d'abord (PWA) pour coachs et clubs de cheer en Europe : construire une routine en 8-counts, estimer son score, vérifier sa légalité. Outil **non officiel**, sans licence Varsity.

Les specs complètes sont hors du dépôt, dans les documents de cadrage du projet (phases 1 à 7). La Phase 7 (spécifications techniques) fait foi pour le modèle de données, le moteur et l'ordre des tickets.

Périmètre du MVP (décidé le 6/12/2026) :
- Divisions U12, U16, U18 International, niveaux 1 à 3.
- Premier référentiel : United Scoring International (Varsity).
- Score de la routine seule, pas de classement d'événement. Compétitions françaises hors MVP.

## La personne qui pilote
Jen est coach, pas développeuse. Elle teste sur le lien de prévisualisation Vercel de chaque PR, sur téléphone (le dépôt est relié à Vercel : chaque push sur une branche de PR crée ce lien, visible dans la PR). Écris-lui en français, sans jargon. Décris chaque PR par ce qu'elle doit tester, pas par le code.

## Règles du projet
1. **Une seule fonction par PR.** Petite, testable sur le lien de prévisualisation.
2. **Aucune règle de scoring ou de légalité dans le code.** Valeurs, seuils, effectifs, durées : tout vit dans des données (dossier `donnees/`, puis la base), avec source, version, statut, date d'effet et confiance. Le code ne fait qu'interpréter.
3. **Données de test fictives**, nommées `TEST_…`. Jamais de valeurs officielles dans les tests ou les fixtures.
4. **Pas de données réelles d'athlètes mineurs** avant l'avis de l'avocat (RGPD). Prénoms inventés uniquement.
5. **Mention non officielle** (`src/components/MentionNonOfficielle.tsx`) sur tout écran ou export qui montre une estimation.
6. **Pas de texte officiel recopié** (rubrics, règlements) : vocabulaire interne, avec un lien vers la source.
7. **Mobile d'abord** : concevoir pour un écran de téléphone, puis élargir pour tablette.
8. Interface en français ; prévoir l'anglais plus tard.

## Stack
Next.js (App Router, TypeScript) + Tailwind, PWA. Prévu : Supabase hébergé dans l'UE, moteur de règles en TypeScript pur (sans réseau ni base) dans `src/moteur/`.

## Commandes
- `npm run dev` : lancer en local.
- `npm run verifier` : lint, types, tests, build. Doit passer avant chaque PR (la CI le lance aussi).
- `npm test` : tests (Vitest). Toute logique nouvelle a son test.
