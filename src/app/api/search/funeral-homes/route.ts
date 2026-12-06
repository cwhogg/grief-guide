import { NextResponse } from "next/server";
import { searchFuneralHomes, type FuneralHome } from "@/lib/places/funeral-homes";

export const runtime = "nodejs";

// Things to say on the phone. Fixed text: nothing here is generated.
const CALL_PROMPTS = [
  "Someone in my family has just died, and I need help with arrangements.",
  "Can you tell me what a basic cremation or burial costs?",
  "What happens next, and what do you need from me?",
];

type ListingSource = "google_places" | "unavailable";

function searchResponse(zipCode: string, funeralHomes: FuneralHome[], source: ListingSource) {
  return NextResponse.json({ zipCode, funeralHomes, callPrompts: CALL_PROMPTS, source });
}

// POST - Funeral homes near a zip code.
//
// Listings come only from Google Places. If the lookup is not configured or
// fails, the list is empty and the UI sends the user to Google Maps instead.
// This route must never invent a business, address or phone number.
export async function POST(request: Request) {
  let zipCode: unknown;
  try {
    const body = await request.json();
    zipCode = body?.zipCode;
  } catch {
    zipCode = undefined;
  }

  if (typeof zipCode !== "string" || !/^\d{5}$/.test(zipCode)) {
    return NextResponse.json({ error: "Valid 5-digit zip code required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    console.warn("GOOGLE_PLACES_API_KEY is not set; funeral home search is unavailable");
    return searchResponse(zipCode, [], "unavailable");
  }

  try {
    const funeralHomes = await searchFuneralHomes(zipCode, apiKey);
    return searchResponse(zipCode, funeralHomes, "google_places");
  } catch (error) {
    console.error("Funeral home search error:", error);
    return searchResponse(zipCode, [], "unavailable");
  }
}
