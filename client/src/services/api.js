const API_URL = "http://localhost:5000/api/auth";

const request = async (endpoint, options = {}) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json();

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