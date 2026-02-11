import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration for frontend (Web SDK)
// These are public credentials - safe to expose in frontend code
const firebaseConfig = {
  apiKey: "AIzaSyALyklmdUB8tJk70YJLOLTduA-Z81dqHQA",
  authDomain: "peertutor-5aafd.firebaseapp.com",
  projectId: "peertutor-5aafd",
  storageBucket: "peertutor-5aafd.firebasestorage.app",
  messagingSenderId: "259007276238",
  appId: "1:259007276238:web:372e898d102baaee6b5c9f",
  measurementId: "G-3P85M1BKDR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { db };
