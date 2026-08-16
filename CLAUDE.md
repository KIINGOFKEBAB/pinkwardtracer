@AGENTS.md

# Pink Ward Tracer

Site fun pour joueurs League of Legends : on tape un Riot ID, le site va chercher les
dernières games sur l'API Riot et compare le nombre de pink wards (control wards)
achetées par le joueur par rapport au reste de son équipe. Affiche aussi le détail complet
de chaque game (scoreboard 10 joueurs, chronologie d'achat des wards), l'elo classé, et un
classement maison des joueurs déjà recherchés. Thème visuel calqué sur le look de la pink
ward en jeu (glow magenta, fond violet-nuit, accents dorés).

## Stack

Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS v4 + `node:sqlite` (module
natif de Node, pas de dépendance DB externe).

## Architecture

- `lib/regions.ts` — table des régions/plateformes LoL (EUW, NA, KR...) et leur continent
  de routing (europe/americas/asia), utilisée à la fois côté client (select) et serveur.
- `lib/riot.ts` — client API Riot côté serveur uniquement : Account-v1 (Riot ID → PUUID),
  Match-v5 (liste + détail de match), Match-v5 Timeline (events), League-v4 (elo/rang).
  Clé lue depuis `process.env.RIOT_API_KEY`, jamais exposée au client.
- `lib/wards.ts` — logique métier : agrège les stats de wards par match et par profil,
  construit le scoreboard complet (`ScoreboardParticipant`, 10 joueurs par game), génère
  les badges et vannes (`quip`) affichés dans l'UI.
- `lib/ddragon.ts` — helpers Data Dragon : version courante (fetch + cache 1h), URLs
  d'icônes champion/item/sort d'invocateur, table d'overrides pour les champions dont le
  nom API diverge de l'id Data Dragon (ex: Wukong → MonkeyKing), noms d'arbres de runes.
- `lib/elo.ts` — libellés français et couleurs par tier (Fer → Challenger).
- `lib/db.ts` — DB SQLite locale (`node:sqlite`, fichier `data/leaderboard.db`, non
  versionné) qui alimente le classement maison ; upsert à chaque recherche.
- `lib/format.ts` — formatage partagé (durée de game, "il y a X jours").
- `lib/lookup.ts` — `lookupPlayer()` : orchestre Riot (compte, matchs, elo) + calcule les
  stats + upsert dans la DB du classement. Appelé **directement côté serveur** (pas de
  route API) depuis la page de profil.
- `app/profil/[platform]/[gameName]/[tagLine]/page.tsx` — page dédiée par profil (server
  component async, appelle `lookupPlayer()` directement, gère l'erreur inline si le compte
  est introuvable). `loading.tsx` à côté pour le fallback Suspense pendant le chargement.
  C'est la cible de redirection du formulaire de recherche (`router.push` côté client).
- `app/api/ward-purchases/route.ts` — seule route API restante, chargée à la demande (au
  clic sur "voir le détail" d'une game, depuis le client component `WardTimeline`) : fetch
  la timeline de ce match, extrait les `ITEM_PURCHASED` pour l'item 2055 (control ward) du
  joueur ciblé, avec leur minute exacte.
- `app/page.tsx` — accueil minimal : juste le hero + `SearchForm`, aucune donnée chargée
  ici (le formulaire redirige vers `/profil/...`).
- `app/components/*` — `SearchForm` (navigue lui-même via `useRouter`, pas de callback
  `onSearch` du parent), `MatchCard` dépliable avec scoreboard + `WardTimeline`,
  `ProfileSummary` avec badge elo.
- `app/classement/page.tsx` — server component qui lit `lib/db.ts` directement, chaque
  ligne renvoie vers `/profil/...`.

## Faits clés sur les données Riot

- Le nombre de control wards achetées vient directement du champ natif
  `visionWardsBoughtInGame` du `ParticipantDto` de Match-v5 — pas besoin de la Timeline
  pour ça. Réduit fortement le nombre d'appels API pour la recherche initiale.
- **Il n'existe aucune coordonnée de placement de ward dans l'API Riot.** Les events
  `WARD_PLACED` de la Timeline n'ont que `creatorId`/`wardType`/`timestamp`, jamais de
  `position` (contrairement à `CHAMPION_KILL`, `BUILDING_KILL`, etc. qui en ont une). Une
  carte des wards posées n'est donc pas réalisable avec l'API officielle — c'est pour ça
  qu'on a une "chronologie d'achat" (basée sur `ITEM_PURCHASED`, item 2055) plutôt qu'une
  carte. Ne pas retenter une carte de placement sans une source de données différente.
- Riot n'expose aucun classement/leaderboard de stats custom (comme les pink wards) — le
  classement du site est donc "maison" (SQLite local alimenté par l'usage réel), pas un
  vrai classement mondial. Voir `app/classement/page.tsx` pour le disclaimer affiché.
- Par défaut on analyse les 10 dernières games classées solo/duo (queue 420), avec fallback
  sur les games normales si aucune game classée n'est trouvée.
- Une recherche complète = ~22 requêtes Riot (1 compte + 1 liste + 10 matchs + 1 elo + 1
  version ddragon), dans les clous d'une clé de dev perso (20 req/s, 100 req/2min — confirmé
  sur le dashboard developer.riotgames.com). Le détail par game (scoreboard + timeline) est
  volontairement chargé à la demande (au clic), pas en bloc, pour ne pas alourdir la
  recherche initiale.
- Une recherche d'équipe (`/equipe`, `lib/squad.ts`) = 10 à 25 requêtes (5 comptes + 5
  historiques de 50 games + jusqu'à 15 détails de match communs trouvés).
- `riotFetch` (dans `lib/riot.ts`) applique un **throttle proactif** (fenêtre glissante,
  18 req/s et 95 req/2min — légèrement en dessous des limites réelles) avant chaque appel,
  plutôt que de se contenter de retenter après un 429. Nécessaire car la recherche d'équipe
  peut tirer 10-25 requêtes d'un coup avec seulement 2 de concurrence, ce qui suffit à
  dépasser 20 req/s si rien ne throttle en amont. `riotFetch` retente aussi automatiquement
  sur 429 (en respectant `Retry-After`) en filet de sécurité.
- ⚠️ Le throttle est en mémoire, par process Node — il ne protège pas contre un **autre
  process qui partagerait la même clé** (ex: un autre worktree/session Claude Code sur ce
  repo lancé en parallèle avec le même `.env.local`). Si des 429 persistants reviennent
  malgré le throttle et un vrai temps de repos, vérifier qu'aucune autre instance du site
  ne tourne et n'utilise la même clé en même temps.

## Environnement de dev (WSL)

Ce poste n'a pas de Node.js natif Linux — seulement `node.exe` de Windows accessible via
l'interop WSL, ce qui casse `npm`/`npx` sur les chemins UNC (`\\wsl.localhost\...`).
Node est donc installé nativement via `nvm` (`~/.nvm`), avec `nvm use default --silent`
ajouté à la fin de `~/.bashrc` pour que `node`/`npm` pointent automatiquement vers la
version nvm dans un nouveau terminal, plutôt que vers le node Windows.

`@types/node` est aligné sur `^24` (au lieu du `^20` par défaut du template) spécifiquement
pour avoir les types de `node:sqlite`, absents avant `@types/node@22`.

Pour les captures d'écran (Playwright), Chromium a besoin de `libnspr4`/`libnss3`/
`libasound2` qui ne sont pas installés et qu'on ne peut pas `apt install` sans sudo. On les
récupère avec `apt-get download` (fonctionne sans root) puis on les extrait avec
`dpkg-deb -x` dans un dossier local, et on pointe `LD_LIBRARY_PATH` dessus.

## Conventions

- Toute l'UI et les textes fun (quips, badges) sont en français, ton familier/second degré
  assumé — c'est le point du projet (la solitude du support qui achète les pink wards).
- Palette et tokens du thème définis dans `app/globals.css` via `@theme inline`
  (`--color-pink`, `--color-gold`, etc.) — réutiliser ces tokens plutôt que des couleurs
  Tailwind par défaut pour rester cohérent avec la DA "pink ward".
- Icônes Data Dragon chargées en `<img>` brut (pas `next/image`) avec `onError` en fallback
  pour les ids de champion inconnus — pas besoin de configurer `remotePatterns`.
- La clé Riot API perso expire toutes les 24h — voir `README.md` pour la régénérer.

## À tenir à jour

Ce fichier doit refléter les décisions d'architecture et le contexte du projet au fur et
à mesure des évolutions (nouvelles features, changements de scope, etc.), pas juste l'état
du jour de sa création.
