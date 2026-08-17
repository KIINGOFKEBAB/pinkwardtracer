@AGENTS.md

# Pink Ward Tracer

Site fun pour joueurs League of Legends : on tape un Riot ID, le site va chercher les
dernières games sur l'API Riot et compare le nombre de pink wards (control wards)
achetées par le joueur par rapport au reste de son équipe. Affiche aussi le détail complet
de chaque game (scoreboard 10 joueurs, chronologie d'achat des wards), l'elo classé, et un
classement maison des joueurs déjà recherchés. Thème visuel calqué sur le look de la pink
ward en jeu (glow magenta, fond violet-nuit, accents dorés).

## Stack

Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS v4 + `@libsql/client`
(SQLite via libSQL — fichier local en dev, base Turso hébergée en prod, même code).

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
- `lib/db.ts` — DB via `@libsql/client`, toutes les fonctions sont **async**. Sans
  `TURSO_DATABASE_URL`, se rabat sur un fichier SQLite local (`data/leaderboard.db`, non
  versionné) — donc zéro config nécessaire en dev. En prod (Vercel), `TURSO_DATABASE_URL` +
  `TURSO_AUTH_TOKEN` pointent vers une base Turso hébergée (le filesystem serverless n'est
  pas persistant). Table `players` = classement maison (upsert à chaque recherche solo
  réelle, pas depuis le cache). Tables `profile_cache`/`squad_cache` = cache de résultats
  complets (voir plus bas), qui doublent aussi comme historique de recherche.
- `lib/format.ts` — formatage partagé (durée de game, "il y a X jours", fraîcheur en
  minutes/heures pour le cache).
- `lib/lookup.ts` — `lookupPlayer()` fait toujours un fetch Riot complet + upsert dans la
  DB du classement. `getPlayerProfile()` est le point d'entrée à utiliser depuis les pages :
  wrapper cache-first autour de `lookupPlayer()` (voir section cache plus bas).
- `lib/squad.ts` — `lookupSquad()` (fetch complet) et `getSquadProfile()` (wrapper cache,
  point d'entrée à utiliser) pour la recherche d'équipe de 5 comptes : intersection des
  historiques de matchs pour trouver les games jouées ensemble, meilleur/pire wardeur par
  game, moyennes de squad. `MATCH_HISTORY_DEPTH`/`MAX_COMMON_MATCHES`/concurrence y sont
  volontairement bas (voir "Faits clés" plus bas) pour rester sous les limites de la clé
  de dev même en partant d'un cache froid.
- `app/profil/[platform]/[gameName]/[tagLine]/page.tsx` — page dédiée par profil (server
  component async, appelle `getPlayerProfile()`, gère l'erreur inline si le compte est
  introuvable, lit `?refresh=1` pour forcer un refetch). `loading.tsx` à côté pour le
  fallback Suspense. Cible de redirection du formulaire de recherche (`router.push` côté
  client). Composants notables : `StatTiles`, `WardTrendChart`, `LeaderboardPosition`
  (position dans le classement maison, ajoutés par une session parallèle — voir git log).
- `app/equipe/page.tsx` + `app/equipe/resultats/page.tsx` — recherche d'équipe (5 comptes +
  1 région, formulaire `SquadSearchForm` qui construit une query string `?platform=...&j=
  Nom%23Tag&j=...`). La page résultats appelle `getSquadProfile()`, lit `?refresh=1`.
- `app/api/ward-purchases/route.ts` — seule route API restante, chargée à la demande (au
  clic sur "voir le détail" d'une game, depuis le client component `WardTimeline`) : fetch
  la timeline de ce match, extrait les `ITEM_PURCHASED` pour l'item 2055 (control ward) du
  joueur ciblé, avec leur minute exacte.
- `app/page.tsx` — accueil : hero + `SearchForm` + `RecentSearches` (lit `profile_cache`/
  `squad_cache` pour lister les dernières recherches, cliquables, ramène direct sur une
  page déjà en cache).
- `app/components/*` — `SearchForm`/`SquadSearchForm` (naviguent eux-mêmes via `useRouter`,
  pas de callback `onSearch` du parent), `MatchCard`/`SquadMatchCard` dépliables avec
  `Scoreboard` partagé (10 joueurs, `isHighlighted` généralisé — un seul joueur pour le
  profil solo, les 5 de la squad pour la vue équipe) + `WardTimeline`, `ProfileSummary`
  avec badge elo, `RefreshBar` (bandeau fraîcheur + lien Actualiser, sur profil et équipe).
- `app/classement/page.tsx` — server component qui lit `lib/db.ts` directement, chaque
  ligne renvoie vers `/profil/...`.

## Cache et historique de recherche

Chaque recherche (solo ou équipe) qui aboutit à un vrai fetch Riot est mise en cache dans
SQLite (`profile_cache`/`squad_cache`, clé = riot id(s) normalisé(s) + plateforme, payload
JSON, TTL 15 min pour le solo / 30 min pour l'équipe). Une recherche répétée dans la fenêtre
de fraîcheur ne fait **aucun appel Riot** (juste une lecture SQLite, quasi instantané). Le
bouton "Actualiser" (`RefreshBar`) ajoute `?refresh=1` à l'URL, ce qui force un fetch frais
et remet à jour le cache. Si le fetch frais échoue (ex: rate limit) mais qu'une entrée
existe déjà, même périmée, elle est servie en fallback plutôt que de casser la page — voir
`getPlayerProfile()`/`getSquadProfile()`. Les mêmes tables servent d'historique : la
homepage liste les dernières entrées via `getRecentProfileSearches()`/
`getRecentSquadSearches()`.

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
- On analyse les 10 dernières games du joueur **sans filtre de queue** (`getRecentMatchIds`,
  pas de paramètre `queue=`) — ranked solo/duo, ranked flex, normales, ARAM, tout y passe.
  Chaque game affiche un badge de queue (`lib/queues.ts`, `QueueBadge`) pour distinguer
  visuellement solo/duo (rose) de flex (violet) du reste (neutre). Avant, seules les games
  classées solo/duo (queue 420) étaient prises en compte par défaut.
- **Les parties personnalisées (custom games) n'apparaissent quasiment jamais** dans
  `/lol/match/v5/matches/by-puuid/{puuid}/ids`, même sans filtre de queue. Vérifié sur un
  compte réel : aucune sur ses 100 dernières games, malgré des parties perso jouées
  récemment d'après l'utilisateur. C'est une limitation connue et documentée par la
  communauté de l'API Riot (contrairement aux games matchmaking classées/normales/ARAM, les
  lobbies custom classiques sont indexés de façon peu fiable côté serveur Riot ; seules les
  games créées via l'API Tournament sont garanties d'être indexées correctement). Rien à
  changer côté code ici — ce n'est pas un bug de filtrage, l'API ne les renvoie
  simplement pas de façon fiable.
- Une recherche complète = ~22 requêtes Riot (1 compte + 1 liste + 10 matchs + 1 elo + 1
  version ddragon), dans les clous d'une clé de dev perso (20 req/s, 100 req/2min — confirmé
  sur le dashboard developer.riotgames.com). Le détail par game (scoreboard + timeline) est
  volontairement chargé à la demande (au clic), pas en bloc, pour ne pas alourdir la
  recherche initiale.
- Une recherche d'équipe (`/equipe`, `lib/squad.ts`) = 10 à 25 requêtes (5 comptes + 5
  historiques de 50 games + jusqu'à 15 détails de match communs trouvés).
- Ces deux compteurs ne s'appliquent qu'à un **cache miss** (voir section Cache ci-dessus) —
  une recherche déjà en cache et fraîche coûte 0 requête Riot.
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

`@types/node` est aligné sur `^24` (au lieu du `^20` par défaut du template) pour matcher
la version de Node réellement utilisée. À l'origine bumpé pour les types de `node:sqlite`
(absents avant `@types/node@22`) ; ce module n'est plus utilisé (remplacé par
`@libsql/client`, voir plus haut), mais le bump reste pertinent.

Pour les captures d'écran (Playwright), Chromium a besoin de `libnspr4`/`libnss3`/
`libasound2` qui ne sont pas installés et qu'on ne peut pas `apt install` sans sudo. On les
récupère avec `apt-get download` (fonctionne sans root) puis on les extrait avec
`dpkg-deb -x` dans un dossier local, et on pointe `LD_LIBRARY_PATH` dessus.

## Déploiement (Vercel + Turso)

- Cible de déploiement : Vercel (plan Hobby gratuit, suffisant tant que le site reste un
  usage perso/non-commercial). Le repo n'a pas de remote GitHub configuré — à faire avant
  de connecter un projet Vercel (import GitHub) ou déployer via la CLI `vercel`.
- Variables d'env à configurer côté Vercel (Project Settings → Environment Variables) :
  `RIOT_API_KEY`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` (voir `.env.local.example` pour
  le détail). Sans les deux variables Turso, `lib/db.ts` retombe sur un fichier SQLite
  local — **ça ne marche pas en prod sur Vercel** (pas de disque persistant entre les
  invocations serverless), donc ces deux-là sont obligatoires en prod, pas juste en dev.
- ⚠️ **La clé Riot expire toutes les 24h.** Sur un déploiement public, ça veut dire
  régénérer `RIOT_API_KEY` sur developer.riotgames.com et la remettre à jour dans Vercel
  quasiment tous les jours pour que le site continue de fonctionner, sauf si une clé de
  prod permanente est obtenue de Riot (demande manuelle, review par Riot). À anticiper
  avant d'annoncer le site à d'autres personnes que soi.

## Conventions

- Toute l'UI et les textes fun (quips, badges) sont en français, ton familier/second degré
  assumé — c'est le point du projet (la solitude du support qui achète les pink wards).
- Palette et tokens du thème définis dans `app/globals.css` via `@theme inline`
  (`--color-pink`, `--color-violet`, etc.) — réutiliser ces tokens plutôt que des couleurs
  Tailwind par défaut pour rester cohérent avec la DA "pink ward". Thème modernisé (police
  Space Grotesk, violet en couleur secondaire à la place du doré, glows adoucis) sur
  demande — voir git log si besoin du "avant".
- Icônes Data Dragon chargées en `<img>` brut (pas `next/image`) avec `onError` en fallback
  pour les ids de champion inconnus — pas besoin de configurer `remotePatterns`.
- La clé Riot API perso expire toutes les 24h — voir `README.md` pour la régénérer.

## À tenir à jour

Ce fichier doit refléter les décisions d'architecture et le contexte du projet au fur et
à mesure des évolutions (nouvelles features, changements de scope, etc.), pas juste l'état
du jour de sa création.
