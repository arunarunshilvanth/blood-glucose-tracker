
const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {

    // 1. Extract the token from cookies
    const token = req.cookies?.token;

    // 2. Check whether the token exists
    if (!token) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    try {
        // 3. Verify the JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        // 4. Attach user identity to the request
        req.user = decoded;

        // 5. Allow the request to continue
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = { authenticate };
