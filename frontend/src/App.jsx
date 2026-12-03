import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { usePatient } from "./PatientContext.jsx";
import DoctorsPage from "./pages/DoctorsPage.jsx";
import DoctorPage from "./pages/DoctorPage.jsx";
import AppointmentsPage from "./pages/AppointmentsPage.jsx";
import PrescriptionsPage from "./pages/PrescriptionsPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";

export default function App() {
  const { users, patient, patientId, setPatientId, loading, error } = usePatient();

  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <div className="mark">N</div>
          <div>
            <strong>Northwell Clinic</strong>
            <br />
            <small>Appointment booking</small>
          </div>
        </NavLink>

        <nav className="nav">
          <NavLink to="/" end>
            Doctors
          </NavLink>
          <NavLink to="/appointments">Appointments</NavLink>
          <NavLink to="/prescriptions">Prescriptions</NavLink>
          <NavLink to="/chat">Assistant</NavLink>
        </nav>

        <select
          className="patient-select"
          value={patientId || ""}
          onChange={(event) => setPatientId(Number(event.target.value))}
          disabled={loading}
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} (#{user.id})
            </option>
          ))}
        </select>
      </header>

      {error && <div className="alert">{error}</div>}
      {patient && (
        <p className="muted" style={{ marginBottom: "1rem" }}>
          Booking as {patient.name} · {patient.email}
        </p>
      )}

      <Routes>
        <Route path="/" element={<DoctorsPage />} />
        <Route path="/doctors/:id" element={<DoctorPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/prescriptions" element={<PrescriptionsPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
