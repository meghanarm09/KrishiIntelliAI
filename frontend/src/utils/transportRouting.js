const routingBaseUrl = 'https://router.project-osrm.org/route/v1/driving';
const geocodingBaseUrl = 'https://nominatim.openstreetmap.org/search';

export const isValidCoordinates = (point) => (
  point !== null &&
  typeof point === 'object' &&
  point.latitude !== null &&
  point.latitude !== undefined &&
  point.longitude !== null &&
  point.longitude !== undefined &&
  String(point.latitude).trim() !== '' &&
  String(point.longitude).trim() !== '' &&
  Number.isFinite(Number(point.latitude)) &&
  Number.isFinite(Number(point.longitude)) &&
  Number(point.latitude) >= -90 &&
  Number(point.latitude) <= 90 &&
  Number(point.longitude) >= -180 &&
  Number(point.longitude) <= 180
);

export const getCurrentCoordinates = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Location services are not available in this browser.'));
    return;
  }

  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({
      latitude: coords.latitude,
      longitude: coords.longitude,
    }),
    (error) => reject(new Error(error.message || 'Could not detect your location.')),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  );
});

export const geocodeAddress = async (address) => {
  const query = String(address || '').trim();
  if (!query) throw new Error('Enter a delivery address to find its location.');

  const search = async (searchQuery) => {
    const params = new URLSearchParams({ q: searchQuery, format: 'jsonv2', limit: '1' });
    const response = await fetch(`${geocodingBaseUrl}?${params}`);
    if (!response.ok) throw new Error('Could not search for that delivery address. Please try again.');
    const [result] = await response.json();
    return result;
  };
  const queries = [...new Set([query, query.split(',').filter(Boolean).filter((_, index) => index !== 1).join(',')])];
  let result;
  for (const [index, searchQuery] of queries.entries()) {
    if (index > 0) await new Promise((resolve) => setTimeout(resolve, 1100));
    result = await search(searchQuery);
    if (result) break;
  }
  if (!result) throw new Error('We could not find that delivery address. Add a nearby town or landmark and try again.');

  const point = { latitude: Number(result.lat), longitude: Number(result.lon) };
  if (!isValidCoordinates(point)) throw new Error('The map returned an invalid location. Please check the address and try again.');
  return point;
};

export const getDrivingRoute = async (origin, destination) => {
  if (!isValidCoordinates(origin) || !isValidCoordinates(destination)) {
    throw new Error('A valid pickup and delivery location are needed to calculate the route.');
  }

  const coordinates = [origin, destination].map((point) => ({
    latitude: Number(point?.latitude),
    longitude: Number(point?.longitude),
  }));

  const [start, end] = coordinates;
  const url = `${routingBaseUrl}/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?overview=false`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Route estimates are temporarily unavailable. Please try again.');

  const data = await response.json();
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
    throw new Error('No drivable route was found between these locations.');
  }

  return {
    distanceKm: Math.max(1, Math.round(route.distance / 100) / 10),
    durationMinutes: Math.max(1, Math.round(route.duration / 60)),
  };
};

export const distanceBetweenCoordinatesKm = (first, second) => {
  if (!isValidCoordinates(first) || !isValidCoordinates(second)) return Infinity;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitude1 = Number(first?.latitude);
  const latitude2 = Number(second?.latitude);
  const longitudeDifference = toRadians(Number(second?.longitude) - Number(first?.longitude));
  const latitudeDifference = toRadians(latitude2 - latitude1);
  const haversine = Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(latitude1)) * Math.cos(toRadians(latitude2)) *
    Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
};

export const formatEta = (durationMinutes) => {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return 'ETA unavailable';
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  if (!hours) return `About ${minutes} min`;
  return minutes ? `About ${hours} hr ${minutes} min` : `About ${hours} hr`;
};
