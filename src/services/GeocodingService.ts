export interface PlaceResult {
    id: string;
    /** Short name, e.g. "Innsbruck" */
    name: string;
    /** Rest of the hierarchy, e.g. "Tyrol, Austria" (empty if none) */
    subtitle: string;
    lng: number;
    lat: number;
    /** [west, south, east, north] */
    bbox?: [number, number, number, number];
}

interface RawFeature {
    id?: string;
    text?: string;
    place_name?: string;
    center?: number[];
    bbox?: number[];
}

type ForwardFn = (
    query: string,
    options: { proximity?: [number, number]; language?: string; limit?: number; autocomplete?: boolean; signal?: AbortSignal }
) => Promise<{ features?: RawFeature[] }>;

export const MIN_QUERY_LENGTH = 2;
export const MAX_RESULTS = 8;

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export function toPlaceResult(f: RawFeature, index: number): PlaceResult | null {
    const [lng, lat] = f.center ?? [];
    if (!isNum(lng) || !isNum(lat)) return null;
    const full = f.place_name ?? f.text ?? '';
    const name = f.text ?? full.split(',')[0]?.trim() ?? '';
    if (!name) return null;
    // place_name is "Name, Region, Country": drop the leading name for the subtitle
    const subtitle = full.startsWith(name) ? full.slice(name.length).replace(/^[\s,]+/, '') : full;
    const bbox = f.bbox && f.bbox.length === 4 && f.bbox.every(isNum)
        ? (f.bbox as [number, number, number, number])
        : undefined;
    return { id: f.id ?? `${lng},${lat},${index}`, name, subtitle, lng, lat, bbox };
}

async function defaultForward(): Promise<ForwardFn> {
    // Lazy import: the SDK needs a browser environment, so keep it out of unit tests
    const { geocoding } = await import('@maptiler/sdk');
    return geocoding.forward as unknown as ForwardFn;
}

/**
 * Looks up places by (partial) name using MapTiler Geocoding with autocomplete.
 * Queries shorter than MIN_QUERY_LENGTH return no results without a network call.
 */
export async function searchPlaces(
    query: string,
    opts: { proximity?: [number, number]; language?: string; signal?: AbortSignal } = {},
    forward?: ForwardFn
): Promise<PlaceResult[]> {
    const q = query.trim();
    if (q.length < MIN_QUERY_LENGTH) return [];
    const fn = forward ?? await defaultForward();
    const res = await fn(q, {
        autocomplete: true,
        limit: MAX_RESULTS,
        proximity: opts.proximity,
        language: opts.language,
        signal: opts.signal,
    });
    return (res.features ?? [])
        .map(toPlaceResult)
        .filter((p): p is PlaceResult => p !== null);
}
