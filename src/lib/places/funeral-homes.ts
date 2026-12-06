// Real funeral-home listings from the Google Places API (New), Text Search.
// Docs: https://developers.google.com/maps/documentation/places/web-service/text-search

export interface FuneralHome {
  name: string;
  address: string;
  phone: string | null;
  mapsUrl: string | null;
}

const PLACES_TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";

// No spaces allowed in a field mask.
const FIELD_MASK = [
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.googleMapsUri",
  "places.businessStatus",
].join(",");

const MAX_RESULTS = 5;
const TIMEOUT_MS = 8000;

interface PlacesResult {
  displayName?: { text?: unknown };
  formattedAddress?: unknown;
  nationalPhoneNumber?: unknown;
  googleMapsUri?: unknown;
  businessStatus?: unknown;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

// Turns a Places response into listings, dropping anything without a name
// and address and anything Google marks as permanently closed.
export function mapPlacesResponse(data: unknown): FuneralHome[] {
  const places = (data as { places?: unknown } | null)?.places;
  if (!Array.isArray(places)) return [];

  const homes: FuneralHome[] = [];
  for (const place of places as PlacesResult[]) {
    const name = nonEmptyString(place?.displayName?.text);
    const address = nonEmptyString(place?.formattedAddress);
    if (!name || !address) continue;
    if (place.businessStatus === "CLOSED_PERMANENTLY") continue;
    homes.push({
      name,
      address,
      phone: nonEmptyString(place.nationalPhoneNumber),
      mapsUrl: nonEmptyString(place.googleMapsUri),
    });
  }
  return homes;
}

// Throws if Google cannot be reached or answers with an error status.
export async function searchFuneralHomes(zipCode: string, apiKey: string): Promise<FuneralHome[]> {
  const response = await fetch(PLACES_TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: `funeral homes near ${zipCode}`,
      includedType: "funeral_home",
      strictTypeFiltering: true,
      regionCode: "US",
      pageSize: MAX_RESULTS,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Places search failed with status ${response.status}`);
  }

  return mapPlacesResponse(await response.json());
}
