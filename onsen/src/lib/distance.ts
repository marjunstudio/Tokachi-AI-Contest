import type { LatLng } from "../types/onsen";

// 現在地と施設の距離（AI 提案で「近さ」を考えるときに使う）。画面側・サーバー側の両方から使う。

/** 2 点の直線距離（km）。道のりではない */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * 画面・API から受け取った現在地を確かめ、約 1km の粗さ（小数 2 桁）に丸める。
 * 正確な現在地は個人の情報なので、必要以上に細かく扱わない。数字でない・範囲外なら undefined
 */
export function normalizeLocation(value: unknown): LatLng | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { lat, lng } = value as Record<string, unknown>;
  if (typeof lat !== "number" || typeof lng !== "number") return undefined;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return undefined;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}
