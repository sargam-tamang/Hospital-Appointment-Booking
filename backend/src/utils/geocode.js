import NodeGeocoder from "node-geocoder";

const geocoder = NodeGeocoder({
  provider: "openstreetmap",
  formatter: null,
  fetch: (url, options = {}) =>
    fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        "User-Agent": "hospital-appointment-booking/1.0",
      },
    }),
});

export const getLatLngFromAddress = async (address) => {
  if (!address || typeof address !== "string" || !address.trim()) {
    throw new Error("Address is required");
  }

  const results = await geocoder.geocode(address.trim());
  const match = results[0];

  if (!match || match.latitude == null || match.longitude == null) {
    throw new Error("Could not find coordinates for the given address");
  }

  return {
    lat: match.latitude,
    lng: match.longitude,
    city: match.city || match.town || match.county || "Unknown",
  };
};
