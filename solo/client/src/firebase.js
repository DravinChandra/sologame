// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCewreU7aYKVEJ61UNlbQ0sdGaznhlWp9o",
  authDomain: "soloproject67.firebaseapp.com",
  projectId: "soloproject67",
  storageBucket: "soloproject67.firebasestorage.app",
  messagingSenderId: "1019127513920",
  appId: "1:1019127513920:web:f8968fe96e57cd0d4fb0a5",
  measurementId: "G-S9MRBMRV5Y"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);