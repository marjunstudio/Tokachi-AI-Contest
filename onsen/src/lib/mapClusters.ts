import type { Onsen } from "../types/onsen";
import { project, TILE_SIZE, type Point } from "./mapViewport";

const MAX_CLUSTER_ZOOM = 17;
const CLUSTER_DISTANCE = 24;

export interface MapCluster {
  facilities: Onsen[];
  center: Point;
}

export function clusterFacilities(facilities: Onsen[], zoom: number): MapCluster[] {
  const clusters = facilities.map((facility) => ({
    facilities: [facility],
    center: project(facility.coords)
  }));
  if (zoom >= MAX_CLUSTER_ZOOM) return clusters;

  const radiusSquared = (CLUSTER_DISTANCE / (TILE_SIZE * 2 ** zoom)) ** 2;
  // Merge the closest pair first. Projected coordinates keep groups stable while panning.
  while (clusters.length > 1) {
    let distanceSquared = radiusSquared;
    let first = -1;
    let second = -1;
    for (let i = 0; i < clusters.length; i++) {
      const a = clusters[i].center;
      for (let j = i + 1; j < clusters.length; j++) {
        const b = clusters[j].center;
        const distance = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (distance >= distanceSquared) continue;
        distanceSquared = distance;
        first = i;
        second = j;
      }
    }
    if (first === -1) break;

    const a = clusters[first];
    const b = clusters[second];
    const weight = b.facilities.length / (a.facilities.length + b.facilities.length);
    clusters[first] = {
      facilities: [...a.facilities, ...b.facilities],
      center: {
        x: a.center.x + (b.center.x - a.center.x) * weight,
        y: a.center.y + (b.center.y - a.center.y) * weight
      }
    };
    clusters.splice(second, 1);
  }
  return clusters;
}

export function clusterZoom(cluster: MapCluster, zoom: number): number {
  let nextZoom = Math.min(MAX_CLUSTER_ZOOM, Math.ceil(zoom + 1));
  while (nextZoom < MAX_CLUSTER_ZOOM && clusterFacilities(cluster.facilities, nextZoom).length === 1) {
    nextZoom++;
  }
  return nextZoom;
}

export function clusterLabel(count: number): string {
  return `近くの温泉 ${count}件を拡大して表示`;
}
