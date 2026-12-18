import type { Coordinates } from "./location";

export type CourtImage = {
  src: string;
  alt: string;
};

export type Court = {
  id: string;
  name: string;
  sport: string;
  hourlyPrice: number;
  description: string;
  images: CourtImage[];
};

export type NearbyCourtSport = "football" | "padel" | "tennis";

export type NearbyCourt = {
  id: string;
  name: string;
  sport: NearbyCourtSport;
  latitude: number;
  longitude: number;
  distanceKm: number;
  address: string | null;
  mapUrl: string;
};

export type GoogleLatLng = {
  lat: number;
  lng: number;
};

export type GoogleMapClickEvent = {
  latLng?: GoogleLatLng;
};

export type GoogleMapInstance = {
  addListener(
    eventName: "click",
    handler: (event: GoogleMapClickEvent) => void,
  ): GoogleMapsListener;
  setCenter(position: GoogleLatLng): void;
};

export type GoogleMapsListener = {
  remove(): void;
};

export type GoogleMarker = {
  setMap(map: GoogleMapInstance | null): void;
  setPosition(position: GoogleLatLng): void;
};

export type GoogleMapsApi = {
  Map: new (
    element: HTMLElement,
    options: { center: GoogleLatLng; zoom: number; gestureHandling: string },
  ) => GoogleMapInstance;
  Marker: new (options: {
    map: GoogleMapInstance;
    position: GoogleLatLng;
    title: string;
  }) => GoogleMarker;
};

export type LocationMapProps = {
  position: Coordinates | null;
  onChange: (position: Coordinates) => void;
};