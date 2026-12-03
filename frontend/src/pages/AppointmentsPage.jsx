import { useEffect, useState } from "react";
import { cancelAppointment, getAppointments } from "../api.js";
import { usePatient } from "../PatientContext.jsx";

function formatWhen(value) {
  return new Date(value).toLocaleString();
}

export default function AppointmentsPage() {
  const { patientId } = usePatient();
  const [grouped, setGrouped] = useState({});
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const payload = await getAppointments(patientId, status);
      setGrouped(payload.data || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [patientId, status]);

  async function onCancel(id) {
    setNotice("");
    setError("");
    try {
      await cancelAppointment(id);
      setNotice("Appointment cancelled.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const statuses = Object.keys(grouped);

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <h1>Your appointments</h1>
          <p className="meta">Grouped by status from the appointments API.</p>
        </div>
        <label>
          Filter status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </div>

      {error && <div className="alert">{error}</div>}
      {notice && <div className="ok">{notice}</div>}
      {loading && <p className="muted">Loading appointments…</p>}
      {!loading && statuses.length === 0 && (
        <p className="muted">No appointments for this patient yet.</p>
      )}

      {statuses.map((group) => (
        <div key={group}>
          <h2 className="group-title">{group}</h2>
          <div className="grid">
            {(grouped[group] || []).map((appointment) => (
              <article className="card" key={appointment.id}>
                <span className={`badge ${group === "cancelled" ? "bad" : group === "scheduled" ? "warn" : ""}`}>
                  {appointment.status}
                </span>
                <h3>Visit #{appointment.id}</h3>
                <p className="meta">Doctor #{appointment.doctor_id}</p>
                <p>{formatWhen(appointment.appointment_at)}</p>
                {appointment.status === "scheduled" && (
                  <div className="actions">
                    <button
                      className="btn danger"
                      type="button"
                      onClick={() => onCancel(appointment.id)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
