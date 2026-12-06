import type { LatLng } from "../types/onsen";

interface GoogleBounds {
  extend(position: LatLng): void;
}

type GestureHandling = "cooperative" | "greedy";

interface GoogleMap {
  fitBounds(bounds: GoogleBounds, padding: number): void;
  panTo(position: LatLng): void;
  setZoom(zoom: number): void;
  setCenter(position: LatLng): void;
  getCenter(): { lat(): number; lng(): number } | undefined;
  getZoom(): number | undefined;
  addListener(event: "center_changed" | "zoom_changed", listener: () => void): { remove(): void };
  setOptions(options: { gestureHandling?: GestureHandling; minZoom?: number }): void;
  moveCamera(options: { center: LatLng; zoom: number; tilt: number; heading: number }): void;
}

export interface GoogleMarker extends HTMLElement {
  map: GoogleMap | null;
  zIndex: number;
}

interface GoogleMapsLibraries {
  Map: new (element: HTMLElement, options: {
    center: LatLng;
    zoom: number;
    mapId: string;
    mapTypeControl: boolean;
    streetViewControl: boolean;
    cameraControl: boolean;
    zoomControl: boolean;
    gestureHandling: GestureHandling;
    minZoom: number;
    isFractionalZoomEnabled: boolean;
    headingInteractionEnabled: boolean;
    tiltInteractionEnabled: boolean;
  }) => GoogleMap;
  Polygon: new (options: {
    map: GoogleMap;
    paths: LatLng[][];
    fillColor?: string;
    fillOpacity: number;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight: number;
    clickable: boolean;
    zIndex?: number;
  }) => { setMap(map: GoogleMap | null): void };
  LatLngBounds: new () => GoogleBounds;
  AdvancedMarkerElement: new (options: {
    map: GoogleMap;
    position: LatLng;
    title: string;
    gmpClickable: boolean;
    anchorTop?: string;
  }) => GoogleMarker;
}

type MapsWindow = Window & {
  google?: { maps: {
    Map?: GoogleMapsLibraries["Map"];
    LatLngBounds?: GoogleMapsLibraries["LatLngBounds"];
    importLibrary: (name: string) => Promise<Partial<GoogleMapsLibraries>>;
  } };
  tokachiMapsReady?: () => void;
  gm_authFailure?: () => void;
};

let loading: Promise<GoogleMapsLibraries> | undefined;

export function loadGoogleMaps(key: string): Promise<GoogleMapsLibraries> {
  if (loading) return loading;

  const win = window as MapsWindow;
  const script = document.createElement("script");
  const existingAuthHandler = win.gm_authFailure;
  loading = new Promise<GoogleMapsLibraries>((resolve, reject) => {
    function fail() {
      reject(new Error("Google マップを読み込めませんでした"));
      window.dispatchEvent(new Event("tokachi-maps-error"));
    }

    win.gm_authFailure = () => {
      existingAuthHandler?.();
      fail();
    };

    async function importLibraries() {
      try {
        const maps = win.google?.maps;
        if (!maps) return fail();
        const [{ Map, Polygon }, { AdvancedMarkerElement }, { LatLngBounds }] = await Promise.all([
          maps.importLibrary("maps"), maps.importLibrary("marker"), maps.importLibrary("core")
        ]);
        if (!Map || !Polygon || !AdvancedMarkerElement || !LatLngBounds) return fail();
        resolve({ Map, Polygon, AdvancedMarkerElement, LatLngBounds });
      } catch {
        fail();
      }
    }

    if (win.google?.maps.importLibrary) {
      void importLibraries();
      return;
    }

    win.tokachiMapsReady = () => {
      delete win.tokachiMapsReady;
      void importLibraries();
    };

    const params = new URLSearchParams({
      key, loading: "async", v: "quarterly", language: "ja", region: "JP",
      callback: "tokachiMapsReady"
    });
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.onerror = fail;
    document.head.append(script);
  }).catch((error: unknown) => {
    script.remove();
    delete win.tokachiMapsReady;
    win.gm_authFailure = existingAuthHandler;
    loading = undefined;
    throw error;
  });
  return loading;
}
