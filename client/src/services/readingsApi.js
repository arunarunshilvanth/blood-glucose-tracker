const API_URL = "http://localhost:5000/api/readings";

const request = async (endpoint = "", options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (response.status === 401) {
    window.dispatchEvent(new Event("session-expired"));
  }

  const data = await response.json().catch(() => null);

  if (!data || typeof data !== "object") {
    throw new Error("Unexpected server response. Please try again.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

// CREATE
export const createReading = (readingData) =>
  request("", {
    method: "POST",
    body: JSON.stringify(readingData),
  });

// READ
export const getReadings = () =>
  request("", {
    method: "GET",
  });

// UPDATE
export const updateReading = (id, readingData) =>
  request(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(readingData),
  });

// DELETE
export const deleteReading = (id) =>
  request(`/${id}`, {
    method: "DELETE",
  });