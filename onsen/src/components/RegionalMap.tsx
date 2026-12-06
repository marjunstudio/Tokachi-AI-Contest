import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { TOKACHI_BORDER_SOURCE, TOKACHI_BOUNDS } from "../data/tokachiBorder";
import { clusterFacilities, clusterLabel, clusterZoom } from "../lib/mapClusters";
import { constrainToTokachi, CURRENT_LOCATION_ZOOM, facilityDetailZoom, hokkaidoOverviewZoom, MAX_MAP_ZOOM, OBIHIRO_INITIAL_VIEW, project, PROJECTED_OVERVIEW_CENTER, PROJECTED_TOKACHI_BORDER, TILE_SIZE, type Point } from "../lib/mapViewport";
import type { LatLng, Onsen } from "../types/onsen";
import styles from "./TokachiMap.module.css";

const WHEEL_PIXELS_PER_ZOOM_LEVEL = 60;
const PINCH_ZOOM_SENSITIVITY = 1.5;
const MAX_TILE_ZOOM = 19;
const PIN_DRAG_THRESHOLD = 6;
const CAMERA_DURATION = 260;

const PAN_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

interface Viewport {
  center: Point;
  zoom: number;
}

interface MapSize {
  width: number;
  height: number;
  focus: Point;
  fitWidth: number;
  fitHeight: number;
}

interface PointerSample {
  midpoint: Point;
  distance: number;
}

function samplePointers(pointers: Map<number, Point>): PointerSample | undefined {
  const [first, second] = pointers.values();
  if (!first) return undefined;
  if (!second) return { midpoint: first, distance: 1 };
  return {
    midpoint: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y))
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const northwest = project({ lat: TOKACHI_BOUNDS.north, lng: TOKACHI_BOUNDS.west });
const southeast = project({ lat: TOKACHI_BOUNDS.south, lng: TOKACHI_BOUNDS.east });
const obihiroView = { center: project(OBIHIRO_INITIAL_VIEW.center), zoom: OBIHIRO_INITIAL_VIEW.zoom };

function tokachiZoom(width: number, height: number) {
  const scale = Math.min(
    Math.max(width - 32, 1) / (southeast.x - northwest.x),
    Math.max(height - 32, 1) / (southeast.y - northwest.y)
  );
  return clamp(Math.log2(scale / TILE_SIZE), 0, MAX_MAP_ZOOM);
}

function constrainView(viewport: Viewport, width: number, height: number): Viewport {
  const minZoom = hokkaidoOverviewZoom(width, height);
  const zoom = clamp(viewport.zoom, minZoom, MAX_MAP_ZOOM);
  return {
    center: zoom === minZoom ? PROJECTED_OVERVIEW_CENTER : constrainToTokachi(viewport.center),
    zoom
  };
}

function fit(facilities: Onsen[], width: number, height: number): Viewport {
  const positions = facilities.map((facility) => project(facility.coords));
  if (!positions.length) {
    return {
      center: { x: (northwest.x + southeast.x) / 2, y: (northwest.y + southeast.y) / 2 },
      zoom: tokachiZoom(width, height)
    };
  }

  const west = Math.min(...positions.map(({ x }) => x));
  const east = Math.max(...positions.map(({ x }) => x));
  const north = Math.min(...positions.map(({ y }) => y));
  const south = Math.max(...positions.map(({ y }) => y));
  const scale = Math.min(
    Math.max(width - 64, width * 0.7) / (east - west),
    Math.max(height - 64, height * 0.7) / (south - north)
  );
  return constrainView({
    center: { x: (west + east) / 2, y: (north + south) / 2 },
    zoom: Math.min(15, Math.log2(scale / TILE_SIZE))
  }, width, height);
}

interface RegionalMapProps {
  facilities: Onsen[];
  unfiltered: boolean;
  selected?: Onsen;
  runnerUpIds: string[];
  onSelectOnsen: (id: string) => void;
  onMapExplore?: () => void;
  currentLocation?: LatLng;
  immersive: boolean;
}

export function RegionalMap({ facilities, unfiltered, selected, runnerUpIds, onSelectOnsen, onMapExplore, currentLocation, immersive }: RegionalMapProps) {
  const element = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const pointerSample = useRef<PointerSample>();
  const pointerFrame = useRef<number>();
  const cameraFrame = useRef<number>();
  const cameraSettleTimer = useRef<number>();
  const focusedId = useRef<string>();
  const focusedLocation = useRef<LatLng>();
  const [pinchStartZoom, setPinchStartZoom] = useState<number>();
  const [size, setSize] = useState<MapSize>({
    width: 600, height: 380, focus: { x: 300, y: 190 }, fitWidth: 600, fitHeight: 380
  });
  const [manualView, setManualView] = useState<{ facilities: Onsen[]; viewport: Viewport }>();

  useEffect(() => () => {
    if (pointerFrame.current !== undefined) cancelAnimationFrame(pointerFrame.current);
  }, []);

  useEffect(() => {
    const stage = element.current;
    if (!stage) return;
    const safeArea = camera.current;
    const observer = new ResizeObserver(() => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const cameraWidth = safeArea?.offsetWidth || width;
      const cameraHeight = safeArea?.offsetHeight || height;
      setSize({
        width, height, fitWidth: cameraWidth, fitHeight: cameraHeight,
        focus: {
          x: (safeArea?.offsetLeft ?? 0) + cameraWidth / 2,
          y: (safeArea?.offsetTop ?? 0) + cameraHeight / 2
        }
      });
    });
    observer.observe(stage);
    if (safeArea) observer.observe(safeArea);
    return () => observer.disconnect();
  }, [immersive]);

  const { width, height, focus, fitWidth, fitHeight } = size;
  const minZoom = hokkaidoOverviewZoom(fitWidth, fitHeight);
  const defaultView = useMemo(
    () => unfiltered ? constrainView(obihiroView, fitWidth, fitHeight) : fit(facilities, fitWidth, fitHeight),
    [unfiltered, facilities, fitWidth, fitHeight]
  );
  const viewport = manualView?.facilities === facilities
    ? constrainView(manualView.viewport, fitWidth, fitHeight)
    : defaultView;
  const displayedView = useRef(viewport);
  useLayoutEffect(() => { displayedView.current = viewport; }, [viewport]);
  const { center, zoom } = viewport;
  const clusterScale = pinchStartZoom ?? zoom;
  const clusters = useMemo(() => clusterFacilities(facilities, clusterScale), [facilities, clusterScale]);
  const worldSize = TILE_SIZE * 2 ** zoom;
  const left = center.x * worldSize - focus.x;
  const top = center.y * worldSize - focus.y;
  const locationPoint = currentLocation && project(currentLocation);
  const border = PROJECTED_TOKACHI_BORDER.map(({ x, y }) => `${x * worldSize - left}px ${y * worldSize - top}px`);
  const outline = border.join(",");
  const outside = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${outline}, ${border[0]})`;
  const tileZoom = Math.min(Math.floor(zoom), MAX_TILE_ZOOM);
  const tileLayers: Array<{
    level: number;
    scale: number;
    left: number;
    top: number;
    columns: number;
    tiles: Point[];
  }> = [];
  // Keep the coarser tiles visible while the next level loads.
  for (let level = Math.max(0, tileZoom - 1); level <= tileZoom; level++) {
    const scale = 2 ** (zoom - level);
    const tileSize = TILE_SIZE * scale;
    const limit = 2 ** level - 1;
    const firstX = Math.max(0, Math.floor(left / tileSize));
    const firstY = Math.max(0, Math.floor(top / tileSize));
    const lastX = Math.min(limit, Math.floor((left + width) / tileSize));
    const lastY = Math.min(limit, Math.floor((top + height) / tileSize));
    const tiles: Point[] = [];
    for (let y = firstY; y <= lastY; y++) {
      for (let x = firstX; x <= lastX; x++) {
        tiles.push({ x, y });
      }
    }
    tileLayers.push({
      level, scale, left: firstX * tileSize - left, top: firstY * tileSize - top,
      columns: lastX - firstX + 1, tiles
    });
  }

  const stopCameraMotion = useCallback(() => {
    if (cameraFrame.current !== undefined) cancelAnimationFrame(cameraFrame.current);
    if (cameraSettleTimer.current !== undefined) window.clearTimeout(cameraSettleTimer.current);
    cameraFrame.current = undefined;
    cameraSettleTimer.current = undefined;
  }, []);

  useEffect(() => stopCameraMotion, [facilities, fitWidth, fitHeight, stopCameraMotion]);

  const moveCamera = useCallback((next: Viewport, animate = true) => {
    stopCameraMotion();
    const target = constrainView(next, fitWidth, fitHeight);
    const current = displayedView.current;
    if (!animate || pointers.current.size || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setManualView({ facilities, viewport: target });
      return;
    }

    const distance = Math.hypot(target.center.x - current.center.x, target.center.y - current.center.y);
    const travel = distance * TILE_SIZE * 2 ** Math.min(current.zoom, target.zoom);
    const zoomChange = Math.abs(target.zoom - current.zoom);
    if (travel < 1 && zoomChange < 0.01) {
      setManualView({ facilities, viewport: target });
      return;
    }

    // Distant selections ease into the new view without loading tiles along the entire route.
    const start = zoomChange <= 2 && travel <= 0.6 * Math.min(fitWidth, fitHeight)
      ? current
      : { center: target.center, zoom: Math.max(minZoom, target.zoom - 0.45) };
    const startedAt = performance.now();
    function settle() {
      stopCameraMotion();
      setManualView({ facilities, viewport: target });
    }
    function step(timestamp: number) {
      const progress = clamp((timestamp - startedAt) / CAMERA_DURATION, 0, 1);
      if (progress === 1) {
        settle();
        return;
      }
      const eased = 1 - (1 - progress) ** 3;
      setManualView({
        facilities,
        viewport: {
          center: {
            x: start.center.x + (target.center.x - start.center.x) * eased,
            y: start.center.y + (target.center.y - start.center.y) * eased
          },
          zoom: start.zoom + (target.zoom - start.zoom) * eased
        }
      });
      cameraFrame.current = requestAnimationFrame(step);
    }
    cameraFrame.current = requestAnimationFrame(step);
    // Some browsers suspend rendering of fully occluded windows.
    cameraSettleTimer.current = window.setTimeout(settle, CAMERA_DURATION + 80);
  }, [facilities, fitHeight, fitWidth, minZoom, stopCameraMotion]);

  useEffect(() => {
    const stage = element.current;
    if (!stage || !immersive) return;

    let gesture: { scale: number; anchor: Point } | undefined;

    const anchorAt = (clientX: number, clientY: number): Point => {
      const bounds = stage.getBoundingClientRect();
      return { x: clientX - bounds.left, y: clientY - bounds.top };
    };

    function zoomToward(delta: number, anchor: Point) {
      setManualView((current) => {
        const viewport = current?.facilities === facilities
          ? constrainView(current.viewport, fitWidth, fitHeight)
          : defaultView;
        const zoom = clamp(viewport.zoom + delta, minZoom, MAX_MAP_ZOOM);
        if (zoom === viewport.zoom) return current;
        const before = TILE_SIZE * 2 ** viewport.zoom;
        const after = TILE_SIZE * 2 ** zoom;
        const shift = 1 / before - 1 / after;

        return {
          facilities,
          viewport: constrainView({
            zoom,
            center: {
              x: viewport.center.x + (anchor.x - focus.x) * shift,
              y: viewport.center.y + (anchor.y - focus.y) * shift
            }
          }, fitWidth, fitHeight)
        };
      });
    }

    function isMapInput(event: Event) {
      return event.target instanceof Element &&
        !event.target.closest(`a, button:not(.${styles.pin})`) &&
        pointers.current.size === 0;
    }

    function onWheel(event: WheelEvent) {
      const mode = event.deltaMode;
      if (!isMapInput(event) || (!event.deltaX && !event.deltaY)) return;
      event.preventDefault();
      if (gesture) return;
      stopCameraMotion();

      const pages = mode === WheelEvent.DOM_DELTA_PAGE;
      const unit = mode === WheelEvent.DOM_DELTA_LINE ? 20 : 1;
      const deltaY = event.deltaY * (pages ? fitHeight : unit);

      if (!event.ctrlKey) {
        const deltaX = event.deltaX * (pages ? fitWidth : unit);
        setManualView((current) => {
          const viewport = current?.facilities === facilities
            ? constrainView(current.viewport, fitWidth, fitHeight)
            : defaultView;
          const scale = TILE_SIZE * 2 ** viewport.zoom;
          return {
            facilities,
            viewport: constrainView({
              zoom: viewport.zoom,
              center: {
                x: viewport.center.x + deltaX / scale,
                y: viewport.center.y + deltaY / scale
              }
            }, fitWidth, fitHeight)
          };
        });
        return;
      }

      if (deltaY) zoomToward(-deltaY / WHEEL_PIXELS_PER_ZOOM_LEVEL, anchorAt(event.clientX, event.clientY));
    }

    // Safari supplies a scale relative to the start of the pinch.
    function onGestureStart(event: Event) {
      if (!isMapInput(event) || !("scale" in event) || typeof event.scale !== "number" || event.scale <= 0) return;
      event.preventDefault();
      stopCameraMotion();
      const anchor = "clientX" in event && typeof event.clientX === "number" &&
        "clientY" in event && typeof event.clientY === "number"
        ? anchorAt(event.clientX, event.clientY)
        : focus;
      gesture = { scale: event.scale, anchor };
    }

    function onGestureChange(event: Event) {
      if (!gesture || !("scale" in event) || typeof event.scale !== "number" || event.scale <= 0) return;
      event.preventDefault();
      const delta = Math.log2(event.scale / gesture.scale) * PINCH_ZOOM_SENSITIVITY;
      gesture.scale = event.scale;
      if (delta) zoomToward(delta, gesture.anchor);
    }

    function onGestureEnd(event: Event) {
      if (!gesture) return;
      event.preventDefault();
      gesture = undefined;
    }

    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("gesturestart", onGestureStart, { passive: false });
    stage.addEventListener("gesturechange", onGestureChange, { passive: false });
    stage.addEventListener("gestureend", onGestureEnd, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("gesturestart", onGestureStart);
      stage.removeEventListener("gesturechange", onGestureChange);
      stage.removeEventListener("gestureend", onGestureEnd);
    };
  }, [defaultView, facilities, fitHeight, fitWidth, focus, immersive, minZoom, stopCameraMotion]);

  useEffect(() => {
    const animate = focusedId.current !== selected?.id;
    focusedId.current = selected?.id;
    if (!selected) return;
    moveCamera({
      center: project(selected.coords),
      zoom: facilityDetailZoom(selected.coords.lat, fitWidth)
    }, animate);
    return stopCameraMotion;
  }, [fitWidth, moveCamera, selected, stopCameraMotion]);

  useEffect(() => {
    if (focusedLocation.current === currentLocation) return;
    focusedLocation.current = currentLocation;
    if (currentLocation) moveCamera({ center: project(currentLocation), zoom: CURRENT_LOCATION_ZOOM });
  }, [currentLocation, moveCamera]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    const target = event.target as Element;
    const pin = target.closest(`button.${styles.pin}`);
    const touch = event.pointerType === "touch";
    if (target.closest("a") || (pin && !touch) || (pointers.current.size && !touch)) return;

    stopCameraMotion();
    applyPointerMovement();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pointerSample.current = samplePointers(pointers.current);

    if (pointers.current.size === 2) {
      setPinchStartZoom(zoom);
      for (const id of pointers.current.keys()) event.currentTarget.setPointerCapture(id);
    } else if (!pin) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    const stage = event.currentTarget;
    if (!stage.hasPointerCapture(event.pointerId)) {
      if (Math.hypot(next.x - previous.x, next.y - previous.y) < PIN_DRAG_THRESHOLD) return;
      stage.setPointerCapture(event.pointerId);
    }
    pointers.current.set(event.pointerId, next);
    if (pointerFrame.current === undefined) {
      pointerFrame.current = requestAnimationFrame(applyPointerMovement);
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    applyPointerMovement();
    pointers.current.delete(event.pointerId);
    pointerSample.current = samplePointers(pointers.current);
    setPinchStartZoom(undefined);
  }

  function applyPointerMovement() {
    if (pointerFrame.current !== undefined) {
      cancelAnimationFrame(pointerFrame.current);
      pointerFrame.current = undefined;
    }
    const previous = pointerSample.current;
    const sample = samplePointers(pointers.current);
    const stage = element.current;
    if (!previous || !sample || !stage) return;
    pointerSample.current = sample;
    const before = previous.midpoint;
    const after = sample.midpoint;
    const zoomDelta = Math.log2(sample.distance / previous.distance) * PINCH_ZOOM_SENSITIVITY;
    if (before.x === after.x && before.y === after.y && zoomDelta === 0) return;

    const bounds = stage.getBoundingClientRect();
    const anchor = { x: bounds.left + focus.x, y: bounds.top + focus.y };

    setManualView((current) => {
      const view = current?.facilities === facilities
        ? constrainView(current.viewport, fitWidth, fitHeight)
        : defaultView;
      const zoom = clamp(view.zoom + zoomDelta, minZoom, MAX_MAP_ZOOM);
      const beforeScale = TILE_SIZE * 2 ** view.zoom;
      const afterScale = TILE_SIZE * 2 ** zoom;
      return {
        facilities,
        viewport: constrainView({
          zoom,
          center: {
            x: view.center.x + (before.x - anchor.x) / beforeScale - (after.x - anchor.x) / afterScale,
            y: view.center.y + (before.y - anchor.y) / beforeScale - (after.y - anchor.y) / afterScale
          }
        }, fitWidth, fitHeight)
      };
    });
  }

  function handleMapKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.currentTarget !== event.target || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault();
      moveCamera({ center, zoom: zoom + (event.key === "-" ? -1 : 1) }, false);
      return;
    }

    const direction = PAN_KEYS[event.key];
    if (!immersive || !direction) return;

    event.preventDefault();
    moveCamera({
      zoom,
      center: {
        x: center.x + direction.x * 72 / worldSize,
        y: center.y + direction.y * 72 / worldSize
      }
    }, false);
  }

  return (
    <div
      ref={element}
      className={`${styles.stage} ${styles.regionalStage} ${zoom <= 11 ? styles.overview : ""}`}
      role="group"
      aria-label="温泉施設の地図"
      tabIndex={0}
      aria-keyshortcuts={immersive ? "ArrowUp ArrowDown ArrowLeft ArrowRight = -" : "= -"}
      onKeyDown={handleMapKey}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) endDrag(event);
      }}
    >
      <div className={styles.tiles} aria-hidden="true">
        {tileLayers.map(({ level, scale, left, top, columns, tiles }) => (
          <div
            key={level}
            className={styles.tileLayer}
            style={{
              transform: `translate3d(${left}px, ${top}px, 0) scale(${scale})`,
              gridTemplateColumns: `repeat(${columns}, ${TILE_SIZE}px)`
            }}
          >
            {tiles.map(({ x, y }) => (
              <img
                key={`${x}/${y}`}
                src={`https://tile.openstreetmap.org/${level}/${x}/${y}.png`}
                width={TILE_SIZE}
                height={TILE_SIZE}
                decoding="async"
                alt=""
                draggable={false}
              />
            ))}
          </div>
        ))}
      </div>
      <div className={styles.outsideTokachi} style={{ clipPath: outside }} aria-hidden="true">
        <div className={styles.tokachiElevation}>
          <div className={styles.tokachiSilhouette} style={{ clipPath: `polygon(${outline})` }} />
        </div>
      </div>

      {clusters.map((cluster) => {
        const x = cluster.center.x * worldSize - left;
        const y = cluster.center.y * worldSize - top;
        if (x < 0 || x > width || y < 0 || y > height) return null;
        const [facility] = cluster.facilities;
        if (cluster.facilities.length > 1) {
          const count = cluster.facilities.length;
          const active = cluster.facilities.some(({ id }) => id === selected?.id);
          return (
            <button
              key={`cluster:${facility.id}`}
              type="button"
              className={`${styles.pin} ${styles.clusterPin} ${active ? styles.pinSelected : ""}`}
              style={{ left: x, top: y }}
              aria-label={clusterLabel(count)}
              onClick={(event) => {
                if (event.detail === 0) element.current?.focus({ preventScroll: true });
                moveCamera({ center: cluster.center, zoom: clusterZoom(cluster, zoom) });
                onMapExplore?.();
              }}
            >
              <span aria-hidden="true" className={`${styles.clusterDot} ${active ? styles.clusterDotSelected : ""}`}>{count}</span>
            </button>
          );
        }
        const active = facility.id === selected?.id;
        const runnerUp = runnerUpIds.includes(facility.id);
        return (
          <button
            key={facility.id}
            type="button"
            className={`${styles.pin} ${active ? styles.pinSelected : ""}`}
            style={{ left: x, top: y }}
            onClick={() => onSelectOnsen(facility.id)}
            aria-label={`${facility.name}（${facility.area}）を選択`}
            aria-pressed={active}
          >
            <span aria-hidden="true" className={`${styles.dot} ${active ? styles.dotSelected : runnerUp ? styles.dotRunnerUp : ""}`} />
            <span aria-hidden="true" className={styles.label}>{facility.shortName}</span>
          </button>
        );
      })}

      {locationPoint && (
        <span
          role="img"
          aria-label="現在地"
          className={`${styles.currentLocationDot} ${styles.regionalLocationDot}`}
          style={{ left: locationPoint.x * worldSize - left, top: locationPoint.y * worldSize - top }}
        />
      )}
      {facilities.length === 0 && <p className={styles.empty}>条件に合う温泉がありません</p>}
      <div className={styles.attribution}>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
        <a href={TOKACHI_BORDER_SOURCE} target="_blank" rel="noopener noreferrer">行政区域</a>
      </div>
      {immersive && <div ref={camera} className={styles.camera} aria-hidden="true" />}
    </div>
  );
}
