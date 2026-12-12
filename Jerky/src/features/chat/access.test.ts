import assert from "node:assert/strict";
import { test } from "node:test";
import { mayUseThread } from "./access";

const owner = { id: "user1", email: "a@b.c", name: "A", role: "CUSTOMER" as const };
const other = { ...owner, id: "user2" };
const admin = { ...owner, id: "admin", role: "ADMIN" as const };
const guestThread = { id: "thread1", userId: null };
const userThread = { id: "thread2", userId: "user1" };

test("the admin may open any thread", () => {
  assert.equal(mayUseThread(guestThread, admin, ""), true);
  assert.equal(mayUseThread(userThread, admin, ""), true);
});

test("a user thread is open only to its owner", () => {
  assert.equal(mayUseThread(userThread, owner, ""), true);
  assert.equal(mayUseThread(userThread, other, ""), false);
  assert.equal(mayUseThread(userThread, null, "thread2"), false);
});

test("a guest thread needs the matching cookie", () => {
  assert.equal(mayUseThread(guestThread, null, "thread1"), true);
  assert.equal(mayUseThread(guestThread, null, ""), false);
  assert.equal(mayUseThread(guestThread, null, "thread9"), false);
  assert.equal(mayUseThread(guestThread, other, ""), false);
});
