import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import { TOKACHI_BORDER, TOKACHI_BORDER_SOURCE } from "../data/tokachiBorder";
import { loadGoogleMaps, type GoogleMarker } from "../lib/googleMaps";
import { clusterFacilities, clusterLabel, clusterZoom, type MapCluster } from "../lib/mapClusters";
import { constrainToTokachi, CURRENT_LOCATION_ZOOM, facilityDetailZoom, HOKKAIDO_OVERVIEW_CENTER, hokkaidoOverviewZoom, OBIHIRO_INITIAL_VIEW, project, unproject } from "../lib/mapViewport";
import type { LatLng, Onsen } from "../types/onsen";
import { RegionalMap } from "./RegionalMap";
import styles from "./TokachiMap.module.css";

const MAP_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? "";
const MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";
const MAP_PAN_THRESHOLD = 40;
const MAP_PINCH_MIN_DISTANCE = 12;
const MAP_PINCH_THRESHOLD = 0.18;

interface TokachiMapProps {
  allOnsen: Onsen[];
  highlightedIds: Set<string>;
  selectedId?: string;
  runnerUpIds: string[];
  onSelectOnsen: (id: string) => void;
  onMapExplore?: () => void;
  immersive?: boolean;
  mobile?: boolean;
}

interface PinMapProps {
  facilities: Onsen[];
  unfiltered: boolean;
  selected?: Onsen;
  runnerUpIds: string[];
  onSelectOnsen: (id: string) => void;
  onMapExplore?: () => void;
  currentLocation?: LatLng;
}

function sampleMapTouch(event: TouchEvent<HTMLElement>) {
  const touches = Array.from(event.touches).filter(({ target }) =>
    target instanceof Node && event.currentTarget.contains(target)
  );
  const [first, second] = touches;
  if (!first || touches.length > 2) return undefined;
  return {
    count: touches.length,
    x: second ? (first.clientX + second.clientX) / 2 : first.clientX,
    y: second ? (first.clientY + second.clientY) / 2 : first.clientY,
    span: second ? Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY) : 0
  };
}

// The exterior loop winds opposite to the Tokachi outline and reaches beyond the widest viewport at minimum zoom.
const GOOGLE_MASK_OUTER: LatLng[] = [
  { lat: 16, lng: 65 }, { lat: 16, lng: 179 },
  { lat: 67, lng: 179 }, { lat: 67, lng: 65 }
];

function GooglePinMap({
  facilities, unfiltered, selected, runnerUpIds, onSelectOnsen, onMapExplore, currentLocation, onError, immersive
}: PinMapProps & { onError: () => void; immersive: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const markers = useRef<Array<{ marker: GoogleMarker; cluster: MapCluster }>>([]);
  const selectRef = useRef(onSelectOnsen);
  const exploreRef = useRef(onMapExplore);
  const [zoom, setZoom] = useState(OBIHIRO_INITIAL_VIEW.zoom);
  const clusters = useMemo(() => clusterFacilities(facilities, zoom), [facilities, zoom]);
  const [engine, setEngine] = useState<{
    library: Awaited<ReturnType<typeof loadGoogleMaps>>;
    map: InstanceType<Awaited<ReturnType<typeof loadGoogleMaps>>["Map"]>;
  }>();
  const lastFit = useRef<{ engine: typeof engine; facilities: Onsen[] }>();

  useEffect(() => { selectRef.current = onSelectOnsen; }, [onSelectOnsen]);
  useEffect(() => { exploreRef.current = onMapExplore; }, [onMapExplore]);

  useEffect(() => {
    let active = true;
    let cleanupMap: (() => void) | undefined;
    const element = stage.current;
    const failed = () => { if (active) onError(); };
    window.addEventListener("tokachi-maps-error", failed);
    loadGoogleMaps(MAP_KEY).then((library) => {
      if (!active || !element) return;
      const getMinZoom = () => Math.floor(hokkaidoOverviewZoom(element.clientWidth, element.clientHeight));
      let minZoom = getMinZoom();
      const map = new library.Map(element, {
        ...OBIHIRO_INITIAL_VIEW, mapId: MAP_ID,
        mapTypeControl: false, streetViewControl: false, cameraControl: false, zoomControl: false,
        gestureHandling: "cooperative",
        minZoom,
        isFractionalZoomEnabled: true,
        headingInteractionEnabled: false, tiltInteractionEnabled: false
      });
      const mask = new library.Polygon({
        map, paths: [GOOGLE_MASK_OUTER, TOKACHI_BORDER], fillColor: "#26241f",
        fillOpacity: 0.2, strokeWeight: 0, clickable: false, zIndex: 0
      });
      const shadow = new library.Polygon({
        map, paths: [TOKACHI_BORDER], fillOpacity: 0, strokeColor: "#26241f",
        strokeOpacity: 0.18, strokeWeight: 5, clickable: false, zIndex: 1
      });
      const rim = new library.Polygon({
        map, paths: [TOKACHI_BORDER], fillOpacity: 0, strokeColor: "#fffefa",
        strokeOpacity: 0.8, strokeWeight: 1, clickable: false, zIndex: 2
      });
      function keepCenterInTokachi() {
        const center = map.getCenter();
        if (!center) return;
        const position = { lat: center.lat(), lng: center.lng() };
        const next = map.getZoom() === minZoom
          ? HOKKAIDO_OVERVIEW_CENTER
          : unproject(constrainToTokachi(project(position)));
        if (Math.abs(next.lat - position.lat) > 1e-7 || Math.abs(next.lng - position.lng) > 1e-7) {
          map.setCenter(next);
        }
      }
      const centerListener = map.addListener("center_changed", keepCenterInTokachi);
      const zoomListener = map.addListener("zoom_changed", () => {
        keepCenterInTokachi();
        const currentZoom = map.getZoom();
        if (currentZoom !== undefined) setZoom(currentZoom);
      });
      const observer = new ResizeObserver(() => {
        minZoom = getMinZoom();
        map.setOptions({ minZoom });
        keepCenterInTokachi();
      });
      observer.observe(element);
      cleanupMap = () => {
        observer.disconnect();
        centerListener.remove();
        zoomListener.remove();
        mask.setMap(null);
        shadow.setMap(null);
        rim.setMap(null);
      };
      setEngine({ library, map });
    }).catch(failed);
    return () => {
      active = false;
      cleanupMap?.();
      window.removeEventListener("tokachi-maps-error", failed);
    };
  }, [onError]);

  useEffect(() => {
    engine?.map.setOptions({ gestureHandling: immersive ? "greedy" : "cooperative" });
  }, [engine, immersive]);

  useEffect(() => {
    if (!engine) return;
    const { library, map } = engine;
    const pins = clusters.map((cluster) => {
      const [facility] = cluster.facilities;
      const count = cluster.facilities.length;
      const grouped = count > 1;
      const position = grouped ? unproject(cluster.center) : facility.coords;
      const marker = new library.AdvancedMarkerElement({
        map,
        position,
        title: grouped ? clusterLabel(count) : `${facility.name}（${facility.area}）`,
        anchorTop: "-50%",
        gmpClickable: true
      });
      const dot = document.createElement("span");
      dot.className = grouped ? styles.clusterDot : styles.dot;
      dot.setAttribute("aria-hidden", "true");
      if (grouped) dot.textContent = String(count);
      marker.append(dot);
      marker.addEventListener("gmp-click", () => {
        if (grouped) {
          const nextZoom = clusterZoom(cluster, map.getZoom() ?? zoom);
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            map.moveCamera({ center: position, zoom: nextZoom, tilt: 0, heading: 0 });
          } else {
            map.setZoom(nextZoom);
            map.panTo(position);
          }
          exploreRef.current?.();
        } else {
          selectRef.current(facility.id);
        }
      });
      return { marker, cluster };
    });
    markers.current = pins;
    return () => {
      for (const { marker } of pins) marker.map = null;
      markers.current = [];
    };
  }, [clusters, engine, zoom]);

  useEffect(() => {
    if (!engine) return;
    const { library, map } = engine;
    const fitChanged = lastFit.current?.engine !== engine || lastFit.current.facilities !== facilities;
    lastFit.current = { engine, facilities };

    if (selected && stage.current) {
      map.moveCamera({
        center: selected.coords,
        zoom: facilityDetailZoom(selected.coords.lat, stage.current.clientWidth),
        tilt: 0,
        heading: 0
      });
      return;
    }

    if (!fitChanged) return;
    if (unfiltered) {
      map.moveCamera({ ...OBIHIRO_INITIAL_VIEW, tilt: 0, heading: 0 });
    } else if (facilities.length === 1) {
      map.panTo(facilities[0].coords);
      map.setZoom(15);
    } else if (facilities.length > 1) {
      const positions = facilities.map(({ coords }) => coords);
      const first = positions[0];
      if (positions.every(({ lat, lng }) => Math.abs(lat - first.lat) < 0.003 && Math.abs(lng - first.lng) < 0.003)) {
        map.panTo(first);
        map.setZoom(15);
      } else {
        const bounds = new library.LatLngBounds();
        for (const position of positions) bounds.extend(position);
        map.fitBounds(bounds, 36);
      }
    }
  }, [engine, facilities, selected, unfiltered]);

  useEffect(() => {
    if (!engine || !currentLocation) return;
    const { library, map } = engine;
    const marker = new library.AdvancedMarkerElement({
      map, position: currentLocation, title: "現在地", anchorTop: "-50%", gmpClickable: false
    });
    const dot = document.createElement("span");
    dot.className = styles.currentLocationDot;
    marker.append(dot);
    map.moveCamera({ center: currentLocation, zoom: CURRENT_LOCATION_ZOOM, tilt: 0, heading: 0 });
    return () => { marker.map = null; };
  }, [engine, currentLocation]);

  useEffect(() => {
    for (const { marker, cluster } of markers.current) {
      const grouped = cluster.facilities.length > 1;
      const active = cluster.facilities.some(({ id }) => id === selected?.id);
      const dot = marker.firstElementChild;
      if (grouped) {
        dot?.classList.toggle(styles.clusterDotSelected, active);
        marker.zIndex = active ? 3 : 2;
      } else {
        const runnerUp = runnerUpIds.includes(cluster.facilities[0].id);
        dot?.classList.toggle(styles.dotSelected, active);
        dot?.classList.toggle(styles.dotRunnerUp, runnerUp && !active);
        marker.setAttribute("aria-pressed", String(active));
        marker.zIndex = active ? 3 : runnerUp ? 2 : 1;
      }
    }
  }, [clusters, engine, selected, runnerUpIds]);

  return (
    <div className={styles.stage}>
      <div ref={stage} className={styles.googleCanvas} aria-label="Google マップ上の温泉施設" />
      <div className={`${styles.attribution} ${styles.googleAttribution}`}>
        <a href={TOKACHI_BORDER_SOURCE} target="_blank" rel="noopener noreferrer">行政区域</a>
      </div>
    </div>
  );
}

export function TokachiMap({
  allOnsen, highlightedIds, selectedId, runnerUpIds, onSelectOnsen, onMapExplore, immersive = false, mobile = false
}: TokachiMapProps) {
  const [googleFailed, setGoogleFailed] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LatLng>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const touchStart = useRef<ReturnType<typeof sampleMapTouch>>();
  const onGoogleError = useCallback(() => setGoogleFailed(true), []);
  const facilities = useMemo(
    () => allOnsen.filter((facility) => highlightedIds.has(facility.id)),
    [allOnsen, highlightedIds]
  );
  const selected = allOnsen.find((facility) => facility.id === selectedId);
  const mapFacilities = useMemo(
    () => selected && !highlightedIds.has(selected.id) ? [...facilities, selected] : facilities,
    [facilities, highlightedIds, selected]
  );
  const showGooglePins = Boolean(MAP_KEY) && !googleFailed;
  const unfiltered = facilities.length === allOnsen.length;
  const props = { facilities: mapFacilities, unfiltered, selected, runnerUpIds, onSelectOnsen, onMapExplore, currentLocation };
  const selection = selected && (
    <div className={styles.selection} aria-live="polite">
      <span className={styles.selectionStatus}>選択中</span>
      <strong className={styles.selectionName}>{selected.name}</strong>
      <span className={styles.selectionArea}>{selected.area}・{selected.subArea}</span>
      <a className={styles.detailLink} href="#onsen-detail">詳細を見る</a>
    </div>
  );

  function showCurrentLocation() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocationError("現在地の表示には位置情報に対応したブラウザとHTTPS接続が必要です。");
      return;
    }

    setLocationError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocating(false);
      const location = { lat: coords.latitude, lng: coords.longitude };
      const point = project(location);
      const nearest = constrainToTokachi(point);
      if (Math.hypot(nearest.x - point.x, nearest.y - point.y) > 1e-9) {
        setCurrentLocation(undefined);
        setLocationError("現在地は十勝の表示エリア外です。");
        return;
      }
      setCurrentLocation(location);
    }, (error) => {
      setLocating(false);
      const message = error.code === error.PERMISSION_DENIED
        ? "現在地を表示するには、ブラウザで位置情報の利用を許可してください。"
        : "現在地を取得できませんでした。もう一度お試しください。";
      setLocationError(message);
    }, { timeout: 10_000, maximumAge: 30_000 });
  }

  function resetTouchStart(event: TouchEvent<HTMLElement>) {
    touchStart.current = onMapExplore ? sampleMapTouch(event) : undefined;
  }

  function handleTouchMove(event: TouchEvent<HTMLElement>) {
    if (!onMapExplore) return;
    const start = touchStart.current;
    const current = sampleMapTouch(event);
    if (!start || !current || start.count !== current.count) return;

    const pan = Math.hypot(current.x - start.x, current.y - start.y);
    const pinch = Math.abs(current.span - start.span);
    if (
      pan >= MAP_PAN_THRESHOLD ||
      (pinch >= MAP_PINCH_MIN_DISTANCE && pinch >= MAP_PINCH_THRESHOLD * Math.max(start.span, current.span))
    ) {
      touchStart.current = undefined;
      onMapExplore();
    }
  }

  return (
    <section
      className={`${styles.card} ${mobile ? styles.mobile : immersive ? styles.immersive : ""}`}
      aria-label="十勝の温泉地図"
      onTouchStartCapture={resetTouchStart}
      onTouchEndCapture={resetTouchStart}
      onTouchCancelCapture={resetTouchStart}
      onTouchMoveCapture={handleTouchMove}
    >
      {!immersive && !mobile && (
        <header className={styles.toolbar}>
          <h2 className={styles.title}>温泉マップ</h2>
          <span className={styles.count}>{facilities.length}件</span>
        </header>
      )}
      {showGooglePins ? (
        <GooglePinMap {...props} onError={onGoogleError} immersive={immersive} />
      ) : (
        <RegionalMap {...props} immersive={immersive} />
      )}
      <div className={styles.locationControl}>
        <button
          type="button"
          className={styles.locationButton}
          onClick={showCurrentLocation}
          disabled={locating}
          aria-label="現在地を表示"
          aria-busy={locating}
          title="現在地を表示"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="7.5" />
            <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
          </svg>
        </button>
        <div role="status" className={styles.locationMessage}>
          {locating ? "現在地を取得中…" : locationError}
        </div>
      </div>
      {!immersive && !mobile && selection && (
        <footer className={styles.mapFooter}>{selection}</footer>
      )}
    </section>
  );
}
