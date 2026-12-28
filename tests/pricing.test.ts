import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { priceOrder } from "@/server/pricing";
import { epoint } from "@/server/payments";
const loyalty = { rateBp: 500, expiryDays: 365, maxRedeemPct: 50, earnOnDiscounted: true }, i = { az: "", ru: "", en: "" };
const m = { id: "courier", name: i, eta: i, fee: 500, freeFrom: 15000, needsAddress: true, active: true }, member = (bonus = 0, balance = 100000) => ({ bonus, balance, isMember: true });

test("100 AZN earns 5 AZN", () => assert.equal(priceOrder([{ price: 10000, compareAt: null, qty: 1 }], m, loyalty, member()).bonusEarn, 500));
test("guests earn and spend nothing", () => { const q = priceOrder([{ price: 10000, compareAt: null, qty: 1 }], m, loyalty, { bonus: 500, balance: 500, isMember: false }); assert.deepEqual([q.bonusEarn, q.bonusUsed], [0, 0]); });
test("discount, delivery and free delivery", () => {
  const q = priceOrder([{ price: 4000, compareAt: 5000, qty: 2 }], m, loyalty, member()); assert.deepEqual([q.subtotal, q.discount, q.deliveryFee, q.total], [10000, 2000, 500, 8500]);
  assert.equal(priceOrder([{ price: 15000, compareAt: null, qty: 1 }], m, loyalty, member()).deliveryFee, 0);
});
test("bonus is capped by share, balance, and never negative", () => {
  const l = [{ price: 10000, compareAt: null, qty: 1 }]; assert.equal(priceOrder(l, m, loyalty, member(99999)).bonusUsed, 5000); assert.equal(priceOrder(l, m, loyalty, member(99999, 300)).bonusUsed, 300); assert.equal(priceOrder(l, m, loyalty, member(-500)).bonusUsed, 0); assert.equal(priceOrder(l, m, loyalty, member(NaN)).bonusUsed, 0);
  assert.equal(priceOrder(l, m, loyalty, member(5000)).bonusEarn, 250);
});
test("discounted items can be excluded from earning", () => assert.equal(priceOrder([{ price: 4000, compareAt: 5000, qty: 1 }, { price: 10000, compareAt: null, qty: 1 }], m, { ...loyalty, earnOnDiscounted: false }, member()).bonusEarn, 500));
test("Epoint callback is trusted only with a valid signature", () => {
  process.env.EPOINT_PUBLIC_KEY = "i0001"; process.env.EPOINT_PRIVATE_KEY = "secret";
  const data = Buffer.from(JSON.stringify({ order_id: "p1", status: "success", amount: "12.30", transaction: "te1" })).toString("base64"), sig = createHash("sha1").update("secret" + data + "secret").digest("base64"), form = (d: string, s: string) => { const f = new FormData(); f.set("data", d); f.set("signature", s); return f; };
  assert.deepEqual({ ...epoint.verify(form(data, sig)), raw: 0 }, { paymentId: "p1", ok: true, amount: 1230, ref: "te1", raw: 0 });
  assert.equal(epoint.verify(form(data, "x" + sig.slice(1))), null); assert.equal(epoint.verify(form(Buffer.from("{}").toString("base64"), sig)), null); assert.equal(epoint.verify(form(data, "")), null);
  delete process.env.EPOINT_PRIVATE_KEY; assert.equal(epoint.verify(form(data, sig)), null);
});
