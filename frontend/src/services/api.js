
const API_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:5000/api" : "");

function apiUrl(path) {
  if (!API_URL) {
    throw new Error("VITE_API_URL must be set for this deployment.");
  }
  return `${API_URL}${path}`;
}

export async function getSubjects() {
  const response = await fetch(apiUrl("/subjects"));

  if (!response.ok) {
    throw new Error("Failed to fetch subjects");
  }

  return response.json();
}

export async function addSubject(subject) {
  const response = await fetch(apiUrl("/subjects"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(subject),
  });

  if (!response.ok) {
    throw new Error("Failed to add subject");
  }

  return response.json();
}

export async function deleteSubject(id) {
  const response = await fetch(apiUrl(`/subjects/${id}`), {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "Failed to delete subject");
  }

  return true;
}

export async function updateSubject(id, subject) {
  const response = await fetch(apiUrl(`/subjects/${id}`), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(subject),
  });

  if (!response.ok) {
    throw new Error("Failed to update subject");
  }

  return response.json();
}


export async function getAssignments() {
  const response = await fetch(apiUrl("/assignments"));
  if (!response.ok) throw new Error("Failed to fetch assignments");
  return response.json();
}

export async function addAssignment(assignment) {
  const response = await fetch(apiUrl("/assignments"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(assignment),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to create assignment");
  }
  return response.json();
}

export async function updateAssignment(id, assignment) {
  const response = await fetch(apiUrl(`/assignments/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(assignment),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update assignment");
  }
  return response.json();
}

export async function deleteAssignment(id) {
  const response = await fetch(apiUrl(`/assignments/${id}`), {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete assignment");
  return true;
}


export async function generateSchedule(scheduleData) {
  const response = await fetch(apiUrl("/schedule"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(scheduleData),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to generate study plan");
  }

  return response.json();
}
