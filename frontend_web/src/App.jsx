import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import HomePage from "./pages/HomePage.jsx";
import DoctorsPage from "./pages/DoctorsPage.jsx";
import DoctorPage from "./pages/DoctorPage.jsx";
import AppointmentsPage from "./pages/AppointmentsPage.jsx";
import PrescriptionsPage from "./pages/PrescriptionsPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import Icon from "./Icons.jsx";

function ProtectedLayout() {
  const { user, logout } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <div className="mark">+</div>
          <div>
            <strong>Appointment booking</strong>
            <br />
            <small>Hospital visits</small>
          </div>
        </NavLink>

        <nav className="nav">
          <NavLink to="/" end>
            <Icon name="home" /> Home
          </NavLink>
          <NavLink to="/doctors">
            <Icon name="stethoscope" /> Doctors
          </NavLink>
          <NavLink to="/appointments">
            <Icon name="calendar" /> Appointments
          </NavLink>
          <NavLink to="/prescriptions">
            <Icon name="pill" /> Prescriptions
          </NavLink>
          <NavLink to="/chat">
            <Icon name="chat" /> Assistant
          </NavLink>
        </nav>

        <div className="session">
          <span className="muted session-user">
            <Icon name="user" />
            <span>
              {user.name}
              <br />
              {user.email}
            </span>
          </span>
          <button className="btn secondary" type="button" onClick={logout}>
            <Icon name="logout" /> Log out
          </button>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/doctors/:id" element={<DoctorPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/prescriptions" element={<PrescriptionsPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  const { ready } = useAuth();

  if (!ready) {
    return <p className="muted shell">Checking your session…</p>;
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/*" element={<ProtectedLayout />} />
    </Routes>
  );
}
