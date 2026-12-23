const STORAGE_KEY = "shopBookingLocationCheck";
const CHECK_TTL_MS = 30 * 60 * 1000;

export function calculateDistanceKm(from, to) {
  const fromLatitude = Number(from?.latitude);
  const fromLongitude = Number(from?.longitude);
  const toLatitude = Number(to?.latitude);
  const toLongitude = Number(to?.longitude);
  if (![fromLatitude, fromLongitude, toLatitude, toLongitude].every(Number.isFinite)) return null;
  if (Math.abs(fromLatitude) > 90 || Math.abs(toLatitude) > 90
    || Math.abs(fromLongitude) > 180 || Math.abs(toLongitude) > 180) return null;

  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(toLatitude - fromLatitude);
  const longitudeDelta = radians(toLongitude - fromLongitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(fromLatitude))
    * Math.cos(radians(toLatitude))
    * Math.sin(longitudeDelta / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function getBookingLocationCheck() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const check = JSON.parse(raw);
    const age = Date.now() - Number(check?.checkedAt);

    if (
      typeof check?.eligible !== "boolean"
      || !Number.isFinite(Number(check?.distanceKm))
      || !Number.isFinite(Number(check?.latitude))
      || !Number.isFinite(Number(check?.longitude))
      || !Number.isFinite(age)
      || age < 0
      || age > CHECK_TTL_MS
    ) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return check;
  } catch (error) {
    console.warn("Could not read the current session's booking location check:", error);
    return null;
  }
}

export function saveBookingLocationCheck(check) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(check));
}

export function clearBookingLocationCheck() {
  sessionStorage.removeItem(STORAGE_KEY);
}
