@AGENTS.md

# Pink Ward Tracer

Site fun pour joueurs League of Legends : on tape un Riot ID, le site va chercher les
dernières games sur l'API Riot et compare le nombre de pink wards (control wards)
achetées par le joueur par rapport au reste de son équipe. Thème visuel calqué sur le
look de la pink ward en jeu (glow magenta, fond violet-nuit, accents dorés).

## Stack

Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS v4. Pas de base de
données — tout est calculé à la volée à chaque recherche via l'API Riot.

## Architecture

- `lib/regions.ts` — table des régions/plateformes LoL (EUW, NA, KR...) et leur continent
  de routing (europe/americas/asia), utilisée à la fois côté client (select) et serveur.
- `lib/riot.ts` — client API Riot côté serveur uniquement (Account-v1 pour résoudre le
  Riot ID en PUUID, Match-v5 pour lister les matchs et récupérer le détail de chacun).
  Clé lue depuis `process.env.RIOT_API_KEY`, jamais exposée au client.
- `lib/wards.ts` — logique métier : agrège les stats de wards par match et par profil,
  génère les badges et vannes (`quip`) affichés dans l'UI.
- `app/api/lookup/route.ts` — seule route API. Orchestre `lib/riot.ts` + `lib/wards.ts`,
  renvoie le JSON consommé par le client.
- `app/page.tsx` + `app/components/*` — UI (formulaire de recherche, cartes de match,
  résumé de profil, icône de ward en SVG).

## Fait clé sur les données

Le nombre de control wards achetées est lu directement depuis le champ natif
`visionWardsBoughtInGame` du `ParticipantDto` de Match-v5 — pas besoin d'appeler
l'API Timeline ni de parser les events `ITEM_PURCHASED` pour l'item 2055. Ça simplifie
beaucoup l'implémentation et réduit le nombre d'appels API (1 requête liste + 1 requête
par match, pas de requêtes timeline en plus).

Par défaut on analyse les 10 dernières games classées solo/duo (queue 420), avec fallback
sur les games normales si aucune game classée n'est trouvée.

## Environnement de dev (WSL)

Ce poste n'a pas de Node.js natif Linux — seulement `node.exe` de Windows accessible via
l'interop WSL, ce qui casse `npm`/`npx` sur les chemins UNC (`\\wsl.localhost\...`).
Node est donc installé nativement via `nvm` (`~/.nvm`), avec `nvm use default --silent`
ajouté à la fin de `~/.bashrc` pour que `node`/`npm` pointent automatiquement vers la
version nvm dans un nouveau terminal, plutôt que vers le node Windows.

## Conventions

- Toute l'UI et les textes fun (quips, badges) sont en français, ton familier/second degré
  assumé — c'est le point du projet (la solitude du support qui achète les pink wards).
- Palette et tokens du thème définis dans `app/globals.css` via `@theme inline`
  (`--color-pink`, `--color-gold`, etc.) — réutiliser ces tokens plutôt que des couleurs
  Tailwind par défaut pour rester cohérent avec la DA "pink ward".
- La clé Riot API perso expire toutes les 24h — voir `README.md` pour la régénérer.

## À tenir à jour

Ce fichier doit refléter les décisions d'architecture et le contexte du projet au fur et
à mesure des évolutions (nouvelles features, changements de scope, etc.), pas juste l'état
du jour de sa création.
