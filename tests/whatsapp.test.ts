import assert from "node:assert/strict";
import { test } from "node:test";
import { waLink } from "../src/lib/whatsapp";
test("whatsapp link keeps lines, ampersands and Azerbaijani letters", () => {
  const text = "Salam!\n1. Dolce & Gabbana, 50 ml × 1 = 120 AZN\nYekun: 120 AZN, çatdırılmasız", u = new URL(waLink("+994 55 390 29 10", text));
  assert.equal(u.pathname, "/994553902910"); assert.equal(u.searchParams.get("text"), text);
});
