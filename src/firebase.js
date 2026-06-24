import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gym-tracker-red-842",
  appId: "1:41334939255:web:5669141d9a208540253072",
  storageBucket: "gym-tracker-red-842.firebasestorage.app",
  apiKey: "AIzaSyBNfhzIMxk4icNzTyASkzG-y_TplwpVtas",
  authDomain: "gym-tracker-red-842.firebaseapp.com",
  messagingSenderId: "41334939255",
  measurementId: "G-4HNHKKT9XQ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
