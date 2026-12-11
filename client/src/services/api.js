const API_URL = "http://localhost:5000/api/auth";

const request = async (endpoint, options = {}) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        }
    });

    if (response.status === 401 && endpoint === "/me") {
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

export const registerUser = (userData) => {
    return request("/register", {
        method: "POST",
        body: JSON.stringify(userData)
    });
};

export const loginUser = (userData) => {
    return request("/login", {
        method: "POST",
        body: JSON.stringify(userData)
    });
};

export const getCurrentUser = () => {
    return request("/me", {
        method: "GET"
    });
};

export const logoutUser = () => {
    return request("/logout", {
        method: "POST"
    });
};