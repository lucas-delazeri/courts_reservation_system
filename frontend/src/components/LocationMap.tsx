import { useEffect, useRef, useState } from "react";
import { Coordinates, DEFAULT_MAP_CENTER, searchPostalCode } from "../location";
import "./LocationMap.css";
import { GoogleMapsApi, GoogleLatLng, LocationMapProps, GoogleMapInstance, GoogleMarker, GoogleMapsListener } from "../types";

declare global {
  interface Window {
    google?: {
      maps?: GoogleMapsApi;
    };
  }
}

let googleMapsScriptPromise: Promise<void> | null = null;

function loadGoogleMapsApi(apiKey: string): Promise<void> {
  if (typeof window.google?.maps?.Map === "function") {
    return Promise.resolve();
  }
  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise;
  }

  googleMapsScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=maps&v=weekly`;
    script.async = true;
    script.onload = () => {
      if (typeof window.google?.maps?.Map === "function") {
        resolve();
      } else {
        reject(
          new Error(
            "A biblioteca Maps JavaScript API não foi carregada. Verifique a chave e as APIs ativadas no Google Cloud.",
          ),
        );
      }
    };
    script.onerror = () => {
      reject(new Error("Não foi possível carregar o mapa do Google Maps."));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    googleMapsScriptPromise = null;
    throw error;
  });

  return googleMapsScriptPromise;
}

function toGoogleLatLng(position: Coordinates): GoogleLatLng {
  return { lat: position.latitude, lng: position.longitude };
}

function LocationMap({ position, onChange }: LocationMapProps) {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const markerRef = useRef<GoogleMarker | null>(null);
  const positionRef = useRef(position);
  const onChangeRef = useRef(onChange);
  const [postalCode, setPostalCode] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [searchError, setSearchError] = useState("");
  const [mapError, setMapError] = useState("");
  const [isMapLoading, setIsMapLoading] = useState(true);

  positionRef.current = position;
  onChangeRef.current = onChange;

  useEffect(() => {
    let isCancelled = false;
    let clickListener: GoogleMapsListener | null = null;

    async function initializeMap() {
      const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY?.trim();
      if (!apiKey) {
        throw new Error(
          "Configure REACT_APP_GOOGLE_MAPS_API_KEY no frontend para exibir o mapa.",
        );
      }

      await loadGoogleMapsApi(apiKey);
      if (isCancelled) {
        return;
      }

      const mapsApi = window.google?.maps;
      const mapElement = mapElementRef.current;
      if (!mapsApi || !mapElement || typeof mapsApi.Map !== "function") {
        throw new Error(
          "O Google Maps não pôde ser inicializado. Verifique se a Maps JavaScript API está ativada para essa chave.",
        );
      }

      const initialPosition = positionRef.current ?? DEFAULT_MAP_CENTER;
      const map = new mapsApi.Map(mapElement, {
        center: toGoogleLatLng(initialPosition),
        zoom: 12,
        gestureHandling: "greedy",
      });
      mapRef.current = map;

      if (positionRef.current) {
        markerRef.current = new mapsApi.Marker({
          map,
          position: toGoogleLatLng(positionRef.current),
          title: "Localização selecionada",
        });
      }

      clickListener = map.addListener("click", (event) => {
        if (event.latLng) {
          onChangeRef.current({
            latitude: event.latLng.lat,
            longitude: event.latLng.lng,
          });
        }
      });
      setIsMapLoading(false);
    }

    void initializeMap().catch((error: unknown) => {
      if (!isCancelled) {
        setMapError(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o mapa do Google Maps.",
        );
        setIsMapLoading(false);
      }
    });

    return () => {
      isCancelled = true;
      clickListener?.remove();
      markerRef.current?.setMap(null);
      markerRef.current = null;
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const center = position ?? DEFAULT_MAP_CENTER;
    map.setCenter(toGoogleLatLng(center));

    if (!position) {
      markerRef.current?.setMap(null);
      markerRef.current = null;
      return;
    }

    if (markerRef.current) {
      markerRef.current.setPosition(toGoogleLatLng(position));
      return;
    }

    const mapsApi = window.google?.maps;
    if (mapsApi) {
      markerRef.current = new mapsApi.Marker({
        map,
        position: toGoogleLatLng(position),
        title: "Localização selecionada",
      });
    }
  }, [position]);

  async function handlePostalCodeSearch() {
    setIsSearching(true);
    setSearchMessage("");
    setSearchError("");

    try {
      const coordinates = await searchPostalCode(postalCode);
      onChange(coordinates);
      setSearchMessage(
        "CEP localizado. Confira o ponto no mapa e ajuste o marcador, se necessário.",
      );
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Não foi possível localizar esse CEP.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div
      className="location-map-frame"
      aria-label="Mapa para selecionar localização"
    >
      <div className="cep-search">
        <label htmlFor="location-postal-code">Buscar localização por CEP</label>
        <div className="cep-search-controls">
          <input
            id="location-postal-code"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={9}
            placeholder="00000-000"
            value={postalCode}
            onChange={(event) => setPostalCode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handlePostalCodeSearch();
              }
            }}
          />
          <button
            type="button"
            onClick={handlePostalCodeSearch}
            disabled={isSearching || isMapLoading}
          >
            {isSearching ? "Buscando..." : "Buscar CEP"}
          </button>
        </div>
        <p className="cep-search-note">
          A busca consulta o CEP na Geocoding API v4 do{" "}
          <a href="https://maps.google.com/" target="_blank" rel="noreferrer">
            Google Maps
          </a>
          . O resultado pode ser aproximado; você pode ajustar o ponto no mapa.
        </p>
        {searchError && (
          <p className="cep-search-error" role="alert">
            {searchError}
          </p>
        )}
        {searchMessage && (
          <p className="cep-search-message" role="status">
            {searchMessage}
          </p>
        )}
      </div>
      {isMapLoading && !mapError && (
        <p className="location-map-status" role="status">
          Carregando mapa do Google Maps...
        </p>
      )}
      {mapError && (
        <p className="location-map-error" role="alert">
          {mapError}
        </p>
      )}
      <div
        ref={mapElementRef}
        className="location-map"
        aria-label="Mapa do Google Maps"
      />
    </div>
  );
}

export default LocationMap;
