
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';

// Konfigurasi Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDBclaHPXLJPR5IFFXwT1yztAV8rRLnWMA",
    authDomain: "pgpbl2026-31da2.firebaseapp.com",
    databaseURL: "https://pgpbl2026-31da2-default-rtdb.firebaseio.com",
    projectId: "pgpbl2026-31da2",
    storageBucket: "pgpbl2026-31da2.firebasestorage.app",
    messagingSenderId: "802700535225",
    appId: "1:802700535225:web:ff3c7f8842e5b54d990268"
};

// Inisialisasi Firebase
const app = getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApp();

// Inisialisasi layanan Firebase
const db = getDatabase(app);
const auth = getAuth(app);

// Ekspor agar dapat digunakan di seluruh aplikasi
export { app, db, auth };
