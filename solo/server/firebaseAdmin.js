
import admin from "firebase-admin";

let serviceAccount;

try {
  const credentials = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (!credentials) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT environment variable missing");
  }

  serviceAccount = JSON.parse(credentials);

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }

  console.log("Firebase Admin initialized successfully");

} catch (error) {
  console.error("Firebase Admin initialization failed:", error.message);
  throw error;
}

export default admin;
