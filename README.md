# Pink Ward Tracer

Un site un peu fun sur le thème de la pink ward (Control Ward) de League of Legends.
Tape un Riot ID et le site va chercher les dernières games sur l'API Riot pour comparer
le nombre de pink wards achetées par le joueur par rapport au reste de son équipe, avec
un profil récapitulatif et des badges.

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

Ouvre [http://localhost:3000](http://localhost:3000), tape un pseudo + tag (ex: `Faker#KR1`)
et choisis la bonne région.

## Comment ça marche

- `lib/riot.ts` — appels à l'API Riot (Account-v1 pour résoudre le Riot ID en PUUID,
  Match-v5 pour la liste de games et le détail de chaque match).
- `lib/wards.ts` — calcule, pour chaque game, le nombre de control wards achetées par le
  joueur (`visionWardsBoughtInGame`, champ natif fourni par Riot) comparé aux coéquipiers,
  et génère les badges/quips fun côté profil.
- `app/api/lookup/route.ts` — route serveur qui orchestre les appels Riot et renvoie les
  stats agrégées au client.
- `app/page.tsx` + `app/components/*` — UI thème "pink ward" (recherche, cartes de match,
  résumé de profil).

Par défaut, le site analyse les **10 dernières games classées** (fallback sur les games
normales si aucune game classée n'est trouvée).

## Limites connues

- Rate limit de la clé de dev Riot : 20 req/s et 100 req/2min. Une recherche consomme
  ~11 requêtes (1 pour la liste de matchs + 10 détails de match), donc largement dans les
  clous pour un usage perso, mais évite de spammer les recherches en boucle.
- Le mapping région → routing continent couvre les régions les plus courantes (EUW, EUNE,
  NA, KR, etc.). Riot modifie parfois ce routing pour certaines régions SEA (OCE, PH, SG...),
  à vérifier sur la [doc officielle](https://developer.riotgames.com/docs/lol#routing-values)
  si une région ne fonctionne pas.
- Projet fan-made, non affilié à Riot Games.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4.
