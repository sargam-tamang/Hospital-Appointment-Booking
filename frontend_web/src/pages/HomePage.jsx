import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getHomepage } from "../api.js";
import Icon from "../Icons.jsx";

export default function HomePage() {
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getHomepage()
      .then((payload) => {
        if (!cancelled) setHome(payload.data || null);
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
  }, []);

  const prescription = home?.lastestPrescription;
  const header = prescription?.prescriptionHeader;
  const medications = prescription?.prescriptionList || [];
  const upcoming = home?.upcomingAppointment || [];

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="badge">Home</p>
          <h1>Your next visit</h1>
          <p className="meta">Latest prescription and upcoming appointments for the signed-in patient.</p>
        </div>
        <div className="actions">
          <Link className="btn" to="/doctors">
            <Icon name="search" /> Find a doctor
          </Link>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading && <p className="muted">Loading your home screen…</p>}

      {!loading && header && (
        <div className="split">
          <article className="card">
            <span className="badge">{header.doctorSpecialty}</span>
            <h2 className="title-row"><Icon name="pill" /> Latest prescription</h2>
            <p>{header.doctorName}</p>
            <p className="meta">
              {header.visitDate} · {header.visitNo}
            </p>
            <div className="stack">
              {medications.map((item) => (
                <div key={`${item.visitNo}-${item.brandName}`}>
                  <strong>{item.brandName}</strong>
                  <p className="meta">
                    {item.dosage} · {item.frequency}
                  </p>
                </div>
              ))}
            </div>
            <Link className="muted" to="/prescriptions">
              All prescriptions
            </Link>
          </article>

          <article className="card stack">
            <h2 className="title-row"><Icon name="calendar" /> Upcoming</h2>
            {upcoming.map((visit) => (
              <div key={visit.bookingID}>
                <strong>{visit.doctorName}</strong>
                <p className="meta">{visit.doctorSpecialty}</p>
                <p>
                  {visit.bookingDate} · {visit.startTime}–{visit.endTime}
                </p>
                <p className="meta">{visit.bookingID}</p>
              </div>
            ))}
            <Link className="muted" to="/appointments">
              All appointments
            </Link>
          </article>
        </div>
      )}
    </section>
  );
}
