import { getApp, getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { getFirestore } from "firebase/firestore/lite";

// Firebase web config is public by design; access is enforced by firestore.rules.
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyDramVM4YazA30wRj0--a1LCF-F3U-20jQ",
  authDomain: "nomi-5df76.firebaseapp.com",
  projectId: "nomi-5df76",
  storageBucket: "nomi-5df76.firebasestorage.app",
  messagingSenderId: "827631457370",
  appId: "1:827631457370:web:451571f378c7c716577463",
  measurementId: "G-KX2TQMCVKP",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
