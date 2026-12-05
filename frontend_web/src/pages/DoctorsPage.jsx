import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDoctors } from "../api.js";

const SPECIALTIES = [
  "general_practitioner",
  "cardiologist",
  "dermatologist",
  "gastroenterologist",
];

const DEFAULTS = {
  lat: 51.5048,
  lng: 0.0583,
  radiusKm: 100,
  speciality: "",
};

function formatDistance(meters) {
  if (meters == null) return "Distance unknown";
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

export default function DoctorsPage() {
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], totalPages: 1, currentPage: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function update(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFilters((current) => ({
          ...current,
          lat: Number(position.coords.latitude.toFixed(4)),
          lng: Number(position.coords.longitude.toFixed(4)),
        }));
      },
      () => setError("Could not read your location. Using UEL London defaults.")
    );
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getDoctors({
      lat: filters.lat,
      lng: filters.lng,
      radius: Number(filters.radiusKm) * 1000,
      speciality: filters.speciality,
      page,
      limit: 9,
    })
      .then((payload) => {
        if (!cancelled) {
          setResult({
            data: payload.data || [],
            totalPages: payload.totalPages || 1,
            currentPage: payload.currentPage || page,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filters, page]);

  return (
    <>
      <section className="hero">
        <div>
          <p className="badge">Nearby care</p>
          <h1>Find a doctor close to you</h1>
          <p className="meta">
            Search uses the hospital location API. Defaults to UEL London if you
            do not share a location.
          </p>
        </div>
        <div className="filters">
          <label>
            Latitude
            <input
              type="number"
              step="0.0001"
              value={filters.lat}
              onChange={(event) => update("lat", event.target.value)}
            />
          </label>
          <label>
            Longitude
            <input
              type="number"
              step="0.0001"
              value={filters.lng}
              onChange={(event) => update("lng", event.target.value)}
            />
          </label>
          <label>
            Radius (km)
            <input
              type="number"
              min="1"
              max="100"
              value={filters.radiusKm}
              onChange={(event) => {
                setPage(1);
                update("radiusKm", event.target.value);
              }}
            />
          </label>
          <label>
            Speciality
            <select
              value={filters.speciality}
              onChange={(event) => {
                setPage(1);
                update("speciality", event.target.value);
              }}
            >
              <option value="">Any speciality</option>
              {SPECIALTIES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button className="btn secondary" type="button" onClick={useMyLocation}>
            Use my location
          </button>
        </div>
      </section>

      {error && <div className="alert">{error}</div>}
      {loading && <p className="muted">Loading nearby doctors…</p>}
      {!loading && result.data.length === 0 && (
        <p className="muted">No doctors found in this radius.</p>
      )}

      <div className="grid">
        {result.data.map((doctor) => (
          <article className="card" key={doctor.id}>
            <span className="badge">{doctor.specialization?.replaceAll("_", " ")}</span>
            <h2>
              Dr. {doctor.first_name} {doctor.last_name}
            </h2>
            <p className="meta">{doctor.hospital_name}</p>
            <p className="meta">{formatDistance(doctor.distance_meters)}</p>
            <p>{doctor.about}</p>
            <div className="actions">
              <Link className="btn" to={`/doctors/${doctor.id}`}>
                View and book
              </Link>
            </div>
          </article>
        ))}
      </div>

      {result.totalPages > 1 && (
        <div className="actions" style={{ marginTop: "1.25rem" }}>
          <button
            className="btn secondary"
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {result.currentPage} of {result.totalPages}
          </span>
          <button
            className="btn secondary"
            type="button"
            disabled={page >= result.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
