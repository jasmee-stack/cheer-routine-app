// Mention exigée sur chaque écran qui montre une estimation (Phase 3, §3 ; spec RM-06).
export const TEXTE_MENTION =
  "Outil d'estimation non officiel, sans affiliation avec Varsity, United Scoring Partners ou l'IASF. Le score affiché ne préjuge pas de la note des juges.";

export function MentionNonOfficielle() {
  return (
    <p
      role="note"
      className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      {TEXTE_MENTION}
    </p>
  );
}
