function apiUrl(path) { return `/api${path}`; }

let csrfToken = null;

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  const response = await fetch(apiUrl("/auth/csrf"), { credentials: "include" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.csrf_token) {
    throw new Error(data.error || "Unable to start a secure session.");
  }
  csrfToken = data.csrf_token;
  return csrfToken;
}

async function request(path, { method = "GET", body, fallback = "Request failed." } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    headers["X-CSRF-Token"] = await getCsrfToken();
  }

  const response = await fetch(apiUrl(path), {
    method,
    credentials: "include",
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || fallback);
  if (data.csrf_token) csrfToken = data.csrf_token;
  return data;
}

export function register(credentials) {
  return request("/auth/register", { method: "POST", body: credentials, fallback: "Unable to create an account." });
}

export function login(credentials) {
  return request("/auth/login", { method: "POST", body: credentials, fallback: "Unable to log in." });
}

export async function logout() {
  const result = await request("/auth/logout", { method: "POST", body: {}, fallback: "Unable to log out." });
  csrfToken = null;
  return result;
}

export function getCurrentAccount() {
  return request("/auth/me", { fallback: "Unable to load your account." });
}

export function updateAccountProfile(profile) {
  return request("/auth/profile", { method: "PATCH", body: profile, fallback: "Unable to update your profile." });
}

export async function getSubjects() {
  return request("/subjects", { fallback: "Failed to fetch subjects." });
}

export async function addSubject(subject) {
  return request("/subjects", { method: "POST", body: subject, fallback: "Failed to add subject." });
}

export async function deleteSubject(id) {
  await request(`/subjects/${id}`, { method: "DELETE", fallback: "Failed to delete subject." });
  return true;
}

export async function updateSubject(id, subject) {
  return request(`/subjects/${id}`, { method: "PATCH", body: subject, fallback: "Failed to update subject." });
}

export function getAssignments() {
  return request("/assignments", { fallback: "Failed to fetch assignments." });
}

export function addAssignment(assignment) {
  return request("/assignments", { method: "POST", body: assignment, fallback: "Failed to create assignment." });
}

export function updateAssignment(id, assignment) {
  return request(`/assignments/${id}`, { method: "PATCH", body: assignment, fallback: "Failed to update assignment." });
}

export async function deleteAssignment(id) {
  await request(`/assignments/${id}`, { method: "DELETE", fallback: "Failed to delete assignment." });
  return true;
}

export function generateSchedule(scheduleData) {
  return request("/schedule", { method: "POST", body: scheduleData, fallback: "Failed to generate study plan." });
}

export function getStudyPlans() {
  return request("/schedule", { fallback: "Unable to load saved study plans." });
}

export async function getAvailability() {
  const data = await request("/availability", { fallback: "Unable to load study availability." });
  return data.availability || {};
}

export async function saveAvailability(availability) {
  const data = await request("/availability", {
    method: "PUT",
    body: { availability },
    fallback: "Unable to save study availability.",
  });
  return data.availability;
}
