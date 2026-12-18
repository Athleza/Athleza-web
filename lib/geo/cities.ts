export type GeoPoint = {
  lat: number;
  lng: number;
  isApproximate: boolean;
};

type CityEntry = {
  names: string[];
  country?: string;
  lat: number;
  lng: number;
};

const CITY_COORDINATES: CityEntry[] = [
  // France & Western Europe
  { names: ["paris", "پاریس"], country: "france", lat: 48.86, lng: 2.35 },
  { names: ["lyon", "لیون"], country: "france", lat: 45.76, lng: 4.84 },
  { names: ["marseille", "مارسی"], country: "france", lat: 43.3, lng: 5.37 },
  { names: ["toulouse", "تولوز"], country: "france", lat: 43.6, lng: 1.44 },
  { names: ["nice", "نیس"], country: "france", lat: 43.71, lng: 7.26 },
  { names: ["nantes", "نانت"], country: "france", lat: 47.22, lng: -1.55 },
  { names: ["strasbourg", "استراسبورگ"], country: "france", lat: 48.57, lng: 7.75 },
  { names: ["montpellier"], country: "france", lat: 43.61, lng: 3.88 },
  { names: ["bordeaux", "بوردو"], country: "france", lat: 44.84, lng: -0.58 },
  { names: ["lille", "لیل"], country: "france", lat: 50.63, lng: 3.06 },
  { names: ["rennes"], country: "france", lat: 48.11, lng: -1.68 },
  { names: ["grenoble"], country: "france", lat: 45.19, lng: 5.72 },
  { names: ["annecy"], country: "france", lat: 45.9, lng: 6.13 },
  { names: ["creteil", "créteil"], country: "france", lat: 48.79, lng: 2.46 },
  { names: ["nanterre"], country: "france", lat: 48.89, lng: 2.21 },
  { names: ["boulogne-billancourt", "boulogne"], country: "france", lat: 48.84, lng: 2.24 },
  { names: ["saint-denis"], country: "france", lat: 48.94, lng: 2.36 },
  { names: ["versailles"], country: "france", lat: 48.8, lng: 2.13 },
  { names: ["montreuil"], country: "france", lat: 48.86, lng: 2.44 },
  { names: ["argenteuil"], country: "france", lat: 48.95, lng: 2.25 },
  { names: ["villeurbanne"], country: "france", lat: 45.77, lng: 4.88 },
  { names: ["aix-en-provence"], country: "france", lat: 43.53, lng: 5.45 },
  { names: ["clermont-ferrand"], country: "france", lat: 45.78, lng: 3.08 },
  { names: ["tours"], country: "france", lat: 47.39, lng: 0.69 },
  { names: ["orleans", "orléans"], country: "france", lat: 47.9, lng: 1.9 },
  { names: ["dijon"], country: "france", lat: 47.32, lng: 5.04 },
  { names: ["reims"], country: "france", lat: 49.26, lng: 4.03 },
  { names: ["angers"], country: "france", lat: 47.47, lng: -0.56 },
  { names: ["metz"], country: "france", lat: 49.12, lng: 6.18 },
  { names: ["nancy"], country: "france", lat: 48.69, lng: 6.18 },
  { names: ["rouen"], country: "france", lat: 49.44, lng: 1.1 },
  { names: ["caen"], country: "france", lat: 49.18, lng: -0.37 },
  { names: ["avignon"], country: "france", lat: 43.95, lng: 4.81 },
  { names: ["cannes"], country: "france", lat: 43.55, lng: 7.02 },
  { names: ["antibes"], country: "france", lat: 43.58, lng: 7.12 },
  { names: ["la rochelle"], country: "france", lat: 46.16, lng: -1.15 },
  { names: ["pau"], country: "france", lat: 43.3, lng: -0.37 },
  { names: ["perpignan"], country: "france", lat: 42.7, lng: 2.9 },
  { names: ["besancon", "besançon"], country: "france", lat: 47.24, lng: 6.02 },
  { names: ["brest"], country: "france", lat: 48.39, lng: -4.49 },
  { names: ["poitiers"], country: "france", lat: 46.58, lng: 0.34 },
  { names: ["limoges"], country: "france", lat: 45.83, lng: 1.26 },
  { names: ["amiens"], country: "france", lat: 49.89, lng: 2.3 },
  { names: ["mulhouse"], country: "france", lat: 47.75, lng: 7.34 },
  { names: ["saint-etienne", "saint-étienne"], country: "france", lat: 45.44, lng: 4.39 },
  { names: ["toulon"], country: "france", lat: 43.12, lng: 5.93 },
  { names: ["nimes", "nîmes"], country: "france", lat: 43.84, lng: 4.36 },
  { names: ["le havre"], country: "france", lat: 49.49, lng: 0.11 },
  { names: ["vincennes"], country: "france", lat: 48.85, lng: 2.44 },
  { names: ["neuilly-sur-seine", "neuilly"], country: "france", lat: 48.88, lng: 2.27 },
  { names: ["levallois-perret", "levallois"], country: "france", lat: 48.89, lng: 2.29 },
  { names: ["issy-les-moulineaux", "issy"], country: "france", lat: 48.82, lng: 2.27 },
  { names: ["cergy"], country: "france", lat: 49.04, lng: 2.06 },
  { names: ["london", "لندن"], country: "united kingdom", lat: 51.51, lng: -0.13 },
  { names: ["manchester"], lat: 53.48, lng: -2.24 },
  { names: ["edinburgh"], lat: 55.95, lng: -3.19 },
  { names: ["dublin"], lat: 53.35, lng: -6.26 },
  { names: ["madrid"], lat: 40.42, lng: -3.7 },
  { names: ["barcelona"], lat: 41.39, lng: 2.17 },
  { names: ["valencia"], lat: 39.47, lng: -0.38 },
  { names: ["seville", "sevilla"], lat: 37.39, lng: -5.98 },
  { names: ["lisbon", "lisboa"], lat: 38.72, lng: -9.14 },
  { names: ["porto"], lat: 41.16, lng: -8.63 },
  { names: ["rome", "roma"], lat: 41.9, lng: 12.5 },
  { names: ["milan", "milano"], lat: 45.46, lng: 9.19 },
  { names: ["turin", "torino"], lat: 45.07, lng: 7.69 },
  { names: ["berlin"], lat: 52.52, lng: 13.4 },
  { names: ["munich", "munchen", "münchen"], lat: 48.14, lng: 11.58 },
  { names: ["hamburg"], lat: 53.55, lng: 9.99 },
  { names: ["frankfurt"], lat: 50.11, lng: 8.68 },
  { names: ["amsterdam"], lat: 52.37, lng: 4.9 },
  { names: ["rotterdam"], lat: 51.92, lng: 4.48 },
  { names: ["brussels", "bruxelles"], lat: 50.85, lng: 4.35 },
  { names: ["antwerp"], lat: 51.22, lng: 4.4 },
  { names: ["zurich", "zürich"], lat: 47.37, lng: 8.54 },
  { names: ["geneva", "geneve", "genève"], lat: 46.2, lng: 6.14 },
  { names: ["vienna", "wien"], lat: 48.21, lng: 16.37 },
  { names: ["prague"], lat: 50.08, lng: 14.44 },
  { names: ["warsaw"], lat: 52.23, lng: 21.01 },
  { names: ["stockholm"], lat: 59.33, lng: 18.07 },
  { names: ["copenhagen"], lat: 55.68, lng: 12.57 },
  { names: ["oslo"], lat: 59.91, lng: 10.75 },
  { names: ["athens"], lat: 37.98, lng: 23.73 },
  // Middle East & North Africa
  { names: ["tehran", "تهران"], lat: 35.69, lng: 51.39 },
  { names: ["isfahan", "esfahan", "اصفهان"], lat: 32.65, lng: 51.67 },
  { names: ["shiraz", "شیراز"], lat: 29.59, lng: 52.58 },
  { names: ["mashhad", "مشهد"], lat: 36.26, lng: 59.62 },
  { names: ["tabriz", "تبریز"], lat: 38.08, lng: 46.29 },
  { names: ["karaj", "کرج"], lat: 35.84, lng: 50.94 },
  { names: ["istanbul"], lat: 41.01, lng: 28.98 },
  { names: ["ankara"], lat: 39.93, lng: 32.86 },
  { names: ["dubai"], lat: 25.2, lng: 55.27 },
  { names: ["abu dhabi"], lat: 24.45, lng: 54.38 },
  { names: ["doha"], lat: 25.29, lng: 51.53 },
  { names: ["riyadh"], lat: 24.71, lng: 46.68 },
  { names: ["jeddah"], lat: 21.49, lng: 39.19 },
  { names: ["cairo"], lat: 30.04, lng: 31.24 },
  { names: ["casablanca"], lat: 33.57, lng: -7.59 },
  { names: ["rabat"], lat: 34.02, lng: -6.84 },
  { names: ["tunis"], lat: 36.81, lng: 10.18 },
  // Americas
  { names: ["new york", "nyc"], lat: 40.71, lng: -74.01 },
  { names: ["los angeles"], lat: 34.05, lng: -118.24 },
  { names: ["chicago"], lat: 41.88, lng: -87.63 },
  { names: ["miami"], lat: 25.76, lng: -80.19 },
  { names: ["san francisco"], lat: 37.77, lng: -122.42 },
  { names: ["austin"], lat: 30.27, lng: -97.74 },
  { names: ["toronto"], lat: 43.65, lng: -79.38 },
  { names: ["montreal", "montréal"], lat: 45.5, lng: -73.57 },
  { names: ["vancouver"], lat: 49.28, lng: -123.12 },
  { names: ["mexico city", "ciudad de mexico"], lat: 19.43, lng: -99.13 },
  { names: ["sao paulo", "são paulo"], lat: -23.55, lng: -46.63 },
  { names: ["rio de janeiro"], lat: -22.91, lng: -43.17 },
  { names: ["buenos aires"], lat: -34.6, lng: -58.38 },
  { names: ["bogota", "bogotá"], lat: 4.71, lng: -74.07 },
  { names: ["santiago"], lat: -33.45, lng: -70.67 },
  // Asia & Oceania
  { names: ["mumbai"], lat: 19.08, lng: 72.88 },
  { names: ["delhi", "new delhi"], lat: 28.61, lng: 77.21 },
  { names: ["bengaluru", "bangalore"], lat: 12.97, lng: 77.59 },
  { names: ["beijing"], lat: 39.9, lng: 116.41 },
  { names: ["shanghai"], lat: 31.23, lng: 121.47 },
  { names: ["shenzhen"], lat: 22.54, lng: 114.06 },
  { names: ["hong kong"], lat: 22.32, lng: 114.17 },
  { names: ["singapore"], lat: 1.35, lng: 103.82 },
  { names: ["tokyo"], lat: 35.68, lng: 139.65 },
  { names: ["osaka"], lat: 34.69, lng: 135.5 },
  { names: ["seoul"], lat: 37.57, lng: 126.98 },
  { names: ["sydney"], lat: -33.87, lng: 151.21 },
  { names: ["melbourne"], lat: -37.81, lng: 144.96 },
];

const COUNTRY_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  france: { lat: 46.6, lng: 2.2 },
  "united kingdom": { lat: 54.0, lng: -2.0 },
  uk: { lat: 54.0, lng: -2.0 },
  spain: { lat: 40.4, lng: -3.7 },
  portugal: { lat: 39.6, lng: -8.0 },
  italy: { lat: 42.8, lng: 12.6 },
  germany: { lat: 51.2, lng: 10.4 },
  netherlands: { lat: 52.1, lng: 5.3 },
  belgium: { lat: 50.8, lng: 4.5 },
  switzerland: { lat: 46.8, lng: 8.2 },
  austria: { lat: 47.5, lng: 14.5 },
  iran: { lat: 32.4, lng: 53.7 },
  "ایران": { lat: 32.4, lng: 53.7 },
  turkey: { lat: 39.0, lng: 35.2 },
  uae: { lat: 24.3, lng: 54.4 },
  "united arab emirates": { lat: 24.3, lng: 54.4 },
  "saudi arabia": { lat: 24.0, lng: 45.0 },
  egypt: { lat: 26.8, lng: 30.8 },
  morocco: { lat: 31.8, lng: -7.1 },
  "united states": { lat: 39.8, lng: -98.6 },
  usa: { lat: 39.8, lng: -98.6 },
  canada: { lat: 56.1, lng: -106.3 },
  brazil: { lat: -14.2, lng: -51.9 },
  argentina: { lat: -38.4, lng: -63.6 },
  mexico: { lat: 23.6, lng: -102.5 },
  india: { lat: 20.6, lng: 79.0 },
  china: { lat: 35.9, lng: 104.2 },
  japan: { lat: 36.2, lng: 138.3 },
  "south korea": { lat: 35.9, lng: 127.8 },
  australia: { lat: -25.3, lng: 133.8 },
};

function normalizeGeoText(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function hashGeoOffset(seed: string, amplitude = 0.04) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const latNorm = ((hash & 0xffff) / 0xffff) * 2 - 1;
  const lngNorm = (((hash >>> 16) & 0xffff) / 0xffff) * 2 - 1;
  return {
    dLat: latNorm * amplitude,
    dLng: lngNorm * amplitude,
  };
}

export function resolveApproximateGeoPoint({
  city,
  country,
  approxLatitude,
  approxLongitude,
  seed,
}: {
  city?: string | null;
  country?: string | null;
  approxLatitude?: number | null;
  approxLongitude?: number | null;
  seed: string;
}): GeoPoint | null {
  if (
    typeof approxLatitude === "number" &&
    typeof approxLongitude === "number" &&
    Number.isFinite(approxLatitude) &&
    Number.isFinite(approxLongitude)
  ) {
    return {
      lat: Number(approxLatitude.toFixed(2)),
      lng: Number(approxLongitude.toFixed(2)),
      isApproximate: true,
    };
  }

  const normalizedCity = normalizeGeoText(city);
  const normalizedCountry = normalizeGeoText(country);

  if (normalizedCity) {
    const cityMatch = CITY_COORDINATES.find(
      (entry) =>
        entry.names.some((alias) => normalizedCity.includes(normalizeGeoText(alias))) &&
        (!entry.country || !normalizedCountry || normalizedCountry.includes(entry.country)),
    );
    if (cityMatch) {
      const offset = hashGeoOffset(seed, 0.025);
      return {
        lat: Number((cityMatch.lat + offset.dLat).toFixed(2)),
        lng: Number((cityMatch.lng + offset.dLng).toFixed(2)),
        isApproximate: true,
      };
    }
  }

  if (normalizedCountry) {
    const countryMatch = Object.entries(COUNTRY_CENTROIDS).find(([key]) =>
      normalizedCountry.includes(normalizeGeoText(key)),
    );
    if (countryMatch) {
      const offset = hashGeoOffset(seed || normalizedCity || normalizedCountry, 0.45);
      return {
        lat: Number((countryMatch[1].lat + offset.dLat).toFixed(2)),
        lng: Number((countryMatch[1].lng + offset.dLng).toFixed(2)),
        isApproximate: true,
      };
    }
  }

  return null;
}

export function resolveCityCoordinates(city: string, country: string): GeoPoint | null {
  const normalizedCity = normalizeGeoText(city);
  const normalizedCountry = normalizeGeoText(country);
  if (!normalizedCity) return null;

  const cityMatch = CITY_COORDINATES.find(
    (entry) =>
      entry.names.some((alias) => normalizedCity.includes(normalizeGeoText(alias))) &&
      (!entry.country || !normalizedCountry || normalizedCountry.includes(entry.country)),
  );
  if (cityMatch) {
    return { lat: cityMatch.lat, lng: cityMatch.lng, isApproximate: true };
  }

  const countryMatch = Object.entries(COUNTRY_CENTROIDS).find(([key]) =>
    normalizedCountry.includes(normalizeGeoText(key)),
  );
  if (countryMatch) {
    return {
      lat: countryMatch[1].lat,
      lng: countryMatch[1].lng,
      isApproximate: true,
    };
  }

  return null;
}

export function approximateDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const chord =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const km = 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(chord)));
  return Math.max(1, Math.round(km));
}
