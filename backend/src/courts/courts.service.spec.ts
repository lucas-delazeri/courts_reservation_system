import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { FindNearbyCourtsDto } from './dto/find-nearby-courts.dto';
import { CourtsService } from './courts.service';

function makePlace(
  id: string,
  name: string,
  latitude: number,
  longitude: number,
) {
  return {
    id,
    displayName: { text: name },
    formattedAddress: 'Rua Exemplo, 10, Centro',
    location: { latitude, longitude },
    googleMapsUri: `https://maps.google.com/?q=${id}`,
  };
}

describe('CourtsService', () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;
  let service: CourtsService;
  let findUnique: jest.Mock;

  beforeEach(async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-google-api-key';
    findUnique = jest.fn().mockResolvedValue({
      latitude: -23.55,
      longitude: -46.63,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourtsService,
        {
          provide: PrismaService,
          useValue: { user: { findUnique } },
        },
      ],
    }).compile();

    service = module.get<CourtsService>(CourtsService);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.GOOGLE_MAPS_API_KEY;
    } else {
      process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
    }
  });

  it('geocodes a postal code with Google Geocoding API v4', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{ location: { latitude: -29.68, longitude: -53.8 } }],
      }),
    });
    global.fetch = fetchMock;

    await expect(service.geocodePostalCode('97060500')).resolves.toEqual({
      latitude: -29.68,
      longitude: -53.8,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://geocode.googleapis.com/v4/geocode/address?address.postalCode=97060500&regionCode=BR&languageCode=pt-BR&fields=results.location',
      expect.objectContaining({
        headers: {
          Accept: 'application/json',
          'X-Goog-Api-Key': 'test-google-api-key',
        },
      }),
    );
  });

  it('returns no location when Google Geocoding has no results', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    });

    await expect(service.geocodePostalCode('97060500')).resolves.toBeNull();
  });

  it('surfaces Google Geocoding API authorization errors', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        error: { message: 'API key is not authorized for this API.' },
      }),
    });

    await expect(service.geocodePostalCode('97060500')).rejects.toThrow(
      'Google Geocoding retornou HTTP 403. API key is not authorized for this API.',
    );
  });

  it('returns nearby Google Places results for the selected sport', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        places: [makePlace('place-123', 'Clube de Tênis', -23.551, -46.631)],
      }),
    });
    global.fetch = fetchMock;

    const courts = await service.findNearby(
      'user-id',
      Object.assign(new FindNearbyCourtsDto(), {
        sport: 'tennis',
        radiusKm: 10,
      }),
    );

    expect(courts).toEqual([
      expect.objectContaining({
        id: 'place-123',
        name: 'Clube de Tênis',
        sport: 'tennis',
        address: 'Rua Exemplo, 10, Centro',
        mapUrl: 'https://maps.google.com/?q=place-123',
      }),
    ]);
    expect(courts[0].distanceKm).toBeGreaterThan(0);
    expect(courts[0].distanceKm).toBeLessThan(1);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://places.googleapis.com/v1/places:searchText',
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(request.headers).toMatchObject({
      'X-Goog-Api-Key': 'test-google-api-key',
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.primaryType,places.primaryTypeDisplayName,places.types',
    });
    expect(JSON.parse(String(request.body))).toMatchObject({
      textQuery: 'quadras de tênis',
      languageCode: 'pt-BR',
      regionCode: 'BR',
      pageSize: 20,
      locationBias: {
        circle: {
          center: { latitude: -23.55, longitude: -46.63 },
          radius: 10000,
        },
      },
    });
  });

  it('does not label an explicitly identified football place as padel', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        places: [
          makePlace(
            'football-place',
            'Arena de Futebol Society',
            -23.551,
            -46.631,
          ),
          {
            ...makePlace(
              'football-type-place',
              'Arena Esportiva',
              -23.552,
              -46.632,
            ),
            primaryTypeDisplayName: { text: 'Campo de futebol' },
            types: ['sports_complex'],
          },
          makePlace(
            'bola-no-pe',
            'Quadra De Esportes Bola No Pé',
            -23.553,
            -46.633,
          ),
        ],
      }),
    });

    const courts = await service.findNearby(
      'user-id',
      Object.assign(new FindNearbyCourtsDto(), {
        sport: 'padel',
        radiusKm: 10,
      }),
    );

    expect(courts).toEqual([]);
  });

  it('explains when the Google Places request quota is exceeded', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({
        error: { message: 'Quota exceeded for this API.' },
      }),
    });

    await expect(
      service.findNearby(
        'user-id',
        Object.assign(new FindNearbyCourtsDto(), {
          sport: 'football',
          radiusKm: 10,
        }),
      ),
    ).rejects.toThrow(
      'A cota ou o limite de requisições da Google Places API foi atingido (HTTP 429).',
    );
  });

  it('surfaces the Google Places authorization error details', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        error: { message: 'This API key is not authorized for this API.' },
      }),
    });

    await expect(
      service.findNearby(
        'user-id',
        Object.assign(new FindNearbyCourtsDto(), {
          sport: 'football',
          radiusKm: 10,
        }),
      ),
    ).rejects.toThrow(
      'Google Places retornou HTTP 403. This API key is not authorized for this API.',
    );
  });

  it('searches each sport when no filter is selected', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          places: [makePlace('football-place', 'Campo de Futebol', -23.551, -46.631)],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          places: [makePlace('padel-place', 'Arena Padel', -23.552, -46.632)],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          places: [makePlace('tennis-place', 'Clube de Tênis', -23.553, -46.633)],
        }),
      });
    global.fetch = fetchMock;

    const courts = await service.findNearby(
      'user-id',
      Object.assign(new FindNearbyCourtsDto(), { radiusKm: 10 }),
    );

    expect(courts.map((court) => court.sport).sort()).toEqual([
      'football',
      'padel',
      'tennis',
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      fetchMock.mock.calls.map((call) =>
        JSON.parse(String(call[1].body)).textQuery,
      ),
    ).toEqual(['quadras de futebol', 'quadras de padel', 'quadras de tênis']);
  });

  it('filters Google Places results outside the requested radius', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        places: [makePlace('far-place', 'Campo distante', -23.9, -46.63)],
      }),
    });

    const courts = await service.findNearby(
      'user-id',
      Object.assign(new FindNearbyCourtsDto(), {
        sport: 'football',
        radiusKm: 5,
      }),
    );

    expect(courts).toEqual([]);
  });

  it('requires saved coordinates before searching Google Places', async () => {
    findUnique.mockResolvedValue({
      latitude: null,
      longitude: null,
    });
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(
      service.findNearby(
        'user-id',
        Object.assign(new FindNearbyCourtsDto(), { radiusKm: 10 }),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a missing Google Maps API key without making requests', async () => {
    delete process.env.GOOGLE_MAPS_API_KEY;
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(
      service.findNearby(
        'user-id',
        Object.assign(new FindNearbyCourtsDto(), { radiusKm: 10 }),
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(findUnique).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
