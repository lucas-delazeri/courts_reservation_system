import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  COURT_SPORT_FILTERS,
  type CourtSportFilter,
  FindNearbyCourtsDto,
} from './dto/find-nearby-courts.dto';

type GooglePlacesResponse = {
  places: unknown[];
};

type GoogleGeocodingResponse = {
  results: unknown[];
};

type Coordinates = {
  latitude: number;
  longitude: number;
};

type GooglePlace = {
  id: string;
  displayName: { text: string };
  location: { latitude: number; longitude: number };
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  types?: string[];
  formattedAddress?: string;
  googleMapsUri?: string;
};

export type NearbyCourt = {
  id: string;
  name: string;
  sport: CourtSportFilter;
  latitude: number;
  longitude: number;
  distanceKm: number;
  address: string | null;
  mapUrl: string;
};

const SPORT_SEARCH_QUERIES: Record<CourtSportFilter, string> = {
  football: 'quadras de futebol',
  padel: 'quadras de padel',
  tennis: 'quadras de tênis',
};

const GOOGLE_PLACES_SEARCH_URL =
  'https://places.googleapis.com/v1/places:searchText';
const GOOGLE_GEOCODING_URL =
  'https://geocode.googleapis.com/v4/geocode/address';
const GOOGLE_PLACES_FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.primaryType,places.primaryTypeDisplayName,places.types';

@Injectable()
export class CourtsService {
  private readonly logger = new Logger(CourtsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async geocodePostalCode(postalCode: string): Promise<Coordinates | null> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Configure GOOGLE_MAPS_API_KEY no backend para buscar endereços.',
      );
    }

    const parameters = new URLSearchParams({
      'address.postalCode': postalCode,
      regionCode: 'BR',
      languageCode: 'pt-BR',
      fields: 'results.location',
    });

    let response: Response;
    try {
      response = await fetch(
        `${GOOGLE_GEOCODING_URL}?${parameters.toString()}`,
        {
          headers: {
            Accept: 'application/json',
            'X-Goog-Api-Key': apiKey,
          },
          signal: AbortSignal.timeout(20000),
        },
      );
    } catch (error) {
      this.logger.warn(
        `Google Geocoding request failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'Não foi possível conectar à Geocoding API do Google. Tente novamente.',
      );
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch (error) {
      this.logger.warn(
        `Google Geocoding returned invalid JSON: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'A Geocoding API do Google retornou uma resposta inválida.',
      );
    }

    if (!response.ok) {
      const googleMessage =
        isRecord(data) &&
        isRecord(data.error) &&
        typeof data.error.message === 'string'
          ? ` ${data.error.message}`
          : '';
      this.logger.warn(`Google Geocoding returned HTTP ${response.status}`);
      throw new ServiceUnavailableException(
        `Google Geocoding retornou HTTP ${response.status}.${googleMessage}`,
      );
    }

    if (!isGoogleGeocodingResponse(data)) {
      throw new ServiceUnavailableException(
        'A Geocoding API do Google retornou dados em formato inválido.',
      );
    }

    if (data.results.length === 0) {
      return null;
    }

    const firstResult = data.results[0];
    if (!isRecord(firstResult) || !isValidCoordinates(firstResult.location)) {
      throw new ServiceUnavailableException(
        'A Geocoding API do Google retornou coordenadas inválidas.',
      );
    }

    return firstResult.location;
  }

  async findNearby(
    userId: string,
    filters: FindNearbyCourtsDto,
  ): Promise<NearbyCourt[]> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Configure GOOGLE_MAPS_API_KEY no backend para buscar quadras.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { latitude: true, longitude: true },
    });

    if (
      !user ||
      typeof user.latitude !== 'number' ||
      typeof user.longitude !== 'number'
    ) {
      throw new BadRequestException(
        'Salve sua localização no perfil antes de buscar quadras próximas.',
      );
    }

    const { latitude, longitude } = user;
    const sports = filters.sport ? [filters.sport] : COURT_SPORT_FILTERS;
    const searches = await Promise.all(
      sports.map(async (sport) => ({
        sport,
        places: await this.searchPlaces(
          apiKey,
          latitude,
          longitude,
          filters.radiusKm,
          sport,
        ),
      })),
    );

    const courts = new Map<string, NearbyCourt>();
    for (const { sport, places } of searches) {
      for (const candidate of places) {
        if (!isGooglePlace(candidate) || !matchesSport(candidate, sport)) {
          continue;
        }

        const position = candidate.location;

        const distanceKm = calculateDistanceKm(
          latitude,
          longitude,
          position.latitude,
          position.longitude,
        );
        if (distanceKm > filters.radiusKm) {
          continue;
        }

        if (!courts.has(candidate.id)) {
          courts.set(candidate.id, {
            id: candidate.id,
            name: candidate.displayName.text,
            sport,
            latitude: position.latitude,
            longitude: position.longitude,
            distanceKm: Math.round(distanceKm * 10) / 10,
            address: candidate.formattedAddress?.trim() || null,
            mapUrl:
              candidate.googleMapsUri ??
              `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(candidate.id)}`,
          });
        }
      }
    }

    return [...courts.values()].sort(
      (first, second) => first.distanceKm - second.distanceKm,
    );
  }

  private async searchPlaces(
    apiKey: string,
    latitude: number,
    longitude: number,
    radiusKm: number,
    sport: CourtSportFilter,
  ): Promise<unknown[]> {
    return this.requestPlacesSearch(
      apiKey,
      {
        textQuery: SPORT_SEARCH_QUERIES[sport],
        languageCode: 'pt-BR',
        regionCode: 'BR',
        pageSize: 20,
        rankPreference: 'DISTANCE',
        locationBias: {
          circle: {
            center: { latitude, longitude },
            radius: radiusKm * 1000,
          },
        },
      },
      GOOGLE_PLACES_FIELD_MASK,
    );
  }

  private async requestPlacesSearch(
    apiKey: string,
    requestBody: Record<string, unknown>,
    fieldMask: string,
  ): Promise<unknown[]> {
    let response: Response;
    try {
      response = await fetch(GOOGLE_PLACES_SEARCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(20000),
      });
    } catch (error) {
      this.logger.warn(
        `Google Places request failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'Não foi possível conectar ao Google Places. Tente novamente.',
      );
    }

    if (!response.ok) {
      let googleMessage: string | null = null;
      try {
        const errorData: unknown = await response.json();
        if (
          isRecord(errorData) &&
          isRecord(errorData.error) &&
          typeof errorData.error.message === 'string'
        ) {
          googleMessage = errorData.error.message;
        }
      } catch (error) {
        this.logger.warn(
          `Google Places error response was not valid JSON: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      const providerDetails = googleMessage ? ` ${googleMessage}` : '';
      this.logger.warn(
        `Google Places returned HTTP ${response.status}.${providerDetails}`,
      );
      if (response.status === 429) {
        throw new ServiceUnavailableException(
          `A cota ou o limite de requisições da Google Places API foi atingido (HTTP 429).${providerDetails}`,
        );
      }

      throw new ServiceUnavailableException(
        `Google Places retornou HTTP ${response.status}.${providerDetails || ' Verifique se a Places API (New), o faturamento e as restrições da chave estão configurados.'}`,
      );
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch (error) {
      this.logger.warn(
        `Google Places returned invalid JSON: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'O Google Places retornou uma resposta inválida.',
      );
    }

    if (!isGooglePlacesResponse(data)) {
      throw new ServiceUnavailableException(
        'O Google Places retornou dados em formato inválido.',
      );
    }

    return data.places;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isGooglePlacesResponse(
  value: unknown,
): value is GooglePlacesResponse {
  return isRecord(value) && Array.isArray(value.places);
}

function isGoogleGeocodingResponse(
  value: unknown,
): value is GoogleGeocodingResponse {
  return isRecord(value) && Array.isArray(value.results);
}

function isValidCoordinates(value: unknown): value is Coordinates {
  return (
    isRecord(value) &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    value.longitude >= -180 &&
    value.longitude <= 180
  );
}

function isGooglePlace(value: unknown): value is GooglePlace {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !isRecord(value.displayName) ||
    typeof value.displayName.text !== 'string' ||
    !value.displayName.text.trim() ||
    !isRecord(value.location) ||
    typeof value.location.latitude !== 'number' ||
    typeof value.location.longitude !== 'number' ||
    !Number.isFinite(value.location.latitude) ||
    !Number.isFinite(value.location.longitude) ||
    value.location.latitude < -90 ||
    value.location.latitude > 90 ||
    value.location.longitude < -180 ||
    value.location.longitude > 180
  ) {
    return false;
  }

  return (
    (value.primaryType === undefined ||
      typeof value.primaryType === 'string') &&
    (value.primaryTypeDisplayName === undefined ||
      (isRecord(value.primaryTypeDisplayName) &&
        typeof value.primaryTypeDisplayName.text === 'string')) &&
    (value.types === undefined ||
      (Array.isArray(value.types) &&
        value.types.every((type) => typeof type === 'string'))) &&
    (value.formattedAddress === undefined ||
      typeof value.formattedAddress === 'string') &&
    (value.googleMapsUri === undefined ||
      typeof value.googleMapsUri === 'string')
  );
}

function matchesSport(place: GooglePlace, requestedSport: CourtSportFilter) {
  const searchText = normalizeSportText(
    [
      place.displayName.text,
      place.primaryTypeDisplayName?.text,
      place.primaryType,
      ...(place.types ?? []),
    ]
      .filter(Boolean)
      .join(' '),
  );
  const identifiedSports = new Set<CourtSportFilter>();

  if (/\b(futebol|football|futsal|society|bola\s+no\s+pe)\b/.test(searchText)) {
    identifiedSports.add('football');
  }
  if (/\b(padel)\b/.test(searchText)) {
    identifiedSports.add('padel');
  }
  if (
    /\b(tenis|tennis)\b/.test(searchText) ||
    (place.types ?? []).includes('tennis_court') ||
    place.primaryType === 'tennis_court'
  ) {
    identifiedSports.add('tennis');
  }

  return identifiedSports.size === 0 || identifiedSports.has(requestedSport);
}

function normalizeSportText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/_/g, ' ')
    .toLowerCase();
}

function calculateDistanceKm(
  firstLatitude: number,
  firstLongitude: number,
  secondLatitude: number,
  secondLongitude: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(secondLatitude - firstLatitude);
  const longitudeDelta = toRadians(secondLongitude - firstLongitude);
  const firstLatitudeRadians = toRadians(firstLatitude);
  const secondLatitudeRadians = toRadians(secondLatitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitudeRadians) *
      Math.cos(secondLatitudeRadians) *
      Math.sin(longitudeDelta / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));

  return (
    6371.0088 *
    2 *
    Math.atan2(Math.sqrt(boundedHaversine), Math.sqrt(1 - boundedHaversine))
  );
}
