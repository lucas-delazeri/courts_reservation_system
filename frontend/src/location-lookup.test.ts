import { searchPostalCode } from "./location";

describe("searchPostalCode", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("normalizes the CEP and returns Google Geocoding coordinates", async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ latitude: -29.68, longitude: -53.8 }),
    });
    global.fetch = fetchMock;

    await expect(searchPostalCode("97060-500")).resolves.toEqual({
      latitude: -29.68,
      longitude: -53.8,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/courts/geocode",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postalCode: "97060500" }),
      },
    );
  });

  it("rejects invalid CEPs without making an external request", async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(searchPostalCode("123")).rejects.toThrow(
      "Informe um CEP válido com 8 dígitos.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports when Google has no result for the CEP", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => null,
    });

    await expect(searchPostalCode("97060500")).rejects.toThrow(
      "O Google Maps não encontrou esse CEP.",
    );
  });

  it("surfaces Google Geocoding API errors from the backend", async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        message:
          "Google Geocoding retornou HTTP 403. A chave não pode usar essa API.",
      }),
    });
    global.fetch = fetchMock;

    await expect(searchPostalCode("97060500")).rejects.toThrow(
      "Google Geocoding retornou HTTP 403. A chave não pode usar essa API.",
    );
  });

  it("rejects invalid coordinates from Google", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ latitude: 100, longitude: -53.8 }),
    });

    await expect(searchPostalCode("97060500")).rejects.toThrow(
      "O Google Maps retornou coordenadas inválidas.",
    );
  });
});
