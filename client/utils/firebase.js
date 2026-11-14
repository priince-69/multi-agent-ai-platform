// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "multi-agent-ai-platform-aa39f.firebaseapp.com",
  projectId: "multi-agent-ai-platform-aa39f",
  storageBucket: "multi-agent-ai-platform-aa39f.firebasestorage.app",
  messagingSenderId: "1067073484942",
  appId: "1:1067073484942:web:f5972a0ac4ea756788f1df"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()