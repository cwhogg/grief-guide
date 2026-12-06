import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const placesResponse = {
  places: [
    {
      displayName: { text: "Riverbend Funeral Home", languageCode: "en" },
      formattedAddress: "410 Riverbend Rd, Austin, TX 78701, USA",
      nationalPhoneNumber: "(512) 555-0142",
      googleMapsUri: "https://maps.google.com/?cid=1111",
      businessStatus: "OPERATIONAL",
    },
    {
      displayName: { text: "Cedar Hollow Funeral Chapel", languageCode: "en" },
      formattedAddress: "88 Cedar Hollow Ln, Austin, TX 78702, USA",
      googleMapsUri: "https://maps.google.com/?cid=2222",
      businessStatus: "OPERATIONAL",
    },
    {
      displayName: { text: "Old Town Mortuary", languageCode: "en" },
      formattedAddress: "12 Congress Ave, Austin, TX 78701, USA",
      nationalPhoneNumber: "(512) 555-0100",
      businessStatus: "CLOSED_PERMANENTLY",
    },
    {
      formattedAddress: "500 W 2nd St, Austin, TX 78701, USA",
      nationalPhoneNumber: "(512) 555-0199",
    },
  ],
};

function searchRequest(body: unknown): Request {
  return new Request("http://localhost/api/search/funeral-homes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/search/funeral-homes", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-places-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns the businesses Google lists, with their real phone numbers", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(placesResponse), { status: 200 }));

    const response = await POST(searchRequest({ zipCode: "78701" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.source).toBe("google_places");
    expect(body.zipCode).toBe("78701");
    expect(body.funeralHomes).toEqual([
      {
        name: "Riverbend Funeral Home",
        address: "410 Riverbend Rd, Austin, TX 78701, USA",
        phone: "(512) 555-0142",
        mapsUrl: "https://maps.google.com/?cid=1111",
      },
      {
        name: "Cedar Hollow Funeral Chapel",
        address: "88 Cedar Hollow Ln, Austin, TX 78702, USA",
        phone: null,
        mapsUrl: "https://maps.google.com/?cid=2222",
      },
    ]);
    expect(body.callPrompts).toHaveLength(3);
  });

  it("asks Google Places for funeral homes near the zip code using the configured key", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ places: [] }), { status: 200 }));

    await POST(searchRequest({ zipCode: "78701" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://places.googleapis.com/v1/places:searchText");
    const headers = init.headers as Record<string, string>;
    expect(headers["X-Goog-Api-Key"]).toBe("test-places-key");
    expect(headers["X-Goog-FieldMask"]).toContain("places.nationalPhoneNumber");
    expect(headers["X-Goog-FieldMask"]).not.toContain(" ");
    expect(JSON.parse(init.body as string)).toMatchObject({
      textQuery: "funeral homes near 78701",
      includedType: "funeral_home",
      regionCode: "US",
    });
  });

  it("returns no listings, and never calls Google, when the API key is not configured", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "");

    const response = await POST(searchRequest({ zipCode: "78701" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.source).toBe("unavailable");
    expect(body.funeralHomes).toEqual([]);
    expect(body.callPrompts).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns no listings when the request to Google fails", async () => {
    fetchMock.mockRejectedValue(new Error("Network error"));

    const response = await POST(searchRequest({ zipCode: "78701" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.source).toBe("unavailable");
    expect(body.funeralHomes).toEqual([]);
  });

  it("returns no listings when Google rejects the request", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { status: "PERMISSION_DENIED" } }), { status: 403 })
    );

    const response = await POST(searchRequest({ zipCode: "78701" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.source).toBe("unavailable");
    expect(body.funeralHomes).toEqual([]);
  });

  it("returns no listings when Google answers with something that is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 200 }));

    const response = await POST(searchRequest({ zipCode: "78701" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.source).toBe("unavailable");
    expect(body.funeralHomes).toEqual([]);
  });

  it.each([{ zipCode: "7870" }, { zipCode: "Austin" }, { zipCode: 78701 }, {}])(
    "rejects %j with a 400",
    async (payload) => {
      const response = await POST(searchRequest(payload));

      expect(response.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it("rejects a body that is not JSON with a 400", async () => {
    const response = await POST(searchRequest("zip=78701"));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
