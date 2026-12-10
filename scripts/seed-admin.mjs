// scripts/seed-admin.mjs
// Usage: node --env-file=.env.local scripts/seed-admin.mjs you@example.com
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: node --env-file=.env.local scripts/seed-admin.mjs <email>");
  process.exit(1);
}

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  }),
});

await getFirestore().collection("invites").doc(email).set({
  role: "admin",
  invitedBy: "seed-script",
  createdAt: FieldValue.serverTimestamp(),
});

console.log(`Invited ${email} as admin`);
