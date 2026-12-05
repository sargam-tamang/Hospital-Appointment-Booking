import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { createAppointment, getDoctor } from "../api.js";
import { usePatient } from "../PatientContext.jsx";

function defaultSlot() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function DoctorPage() {
  const { id } = useParams();
  const { patientId } = usePatient();
  const [doctor, setDoctor] = useState(null);
  const [slot, setSlot] = useState(defaultSlot);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDoctor(id)
      .then((payload) => {
        if (!cancelled) setDoctor(payload.data);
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
  }, [id]);

  async function book(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!patientId) {
      setError("Select a patient first.");
      return;
    }
    setSaving(true);
    try {
      await createAppointment(patientId, {
        doctor_id: Number(id),
        appointment_at: new Date(slot).toISOString(),
      });
      setSuccess("Appointment booked. You can review it on the appointments page.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="muted">Loading doctor…</p>;
  if (!doctor) return <div className="alert">{error || "Doctor not found"}</div>;

  return (
    <div className="split">
      <section className="card">
        <Link className="muted" to="/">
          ← Back to doctors
        </Link>
        <span className="badge">{doctor.specialization?.replaceAll("_", " ")}</span>
        <h1>
          Dr. {doctor.first_name} {doctor.last_name}
        </h1>
        <p className="meta">{doctor.email}</p>
        <p>{doctor.about}</p>
      </section>

      <form className="card" onSubmit={book}>
        <h2>Book a visit</h2>
        <p className="meta">The time must be in the future.</p>
        {error && <div className="alert">{error}</div>}
        {success && <div className="ok">{success}</div>}
        <label>
          Appointment time
          <input
            type="datetime-local"
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
            required
          />
        </label>
        <div className="actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Booking…" : "Confirm appointment"}
          </button>
        </div>
      </form>
    </div>
  );
}
