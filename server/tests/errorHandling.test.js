const request = require("supertest");
const app = require("../src/app");

describe("Central API error handling", () => {
  test("Reject malformed JSON", async () => {
    await request(app)
      .post("/api/auth/register")
      .set("Content-Type", "application/json")
      .send('{"name":')
      .expect(400)
      .expect({
        message: "Invalid JSON request."
      });
  });

  test("Reject oversized request bodies", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "a".repeat(110000) })
      .expect(413)
      .expect({
        message: "Request body is too large."
      });
  });

  test("Return JSON for unknown routes", async () => {
    await request(app)
      .get("/api/unknown")
      .expect(404)
      .expect({
        message: "Route not found"
      });
  });
});
