jest.unmock("./LocationMap");

import { act, render, waitFor } from "@testing-library/react";
import LocationMap from "./LocationMap";

type TestLatLng = { lat: number; lng: number };
type TestMapClick = { latLng?: TestLatLng };
type TestMapInstance = {
  addListener(
    eventName: "click",
    handler: (event: TestMapClick) => void,
  ): { remove: () => void };
  setCenter(position: TestLatLng): void;
};

const maps: TestGoogleMap[] = [];
const markers: TestGoogleMarker[] = [];

class TestGoogleMap {
  clickHandler: ((event: TestMapClick) => void) | null = null;
  centers: TestLatLng[] = [];

  constructor(
    readonly element: HTMLElement,
    readonly options: {
      center: TestLatLng;
      zoom: number;
      gestureHandling: string;
    },
  ) {
    maps.push(this);
  }

  addListener(
    _eventName: "click",
    handler: (event: TestMapClick) => void,
  ): { remove: () => void } {
    this.clickHandler = handler;
    return { remove: jest.fn() };
  }

  setCenter(position: TestLatLng): void {
    this.centers.push(position);
  }
}

class TestGoogleMarker {
  positions: TestLatLng[] = [];
  maps: Array<TestMapInstance | null> = [];

  constructor(
    readonly options: {
      map: TestMapInstance;
      position: TestLatLng;
      title: string;
    },
  ) {
    markers.push(this);
  }

  setMap(map: TestMapInstance | null): void {
    this.maps.push(map);
  }

  setPosition(position: TestLatLng): void {
    this.positions.push(position);
  }
}

describe("LocationMap", () => {
  const originalApiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

  beforeEach(() => {
    maps.length = 0;
    markers.length = 0;
    process.env.REACT_APP_GOOGLE_MAPS_API_KEY = "browser-restricted-test-key";
    window.google = {
      maps: {
        Map: TestGoogleMap,
        Marker: TestGoogleMarker,
      },
    };
  });

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    } else {
      process.env.REACT_APP_GOOGLE_MAPS_API_KEY = originalApiKey;
    }
    delete window.google;
  });

  it("creates a Google map, marks the saved location, and reports map clicks", async () => {
    const onChange = jest.fn();
    const position = { latitude: -23.55, longitude: -46.63 };
    const { container } = render(
      <LocationMap position={position} onChange={onChange} />,
    );

    await waitFor(() => expect(maps).toHaveLength(1));

    expect(maps[0].element).toBe(
      container.querySelector(".location-map"),
    );
    expect(maps[0].options).toEqual({
      center: { lat: -23.55, lng: -46.63 },
      zoom: 12,
      gestureHandling: "greedy",
    });
    expect(markers[0].options.position).toEqual({
      lat: -23.55,
      lng: -46.63,
    });

    act(() => {
      maps[0].clickHandler?.({ latLng: { lat: -23.6, lng: -46.7 } });
    });
    expect(onChange).toHaveBeenCalledWith({
      latitude: -23.6,
      longitude: -46.7,
    });
  });
});
