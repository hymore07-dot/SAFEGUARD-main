export type ServiceType = "police" | "hospital" | "fire_station";

export interface EmergencyService {
  id: number;
  type: ServiceType;
  name: string;
  latitude: number;
  longitude: number;
  phone?: string;
  distance: number;
}

const SERVICE_COLORS: Record<ServiceType, string> = {
  police: "#3D7EFF",
  hospital: "#FF6B8A",
  fire_station: "#FF8C42",
};

const SERVICE_ICONS: Record<ServiceType, string> = {
  police: "shield",
  hospital: "medkit",
  fire_station: "flame",
};

const SERVICE_LABELS: Record<ServiceType, string> = {
  police: "Police",
  hospital: "Hospital",
  fire_station: "Fire Station",
};

export function getServiceColor(type: ServiceType): string {
  return SERVICE_COLORS[type];
}

export function getServiceIcon(type: ServiceType): string {
  return SERVICE_ICONS[type];
}

export function getServiceLabel(type: ServiceType): string {
  return SERVICE_LABELS[type];
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function resolveType(amenity: string): ServiceType {
  if (amenity === "police") return "police";
  if (amenity === "fire_station") return "fire_station";
  return "hospital";
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export async function fetchNearbyServices(
  latitude: number,
  longitude: number,
  radiusMeters: number = 5000
): Promise<EmergencyService[]> {
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="police"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="hospital"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="fire_station"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="ambulance_station"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="clinic"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"="police"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"="hospital"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"="fire_station"](around:${radiusMeters},${latitude},${longitude});
    );
    out center;
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) throw new Error(`Overpass API error: ${response.status}`);

  const data = await response.json();

  const seen = new Set<string>();
  const services: EmergencyService[] = [];

  for (const el of data.elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!lat || !lon) continue;

    const amenity: string = el.tags?.amenity ?? "";
    if (!amenity) continue;

    const type = resolveType(amenity);
    const name: string = el.tags?.name ?? getDefaultName(type);

    const key = `${type}:${name}:${Math.round(lat * 1000)}:${Math.round(lon * 1000)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    services.push({
      id: el.id,
      type,
      name,
      latitude: lat,
      longitude: lon,
      phone: el.tags?.phone ?? el.tags?.["contact:phone"],
      distance: getDistance(latitude, longitude, lat, lon),
    });
  }

  return services.sort((a, b) => a.distance - b.distance);
}

function getDefaultName(type: ServiceType): string {
  switch (type) {
    case "police": return "Police Station";
    case "hospital": return "Hospital / Clinic";
    case "fire_station": return "Fire Station";
  }
}
