import { test } from "node:test";
import assert from "node:assert/strict";
import { getToday } from "../src/utils/glucoseAnalytics.js";

test("IST date immediately before midnight", (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-12-11T18:29:59Z")
  });

  assert.equal(getToday(), "2026-12-11");
});

test("IST date immediately after midnight", (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-12-11T18:30:00Z")
  });

  assert.equal(getToday(), "2026-12-12");
});
