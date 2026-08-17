# Pink Ward Tracer

Un site un peu fun sur le thème de la pink ward (Control Ward) de League of Legends.
Tape un Riot ID et le site va chercher les dernières games sur l'API Riot pour comparer
le nombre de pink wards achetées par le joueur par rapport au reste de son équipe, avec
un profil récapitulatif, des badges, l'elo classé, le détail complet de chaque game, la
chronologie d'achat des wards, et un classement maison des joueurs déjà recherchés.

## 1. Récupérer une clé API Riot

1. Va sur [developer.riotgames.com](https://developer.riotgames.com/) et connecte-toi avec
   ton compte League of Legends.
2. Sur le dashboard, clique sur **Generate API Key** pour obtenir une clé de développement.
   ⚠️ Cette clé **expire toutes les 24h** — il faudra la régénérer et remettre à jour
   `.env.local` régulièrement pour un usage perso. Pour une clé qui ne expire pas, il faut
   soumettre une demande de "Personal API Key" (formulaire sur le portail développeur, review
   manuelle par Riot).
3. Copie `.env.local.example` vers `.env.local` et colle ta clé :

```bash
cp .env.local.example .env.local
```

Puis édite `.env.local` :

```
RIOT_API_KEY=RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

La clé n'est utilisée que côté serveur (dans les routes `app/api/*`) — elle n'est jamais
envoyée au navigateur.

## 2. Lancer le site en local

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000), tape un pseudo + tag (ex: `Chovy#KR1`)
et choisis la bonne région.

## Comment ça marche

- `lib/riot.ts` — appels à l'API Riot : Account-v1 (Riot ID → PUUID), Match-v5 (liste de
  games, détail de chaque match), Match-v5 Timeline (events détaillés minute par minute),
  League-v4 (elo/rang classé).
- `lib/wards.ts` — calcule, pour chaque game, le nombre de control wards achetées par le
  joueur (`visionWardsBoughtInGame`, champ natif fourni par Riot) comparé aux coéquipiers,
  construit le scoreboard complet des 10 joueurs, et génère les badges/quips fun.
- `lib/ddragon.ts` — helpers pour les assets Data Dragon (icônes de champion/item/sort,
  version courante mise en cache).
- `lib/elo.ts` — libellés et couleurs de tier (Fer → Challenger).
- `lib/db.ts` — cache + classement, via `@libsql/client`. En local, retombe automatiquement
  sur un fichier SQLite (`data/leaderboard.db`) sans config. En prod, pointe vers une base
  Turso hébergée via `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` (voir section Déploiement).
- `lib/lookup.ts` — orchestre les appels Riot (compte, matchs, elo) et calcule les stats ;
  appelé directement côté serveur, pas via une API HTTP.
- `app/profil/[platform]/[gameName]/[tagLine]/page.tsx` — page dédiée par profil (server
  component, données chargées via `lib/lookup.ts` au chargement de la page, pas de fetch
  client). C'est là que la recherche redirige. URL partageable, ex:
  `/profil/euw1/Faker/KR1`.
- `app/api/ward-purchases/route.ts` — seule route API restante : récupère à la demande (au
  clic sur "voir le détail") la timeline d'une game et en extrait les achats de control
  ward (`ITEM_PURCHASED`, item 2055) avec leur minute exacte.
- `app/page.tsx` + `app/components/*` — accueil (juste le formulaire de recherche, qui
  redirige vers `/profil/...`) et composants partagés (cartes de match dépliables avec
  scoreboard complet, chronologie d'achat, résumé de profil avec elo).
- `app/classement/page.tsx` — classement des joueurs déjà recherchés sur le site, trié par
  moyenne de pink wards, chaque ligne renvoie vers la page de profil correspondante.

Le site analyse les **10 dernières games**, tous types confondus (ranked solo/duo, ranked
flex, normales, ARAM). Chaque game affiche un badge indiquant son type — rose pour ranked
solo/duo, violet pour ranked flex, neutre pour le reste. Les parties personnalisées ne
remontent quasiment jamais dans l'historique renvoyé par Riot, voir "Limites connues".

### Pourquoi pas une carte avec l'emplacement des wards ?

On a essayé. Les events `WARD_PLACED` de la Match Timeline API ne contiennent **aucune
coordonnée** (`creatorId`, `wardType`, `timestamp` seulement) — contrairement aux kills et
objectifs, qui eux ont bien une `position`. C'est une limitation connue de l'API officielle
Riot (aucun outil, même op.gg/u.gg, n'affiche de heatmap de wards pour cette raison). On a
donc remplacé l'idée de carte par une **chronologie d'achat** (à quelle minute chaque pink
ward a été achetée), construite à partir des events `ITEM_PURCHASED`, qui eux ont bien un
timestamp fiable.

## Déploiement (Vercel + Turso)

Le site tourne en local avec un simple fichier SQLite (zéro config). Pour le déployer sur
Vercel, la base doit être hébergée ailleurs (le filesystem des fonctions serverless n'est
pas persistant) — [Turso](https://turso.tech) offre un tier gratuit compatible SQLite/libSQL
qui marche avec exactement le même code (`lib/db.ts` bascule automatiquement dès que
`TURSO_DATABASE_URL` est définie).

### 1. Créer la base Turso

1. Crée un compte sur [turso.tech](https://turso.tech) (gratuit).
2. Installe la CLI Turso et connecte-toi :
   ```bash
   curl -sSfL https://get.tur.so/install.sh | bash
   turso auth login
   ```
3. Crée la base et récupère les identifiants :
   ```bash
   turso db create pinkward-tracer
   turso db show pinkward-tracer --url
   turso db tokens create pinkward-tracer
   ```
   Garde l'URL (`libsql://...`) et le token affichés — ce sont `TURSO_DATABASE_URL` et
   `TURSO_AUTH_TOKEN`.

### 2. Pousser le repo sur GitHub

```bash
gh repo create pinkward-tracer --private --source=. --push
```
(ou crée un repo vide sur github.com et fais `git remote add origin <url>` + `git push -u origin master`).

### 3. Déployer sur Vercel

1. Va sur [vercel.com/new](https://vercel.com/new), connecte ton compte GitHub, importe le repo.
   Next.js est détecté automatiquement, pas de config de build nécessaire.
2. Avant le premier déploiement (ou dans Project Settings → Environment Variables ensuite),
   ajoute :
   - `RIOT_API_KEY`
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
3. Déploie. Le plan Hobby (gratuit) suffit largement pour un usage perso/entre amis.

⚠️ **La clé Riot expire toutes les 24h.** Sur un site public, il faudra la régénérer sur
developer.riotgames.com et la remettre à jour dans les env vars Vercel régulièrement (ou
faire une demande de clé de prod permanente auprès de Riot).

## Limites connues

- Rate limit de la clé de dev Riot : 20 req/s et 100 req/2min. Une recherche complète
  consomme environ 22 requêtes (liste de matchs + 10 détails de match + elo + version
  ddragon), donc largement dans les clous pour un usage perso, mais évite de spammer les
  recherches en boucle. Le détail par game (scoreboard + chronologie) est chargé à la
  demande pour ne pas alourdir la recherche initiale.
- Le mapping région → routing continent couvre les régions les plus courantes (EUW, EUNE,
  NA, KR, etc.). Riot modifie parfois ce routing pour certaines régions SEA (OCE, PH, SG...),
  à vérifier sur la [doc officielle](https://developer.riotgames.com/docs/lol#routing-values)
  si une région ne fonctionne pas.
- Le classement (`/classement`) n'est **pas un vrai classement mondial** — Riot n'expose
  aucune API de ce genre. C'est juste la liste des joueurs déjà recherchés sur cette
  instance du site (fichier SQLite local en dev, base Turso en prod). Un joueur doit avoir
  au moins 3 games analysées pour y apparaître.
- Les icônes de champion/item/sort viennent de Data Dragon (CDN officiel Riot, utilisation
  prévue pour les fan sites). Quelques champions ont un id Data Dragon différent de leur nom
  API (ex: Wukong → MonkeyKing) — la liste des cas connus est dans `lib/ddragon.ts`; si une
  icône manque pour un nouveau champion, c'est probablement un id à ajouter à cette liste.
- **Les parties personnalisées n'apparaissent quasiment jamais** dans l'historique de match
  renvoyé par Riot (`/lol/match/v5/matches/by-puuid/{puuid}/ids`), même sans filtre de
  queue. C'est une limitation connue côté API Riot (indexation peu fiable des lobbies
  custom classiques, contrairement aux games matchmaking) — pas quelque chose que ce site
  peut contourner.
- Projet fan-made, non affilié à Riot Games.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4 + `@libsql/client` (SQLite en local,
Turso en prod, même code des deux côtés). Déployé sur Vercel.
