import type { MetadataRoute } from "next";

// shortcut: seulement le favicon comme icône ; ajouter des PNG 192/512 avant le pilote pour l'installation sur téléphone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cheer Routine",
    short_name: "Cheer Routine",
    description: "Construire une routine de cheer et estimer son score (outil non officiel).",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#7c3aed",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
