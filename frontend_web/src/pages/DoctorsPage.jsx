import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { doctorNumericId, getAppointmentDoctors, getDoctors } from "../api.js";
import Icon from "../Icons.jsx";

const SPECIALTIES = [
  "general_practitioner",
  "cardiologist",
  "dermatologist",
  "gastroenterologist",
];

const DEFAULTS = {
  address: "University of east london",
  radiusKm: 20,
  speciality: "general_practitioner",
};

function DoctorCard({ doctor }) {
  const id = doctorNumericId(doctor.doctorID);

  return (
    <article className="card">
      {doctor.doctorImageUrl ? (
        <img
          className="avatar"
          src={doctor.doctorImageUrl}
          alt=""
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : null}
      {doctor.specialtyName ? <span className="badge">{doctor.specialtyName}</span> : null}
      <h2>{doctor.doctorName}</h2>
      {(doctor.doctorType || doctor.doctorExperience) && (
        <p className="meta">
          {[doctor.doctorType, doctor.doctorExperience].filter(Boolean).join(" · ")}
        </p>
      )}
      {doctor.aboutDoctor ? <p>{doctor.aboutDoctor}</p> : null}
      <div className="actions">
        {id ? (
          <Link className="btn" to={`/doctors/${id}`}>
            View and book
          </Link>
        ) : (
          <span className="muted">Doctor id unavailable</span>
        )}
      </div>
    </article>
  );
}

export default function DoctorsPage() {
  const [filters, setFilters] = useState(DEFAULTS);
  const [knownDoctors, setKnownDoctors] = useState([]);
  const [knownLoading, setKnownLoading] = useState(true);
  const [knownError, setKnownError] = useState("");
  const [searchQuery, setSearchQuery] = useState(null);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ doctors: [], totalPages: 1, currentPage: 1 });
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  function update(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  useEffect(() => {
    let cancelled = false;
    setKnownLoading(true);
    setKnownError("");

    getAppointmentDoctors()
      .then((doctors) => {
        if (!cancelled) setKnownDoctors(doctors);
      })
      .catch((err) => {
        if (!cancelled) setKnownError(err.message);
      })
      .finally(() => {
        if (!cancelled) setKnownLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!searchQuery) return undefined;

    let cancelled = false;
    setSearching(true);
    setSearchError("");

    getDoctors({
      address: searchQuery.address,
      radius: Number(searchQuery.radiusKm) * 1000,
      speciality: searchQuery.speciality,
      page,
      limit: 9,
    })
      .then((payload) => {
        if (!cancelled) {
          setResult({
            doctors: payload.data?.doctors || [],
            totalPages: payload.totalPages || 1,
            currentPage: payload.currentPage || page,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setSearchError(err.message);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchQuery, page]);

  function onSearch(event) {
    event.preventDefault();
    setSearching(true);
    setSearchError("");
    setPage(1);
    setSearchQuery({ ...filters });
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="badge">Nearby care</p>
          <h1>Find a doctor close to you</h1>
          <p className="meta">
            Doctors from your appointments are shown first. A database search runs only when you click Search.
          </p>
        </div>
        <form className="filters" onSubmit={onSearch}>
          <label>
            Address
            <input
              value={filters.address}
              onChange={(event) => update("address", event.target.value)}
            />
          </label>
          <label>
            Radius (km)
            <input
              type="number"
              min="1"
              max="100"
              value={filters.radiusKm}
              onChange={(event) => update("radiusKm", event.target.value)}
            />
          </label>
          <label>
            Speciality
            <select
              value={filters.speciality}
              onChange={(event) => update("speciality", event.target.value)}
            >
              <option value="">Any speciality</option>
              {SPECIALTIES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            <button className="btn" type="submit" disabled={searching}>
              <Icon name="search" /> {searching ? "Searching…" : "Search"}
            </button>
          </div>
        </form>
      </section>

      <h2 className="group-title title-row"><Icon name="stethoscope" /> Your doctors</h2>
      {knownError && <div className="alert">{knownError}</div>}
      {knownLoading && <p className="muted">Loading doctors from your appointments…</p>}
      {!knownLoading && knownDoctors.length === 0 && (
        <p className="muted">No appointment doctors yet. Search to find one nearby.</p>
      )}
      <div className="grid">
        {knownDoctors.map((doctor) => (
          <DoctorCard key={doctor.doctorID} doctor={doctor} />
        ))}
      </div>

      {searchQuery && (
        <>
          <h2 className="group-title">Search results</h2>
          {searchError && <div className="alert">{searchError}</div>}
          {searching && <p className="muted">Searching doctors…</p>}
          {!searching && result.doctors.length === 0 && (
            <p className="muted">No doctors found for this search.</p>
          )}
          <div className="grid">
            {result.doctors.map((doctor) => (
              <DoctorCard key={doctor.doctorID} doctor={doctor} />
            ))}
          </div>
          {result.totalPages > 1 && (
            <div className="actions" style={{ marginTop: "1.25rem" }}>
              <button
                className="btn secondary"
                type="button"
                disabled={page <= 1 || searching}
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
                disabled={page >= result.totalPages || searching}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
