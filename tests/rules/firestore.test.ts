import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, describe, it } from "vitest";

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-fitquest-rules",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/ana"), { progress: { level: 1 } });
    await setDoc(doc(db, "users/ana/weights/2027-01-01"), { kg: 80 });
    await setDoc(doc(db, "users/ana/days/2027-01-01"), { done: [] });
    await setDoc(doc(db, "users/ana/private/ai"), { key: "secret" });
  });
});
afterAll(() => env.cleanup());

const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe("firestore rules", () => {
  it("lets a user read their own hero and weights", async () => {
    await assertSucceeds(getDoc(doc(as("ana"), "users/ana")));
    await assertSucceeds(getDocs(collection(as("ana"), "users/ana/weights")));
    await assertSucceeds(getDoc(doc(as("ana"), "users/ana/days/2027-01-01")));
    await assertSucceeds(getDoc(doc(as("ana"), "users/ana/days/2027-01-02")));
  });
  it("blocks other users and signed-out visitors", async () => {
    await assertFails(getDoc(doc(as("ben"), "users/ana")));
    await assertFails(getDoc(doc(as("ben"), "users/ana/weights/2027-01-01")));
    await assertFails(getDoc(doc(as("ben"), "users/ana/days/2027-01-01")));
    await assertFails(getDocs(collection(as("ben"), "users")));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "users/ana")));
  });
  it("blocks every client write, even to your own data", async () => {
    await assertFails(updateDoc(doc(as("ana"), "users/ana"), { "progress.level": 99 }));
    await assertFails(setDoc(doc(as("ben"), "users/ben"), { progress: { level: 99 } }));
    await assertFails(setDoc(doc(as("ana"), "users/ana/weights/2027-01-02"), { kg: 1 }));
    await assertFails(setDoc(doc(as("ana"), "users/ana/days/2027-01-01"), { done: ["train"] }));
    await assertFails(deleteDoc(doc(as("ana"), "users/ana")));
  });
  it("hides server-only documents from their owner too", async () => {
    await assertFails(getDoc(doc(as("ana"), "users/ana/private/ai")));
  });
});
