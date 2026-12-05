import { useEffect, useState } from "react";
import { createPrescription, getPrescriptions } from "../api.js";
import { usePatient } from "../PatientContext.jsx";

const EMPTY_FORM = {
  doctor_id: "",
  med_name: "",
  med_type: "tablet",
  dosage: "",
  morning: true,
  afternoon: false,
  evening: false,
  instructions: "",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: "",
};

export default function PrescriptionsPage() {
  const { patientId } = usePatient();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function load() {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const payload = await getPrescriptions(patientId);
      setItems(payload.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [patientId]);

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await createPrescription(patientId, {
        doctor_id: Number(form.doctor_id),
        med_name: form.med_name,
        med_type: form.med_type,
        dosage: form.dosage,
        morning: form.morning,
        afternoon: form.afternoon,
        evening: form.evening,
        instructions: form.instructions || null,
        start_date: form.start_date,
        end_date: form.end_date || null,
      });
      setNotice("Prescription saved.");
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="split">
      <section className="stack">
        <div className="hero">
          <h1>Prescriptions</h1>
          <p className="meta">Medications attached to the selected patient.</p>
        </div>
        {error && <div className="alert">{error}</div>}
        {notice && <div className="ok">{notice}</div>}
        {loading && <p className="muted">Loading prescriptions…</p>}
        {items.map((item) => (
          <article className="card" key={item.id}>
            <h3>{item.med_name}</h3>
            <p className="meta">
              {item.med_type} · {item.dosage} · Doctor #{item.doctor_id}
            </p>
            <p>
              {[item.morning && "Morning", item.afternoon && "Afternoon", item.evening && "Evening"]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {item.instructions && <p className="meta">{item.instructions}</p>}
          </article>
        ))}
      </section>

      <form className="card stack" onSubmit={onSubmit}>
        <h2>Add prescription</h2>
        <label>
          Doctor ID
          <input
            type="number"
            min="1"
            value={form.doctor_id}
            onChange={(event) => update("doctor_id", event.target.value)}
            required
          />
        </label>
        <label>
          Medicine
          <input
            value={form.med_name}
            onChange={(event) => update("med_name", event.target.value)}
            required
          />
        </label>
        <label>
          Type
          <select
            value={form.med_type}
            onChange={(event) => update("med_type", event.target.value)}
          >
            <option value="tablet">Tablet</option>
            <option value="capsule">Capsule</option>
            <option value="syrup">Syrup</option>
            <option value="injection">Injection</option>
            <option value="ointment">Ointment</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>
          Dosage
          <input
            value={form.dosage}
            onChange={(event) => update("dosage", event.target.value)}
            required
          />
        </label>
        <label>
          Start date
          <input
            type="date"
            value={form.start_date}
            onChange={(event) => update("start_date", event.target.value)}
            required
          />
        </label>
        <label>
          End date
          <input
            type="date"
            value={form.end_date}
            onChange={(event) => update("end_date", event.target.value)}
          />
        </label>
        <label>
          Instructions
          <textarea
            rows="3"
            value={form.instructions}
            onChange={(event) => update("instructions", event.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={form.morning}
            onChange={(event) => update("morning", event.target.checked)}
          />
          Morning
        </label>
        <label>
          <input
            type="checkbox"
            checked={form.afternoon}
            onChange={(event) => update("afternoon", event.target.checked)}
          />
          Afternoon
        </label>
        <label>
          <input
            type="checkbox"
            checked={form.evening}
            onChange={(event) => update("evening", event.target.checked)}
          />
          Evening
        </label>
        <button className="btn" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save prescription"}
        </button>
      </form>
    </div>
  );
}
