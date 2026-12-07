import { useEffect, useState } from "react";
import { appointmentNumericId, cancelAppointment, getAppointments } from "../api.js";
import Icon from "../Icons.jsx";

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const payload = await getAppointments(status);
      setAppointments(payload.data?.appointments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [status]);

  async function onCancel(bookingID) {
    const id = appointmentNumericId(bookingID);
    if (!id) {
      setError("This appointment cannot be cancelled because its id is missing.");
      return;
    }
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

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <h1 className="title-row"><Icon name="calendar" /> Your appointments</h1>
          <p className="meta">Visits for the signed-in patient.</p>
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
      {!loading && appointments.length === 0 && (
        <p className="muted">No appointments yet.</p>
      )}

      <div className="grid">
        {appointments.map((appointment) => {
          const cancelled = Boolean(appointment.cancelledDate || appointment.cancellationReason);
          return (
            <article className="card" key={appointment.bookingID}>
              <span className={`badge ${cancelled ? "bad" : appointment.isAttended === "Yes" ? "" : "warn"}`}>
                {appointment.isAttended === "Yes" ? "Attended" : cancelled ? "Cancelled" : "Upcoming"}
              </span>
              {appointment.doctorImageUrl ? (
                <img
                  className="avatar"
                  src={appointment.doctorImageUrl}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              <h3>{appointment.doctorName}</h3>
              <p className="meta">{appointment.doctorSpecialty}</p>
              <p>
                {appointment.bookingDate} · {appointment.startTime}–{appointment.endTime}
              </p>
              <p className="meta">
                {appointment.bookingID} · {appointment.doctorID}
              </p>
              {cancelled && (
                <p className="meta">
                  {appointment.cancellationReason || "Cancelled"}
                  {appointment.cancelledDate ? ` · ${appointment.cancelledDate}` : ""}
                </p>
              )}
              {!cancelled && appointment.isAttended !== "Yes" && (
                <div className="actions">
                  <button
                    className="btn danger"
                    type="button"
                    onClick={() => onCancel(appointment.bookingID)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
