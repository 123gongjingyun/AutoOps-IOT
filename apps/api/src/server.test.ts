import assert from "node:assert/strict";
import { test } from "node:test";

import { isUserAllowedAlert, isUserAllowedIncident, isUserAllowedOrg } from "./server.js";

test("plant operator remains restricted to own org in server policy helpers", () => {
  assert.equal(isUserAllowedOrg("plant_operator", "一厂"), true);
  assert.equal(isUserAllowedOrg("plant_operator", "汽车集团总部"), false);
  assert.equal(isUserAllowedAlert("plant_operator", "alert-002"), true);
  assert.equal(isUserAllowedAlert("plant_operator", "alert-001"), false);
});

test("incident access follows source alert org scope", () => {
  assert.equal(isUserAllowedIncident("hq_admin", "inc-3001"), true);
  assert.equal(isUserAllowedIncident("plant_operator", "inc-3001"), true);
});
