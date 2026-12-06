import { TOKACHI_BORDER } from "../data/tokachiBorder";
import type { LatLng } from "../types/onsen";

export const TILE_SIZE = 256;
export const MAX_MAP_ZOOM = 20;
export const CURRENT_LOCATION_ZOOM = 15;
export const HOKKAIDO_OVERVIEW_CENTER = { lat: 43.32, lng: 142.99 };
export const OBIHIRO_INITIAL_VIEW = { center: { lat: 42.918, lng: 143.202 }, zoom: 13.5 };
const EQUATOR_CIRCUMFERENCE_METERS = 2 * Math.PI * 6378137;
const FACILITY_DETAIL_WIDTH_METERS = 200;

export interface Point {
  x: number;
  y: number;
}

export function project({ lat, lng }: LatLng): Point {
  const radians = lat * Math.PI / 180;
  return { x: (lng + 180) / 360, y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2 };
}

export function unproject({ x, y }: Point): LatLng {
  return { lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, lng: x * 360 - 180 };
}

export function facilityDetailZoom(latitude: number, width: number) {
  const circumference = EQUATOR_CIRCUMFERENCE_METERS * Math.cos(latitude * Math.PI / 180);
  const zoom = Math.log2(Math.max(width, 1) * circumference / (TILE_SIZE * FACILITY_DETAIL_WIDTH_METERS));
  return Math.min(MAX_MAP_ZOOM, Math.max(zoom, 0));
}

export const PROJECTED_TOKACHI_BORDER = TOKACHI_BORDER.map(project);
export const PROJECTED_OVERVIEW_CENTER = project(HOKKAIDO_OVERVIEW_CENTER);
const hokkaidoNorthwest = project({ lat: 45.65, lng: 139.3 });
const hokkaidoSoutheast = project({ lat: 41.3, lng: 145.9 });

export function hokkaidoOverviewZoom(width: number, height: number) {
  const { x, y } = PROJECTED_OVERVIEW_CENTER;
  const spanX = 2 * Math.max(x - hokkaidoNorthwest.x, hokkaidoSoutheast.x - x);
  const spanY = 2 * Math.max(y - hokkaidoNorthwest.y, hokkaidoSoutheast.y - y);
  const scale = Math.min(Math.max(width - 32, 1) / spanX, Math.max(height - 32, 1) / spanY);
  return Math.max(0, Math.log2(scale / TILE_SIZE));
}

export function constrainToTokachi(point: Point): Point {
  let inside = false;
  let closest = PROJECTED_TOKACHI_BORDER[0];
  let closestDistance = Infinity;
  for (let index = 0; index < PROJECTED_TOKACHI_BORDER.length; index++) {
    const a = PROJECTED_TOKACHI_BORDER[index];
    const b = PROJECTED_TOKACHI_BORDER[(index + 1) % PROJECTED_TOKACHI_BORDER.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if ((a.y > point.y) !== (b.y > point.y) && point.x < a.x + (point.y - a.y) * dx / dy) inside = !inside;

    const position = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy);
    const fraction = Math.max(0, Math.min(1, position));
    const candidate = { x: a.x + fraction * dx, y: a.y + fraction * dy };
    const distance = (point.x - candidate.x) ** 2 + (point.y - candidate.y) ** 2;
    if (distance < closestDistance) {
      closest = candidate;
      closestDistance = distance;
    }
  }
  return inside ? point : closest;
}
