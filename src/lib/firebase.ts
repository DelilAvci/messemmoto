import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence, indexedDBLocalPersistence } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

// Oturum kalıcılığını ayarla (uygulama kapansa bile oturum açık kalır)
const initAuth = async () => {
  try {
    // Capacitor (mobil) için indexedDB, web için localStorage kullan
    const persistence = Capacitor.isNativePlatform() 
      ? indexedDBLocalPersistence 
      : browserLocalPersistence;
    
    await setPersistence(auth, persistence);
    console.log('Firebase Auth persistence enabled:', Capacitor.isNativePlatform() ? 'indexedDB' : 'localStorage');
  } catch (error) {
    console.error('Auth persistence error:', error);
    // Hata olsa bile devam et
  }
};

// Auth'u başlat ama hata olsa bile uygulamayı bloklamayalım
initAuth().catch(err => console.error('Init auth failed:', err));

async function testConnection() {
  try {
    // Attempting to reach the server to verify connection
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or network.");
    }
  }
}
testConnection();
