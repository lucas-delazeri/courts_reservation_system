export type Coordinates = {
  latitude: number;
  longitude: number;
};

export const DEFAULT_MAP_CENTER: Coordinates = {
  latitude: -23.5505,
  longitude: -46.6333,
};

export async function searchPostalCode(
  postalCode: string,
): Promise<Coordinates> {
  const digits = postalCode.replace(/\D/g, "");
  if (digits.length !== 8) {
    throw new Error("Informe um CEP válido com 8 dígitos.");
  }

  const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:3000";
  const response = await fetch(`${apiUrl}/courts/geocode`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ postalCode: digits }),
  });

  if (!response.ok) {
    const errorData: unknown = await response.json();
    const message =
      typeof errorData === "object" &&
      errorData !== null &&
      "message" in errorData
        ? errorData.message
        : null;
    throw new Error(
      Array.isArray(message)
        ? message.join(", ")
        : typeof message === "string"
          ? message
          : "Não foi possível localizar o CEP no Google Maps.",
    );
  }

  const coordinates: unknown = await response.json();
  if (coordinates === null) {
    throw new Error(
      "O Google Maps não encontrou esse CEP. Verifique o número ou selecione o ponto diretamente no mapa.",
    );
  }

  if (
    typeof coordinates !== "object" ||
    !("latitude" in coordinates) ||
    !("longitude" in coordinates) ||
    typeof coordinates.latitude !== "number" ||
    typeof coordinates.longitude !== "number" ||
    !Number.isFinite(coordinates.latitude) ||
    !Number.isFinite(coordinates.longitude) ||
    coordinates.latitude < -90 ||
    coordinates.latitude > 90 ||
    coordinates.longitude < -180 ||
    coordinates.longitude > 180
  ) {
    throw new Error("O Google Maps retornou coordenadas inválidas.");
  }

  return {
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
  };
}

export function getCurrentLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Este navegador não oferece suporte à localização."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
      () =>
        reject(
          new Error(
            "Não foi possível obter sua localização. Verifique a permissão do navegador.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}
