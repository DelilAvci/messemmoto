// Firestore Database Backup Tool
// Bu script tüm veritabanını JSON formatında yedekler

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { writeFileSync } from 'fs';

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyA36B5iQdXy1c86WJLVy5wCKwilIIByH5U",
  authDomain: "messem-system.firebaseapp.com",
  projectId: "messem-system",
  storageBucket: "messem-system.firebasestorage.app",
  messagingSenderId: "374560445842",
  appId: "1:374560445842:web:11e10739e193b798921d4b"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const collections = ['categories', 'products', 'movements', 'maintenance', 'sales', 'users', 'notes'];

async function backupDatabase() {
  console.log('🔄 Veritabanı yedeği alınıyor...\n');
  
  const backup = {
    timestamp: new Date().toISOString(),
    collections: {}
  };

  for (const collectionName of collections) {
    try {
      console.log(`📦 ${collectionName} collection'ı yedekleniyor...`);
      const querySnapshot = await getDocs(collection(db, collectionName));
      
      backup.collections[collectionName] = [];
      querySnapshot.forEach((doc) => {
        backup.collections[collectionName].push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log(`✅ ${collectionName}: ${backup.collections[collectionName].length} kayıt yedeklendi`);
    } catch (error) {
      console.error(`❌ ${collectionName} yedeklenirken hata:`, error.message);
      backup.collections[collectionName] = { error: error.message };
    }
  }

  // Dosyaya kaydet
  const filename = `firestore-backup-${new Date().toISOString().replace(/:/g, '-').split('.')[0]}.json`;
  writeFileSync(filename, JSON.stringify(backup, null, 2));
  
  console.log(`\n✅ Yedekleme tamamlandı!`);
  console.log(`📁 Dosya: ${filename}`);
  
  // Özet
  console.log('\n📊 Yedekleme Özeti:');
  for (const [name, data] of Object.entries(backup.collections)) {
    if (Array.isArray(data)) {
      console.log(`   ${name}: ${data.length} kayıt`);
    }
  }
}

backupDatabase()
  .then(() => {
    console.log('\n✨ İşlem başarıyla tamamlandı!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Hata:', error);
    process.exit(1);
  });
