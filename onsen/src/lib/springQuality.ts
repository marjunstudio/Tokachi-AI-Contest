import { ONSEN_SPRINGS } from "../data/onsenSprings.js";

const SPRING_TYPES = [
  ["単純温泉", "単純温泉"],
  ["塩化物", "塩化物泉"],
  ["炭酸水素塩", "炭酸水素塩泉"],
  ["硫酸塩", "硫酸塩泉"],
  ["硫黄", "硫黄泉"],
  ["放射能泉", "放射能泉"]
] as const;

export function getSpringQuality(id: string) {
  const details = ONSEN_SPRINGS[id];
  const name = details?.name;
  const types = SPRING_TYPES.filter(([term]) => name?.includes(term)).map(([, tag]) => tag);
  const properties = details?.properties ?? [];
  const tags = [...new Set([
    ...properties.filter((tag) => tag === "モール泉"),
    ...types,
    ...properties
  ])];
  return { name, tags, sourceUrl: details?.sourceUrl, note: details?.note };
}

export function normalizeOnsenSearch(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[-‐‑‒–—―−]/g, "")
    .replace(/ph\s*(?=\d)/g, "ph")
    .replace(/モール温泉/g, "モール泉")
    .replace(/重曹泉/g, "炭酸水素塩泉")
    .replace(/食塩泉/g, "塩化物泉")
    .replace(/ヨウ素|ヨード/g, "よう素")
    .replace(/含?よう素泉/g, "よう素");
}
