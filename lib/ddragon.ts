let cachedVersion: { value: string; fetchedAt: number } | null = null;
const VERSION_TTL_MS = 60 * 60 * 1000;

const FALLBACK_VERSION = "14.23.1";

export async function getDDragonVersion(): Promise<string> {
  if (cachedVersion && Date.now() - cachedVersion.fetchedAt < VERSION_TTL_MS) {
    return cachedVersion.value;
  }
  try {
    const res = await fetch("https://ddragon.leagueoflegends.com/api/versions.json", {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error("ddragon versions fetch failed");
    const versions: string[] = await res.json();
    const latest = versions[0] ?? FALLBACK_VERSION;
    cachedVersion = { value: latest, fetchedAt: Date.now() };
    return latest;
  } catch {
    return cachedVersion?.value ?? FALLBACK_VERSION;
  }
}

// Riot's championName field doesn't always match Data Dragon's champion id.
const CHAMPION_ID_OVERRIDES: Record<string, string> = {
  "Wukong": "MonkeyKing",
  "Renata Glasc": "Renata",
  "Nunu & Willump": "Nunu",
  "K'Sante": "KSante",
  "Bel'Veth": "Belveth",
  "Cho'Gath": "Chogath",
  "Kai'Sa": "Kaisa",
  "Kha'Zix": "Khazix",
  "Kog'Maw": "KogMaw",
  "Rek'Sai": "RekSai",
  "Vel'Koz": "Velkoz",
  "LeBlanc": "Leblanc",
  "Dr. Mundo": "DrMundo",
  "Jarvan IV": "JarvanIV",
  "Master Yi": "MasterYi",
  "Miss Fortune": "MissFortune",
  "Twisted Fate": "TwistedFate",
  "Xin Zhao": "XinZhao",
  "Tahm Kench": "TahmKench",
  "Aurelion Sol": "AurelionSol",
};

export function championIconUrl(version: string, championName: string): string {
  const id = CHAMPION_ID_OVERRIDES[championName] ?? championName.replace(/[^a-zA-Z0-9]/g, "");
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${id}.png`;
}

export function itemIconUrl(version: string, itemId: number): string | null {
  if (!itemId) return null;
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

const SUMMONER_SPELL_ICONS: Record<number, string> = {
  1: "SummonerBoost", // Cleanse
  3: "SummonerExhaust",
  4: "SummonerFlash",
  6: "SummonerHaste", // Ghost
  7: "SummonerHeal",
  11: "SummonerSmite",
  12: "SummonerTeleport",
  13: "SummonerMana", // Clarity (ARAM)
  14: "SummonerDot", // Ignite
  21: "SummonerBarrier",
  30: "SummonerPoroRecall",
  31: "SummonerPoroThrow",
  32: "SummonerSnowball", // Mark (ARAM)
  39: "SummonerSnowURFSnowball_Mark",
};

export function summonerSpellIconUrl(version: string, spellId: number): string | null {
  const name = SUMMONER_SPELL_ICONS[spellId];
  if (!name) return null;
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${name}.png`;
}

export const RUNE_TREE_NAMES: Record<number, string> = {
  8000: "Précision",
  8100: "Domination",
  8200: "Sorcellerie",
  8300: "Inspiration",
  8400: "Résilience",
};
