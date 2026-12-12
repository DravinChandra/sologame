
import admin from "firebase-admin";
import fs from "fs";
import path from "path";

let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
  );
} else {
  const keyPath = path.join(
    process.cwd(),
    "serviceAccountKey.json"
  );

  if (!fs.existsSync(keyPath)) {
    throw new Error(
      "Firebase credentials missing. Add FIREBASE_SERVICE_ACCOUNT in Render."
    );
  }

  serviceAccount = JSON.parse(
    fs.readFileSync(keyPath, "utf8")
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

console.log("Firebase Admin initialized successfully");

export default admin;
