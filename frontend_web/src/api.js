const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      payload.message || payload.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

export function getUsers() {
  return request("/users");
}

export function getUser(id) {
  return request(`/users/${id}`);
}

export function getDoctors(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, value]) => value != null)
    )
  );
  return request(`/doctors?${query.toString()}`);
}

export function getDoctor(id) {
  return request(`/doctors/${id}`);
}

export function getAppointments(userId, status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/appointments/${userId}${query}`);
}

export function createAppointment(userId, body) {
  return request(`/appointments/${userId}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function cancelAppointment(id) {
  return request(`/appointments/${id}`, {
    method: "PATCH",
  });
}

export function getPrescriptions(userId) {
  return request(`/prescriptions/${userId}`);
}

export function createPrescription(userId, body) {
  return request(`/prescriptions/${userId}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function askChat(question) {
  return request(`/chat?question=${encodeURIComponent(question)}`);
}

export { API_BASE };
