import assert from "node:assert/strict";
import { test } from "node:test";
import { mayViewOrderDetails } from "./access";

const owner = { id: "user1", email: "a@b.c", name: "A", role: "CUSTOMER" as const };
const other = { ...owner, id: "user2" };
const admin = { ...owner, id: "admin", role: "ADMIN" as const };
const guestOrder = { id: "order1", userId: null };
const userOrder = { id: "order2", userId: "user1" };

test("the admin sees every order in full", () => {
  assert.equal(mayViewOrderDetails(guestOrder, admin, []), true);
  assert.equal(mayViewOrderDetails(userOrder, admin, []), true);
});

test("an account order is shown in full only to its owner", () => {
  assert.equal(mayViewOrderDetails(userOrder, owner, []), true);
  assert.equal(mayViewOrderDetails(userOrder, other, ["order2"]), false);
  assert.equal(mayViewOrderDetails(userOrder, null, ["order2"]), false);
});

test("a guest order is shown in full only to the browser that placed it", () => {
  assert.equal(mayViewOrderDetails(guestOrder, null, ["order9", "order1"]), true);
  assert.equal(mayViewOrderDetails(guestOrder, null, []), false);
  assert.equal(mayViewOrderDetails(guestOrder, other, []), false);
});
