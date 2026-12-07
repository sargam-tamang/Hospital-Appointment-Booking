const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const TOKEN_KEY = "hab_token";

let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/users/login")) {
      onUnauthorized();
    }
    const message =
      payload.message || payload.error || payload.error_message || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

export function login(email, password) {
  return request("/users/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return request("/users/logout", { method: "POST" });
}

export function getMe() {
  return request("/users/me");
}

export function getHomepage() {
  return request("/users/homepage");
}

export function getDoctors(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== "" && value != null)
    )
  );
  return request(`/doctors?${query.toString()}`);
}

export function getDoctor(id) {
  return request(`/doctors/${id}`);
}

export function getAppointments(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/appointments${query}`);
}

let appointmentDoctorsCache = null;
let appointmentDoctorsRequest = null;

export function clearAppointmentDoctorCache() {
  appointmentDoctorsCache = null;
  appointmentDoctorsRequest = null;
}

export function getAppointmentDoctors() {
  if (appointmentDoctorsCache) {
    return Promise.resolve(appointmentDoctorsCache);
  }
  if (appointmentDoctorsRequest) {
    return appointmentDoctorsRequest;
  }

  appointmentDoctorsRequest = getAppointments()
    .then((payload) => {
      const seen = new Set();
      const doctors = [];
      for (const visit of payload.data?.appointments || []) {
        if (!visit.doctorID || seen.has(visit.doctorID)) continue;
        seen.add(visit.doctorID);
        doctors.push({
          doctorID: visit.doctorID,
          doctorName: visit.doctorName,
          specialtyName: visit.doctorSpecialty,
          doctorImageUrl: visit.doctorImageUrl,
          aboutDoctor: "From your appointments",
        });
      }
      appointmentDoctorsCache = doctors;
      return doctors;
    })
    .finally(() => {
      appointmentDoctorsRequest = null;
    });

  return appointmentDoctorsRequest;
}

export function createAppointment(body) {
  return request("/appointments", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function cancelAppointment(id) {
  return request(`/appointments/${id}`, {
    method: "PATCH",
  });
}

export function getPrescriptions() {
  return request("/prescriptions");
}

export function createPrescription(body) {
  return request("/prescriptions", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function askChat(question) {
  return request("/chat", {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

export function doctorNumericId(doctorID) {
  const match = String(doctorID || "").match(/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export function appointmentNumericId(bookingID) {
  const match = String(bookingID || "").match(/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export { API_BASE };
