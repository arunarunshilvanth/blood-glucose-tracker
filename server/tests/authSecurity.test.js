const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const protectedRoutes = [
  ["get", "/api/auth/me"],
  ["get", "/api/readings"],
  ["post", "/api/readings"],
  ["put", "/api/readings/1"],
  ["delete", "/api/readings/1"]
];

describe("JWT security", () => {
  test.each(protectedRoutes)(
    "Reject missing token: %s %s",
    async (method, path) => {
      await request(app)[method](path)
        .expect(401);
    }
  );

  test.each(protectedRoutes)(
    "Reject tampered token: %s %s",
    async (method, path) => {
      const token = jwt.sign(
        { userId: 1 },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      const parts = token.split(".");
      parts[2] =
        (parts[2][0] === "A" ? "B" : "A") +
        parts[2].slice(1);

      await request(app)[method](path)
        .set("Cookie", `token=${parts.join(".")}`)
        .expect(401);
    }
  );

  test.each(protectedRoutes)(
    "Reject expired token: %s %s",
    async (method, path) => {
      const token = jwt.sign(
        { userId: 1 },
        process.env.JWT_SECRET,
        { expiresIn: -60 }
      );

      await request(app)[method](path)
        .set("Cookie", `token=${token}`)
        .expect(401);
    }
  );
});
