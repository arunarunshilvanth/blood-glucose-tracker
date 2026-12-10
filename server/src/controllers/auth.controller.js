
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const jwt = require("jsonwebtoken");

// ==========================================
// 1. REGISTER USER
// ==========================================

const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        // Validate user information
        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Invalid password length"
            });
        }

        // Hash the password
        const passwordHash = await bcrypt.hash(password, 12);

        // Store the user in PostgreSQL
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, created_at`,
            [name.trim(), email.trim().toLowerCase(), passwordHash]
        );

        return res.status(201).json({
            message: "Registration successful",
            user: result.rows[0]
        });

    } catch (error) {
        // Handle duplicate email
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        console.error("Registration failed:", error.code);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

// ==========================================
// 2. LOGIN USER
// ==========================================

const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // Validate credentials
        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Valid email and password are required"
            });
        }

        // Find user by email
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare passwords
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        // Store JWT inside an HTTP-only cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 1000
        });

        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login failed:", error.code);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

// ==========================================
// 3. GET CURRENT USER PROFILE (NEW)
// ==========================================

const getMe = async (req, res) => {
    try {
        // Get user ID from authentication middleware
        const userId = req.user.userId;

        // Find the user in PostgreSQL
        const result = await pool.query(
            "SELECT id, name, email, created_at FROM users WHERE id = $1",
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Return current user information
        return res.status(200).json({
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Profile fetch failed:", error.code);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const logout = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        message: "Logout successful"
    });
};


// ==========================================
// EXPORT ALL CONTROLLERS
// ==========================================

module.exports = { register, login, getMe, logout };
