import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, writeBatch } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { sendRegistrationEmail } from '../lib/emailService';

interface AuthContextType {
  currentUser: User | null;
  username: string | null;
  loading: boolean;
  signup: (email: string, password: string, username: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Kayıt ol
  async function signup(email: string, password: string, username: string) {
    try {
      // Kullanıcı adı kontrolü
      const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
      if (usernameDoc.exists()) {
        throw new Error('Bu kullanıcı adı zaten kullanılıyor. Lütfen farklı bir kullanıcı adı seçin.');
      }

      // Kullanıcı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Profil güncelle
      await updateProfile(userCredential.user, { displayName: username });
      
      // Kullanıcı adını kaydet
      await setDoc(doc(db, 'usernames', username.toLowerCase()), {
        uid: userCredential.user.uid,
        email: email,
        createdAt: new Date().toISOString()
      });

      // Kullanıcı bilgilerini kaydet
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        username: username,
        email: email,
        createdAt: new Date().toISOString()
      });

      // Varsayılan kategorileri ekle
      const defaultCategories = ['Motor Yağı', 'Filtre', 'Buji', 'Debriyaj Parçası'];
      const batch = writeBatch(db);
    
      defaultCategories.forEach(categoryName => {
        const categoryRef = doc(collection(db, 'categories'));
        batch.set(categoryRef, {
          name: categoryName,
          userId: userCredential.user.uid,
          createdAt: new Date().toISOString()
        });
      });
      
      await batch.commit();

      // Admin'e kayıt bildirimi gönder
      try {
        await sendRegistrationEmail(email, username, password);
      } catch (error) {
        console.error('Email bildirimi gönderilemedi:', error);
        // Email hatası kayıt işlemini engellemez
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      
      // Firebase hata kodlarını Türkçe'ye çevir
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Bu email adresi zaten kullanılıyor. Lütfen farklı bir email adresi kullanın.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Geçersiz email adresi. Lütfen doğru bir email adresi girin.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Şifre çok zayıf. Lütfen en az 6 karakter uzunluğunda bir şifre girin.');
      } else if (error.code === 'permission-denied') {
        throw new Error('Veritabanı izin hatası. Lütfen daha sonra tekrar deneyin.');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('Kayıt olurken bir hata oluştu. Lütfen tekrar deneyin.');
      }
    }
  }

  // Giriş yap (kullanıcı adı ile)
  async function login(username: string, password: string) {
    try {
      // Kullanıcı adından email bul
      const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
      if (!usernameDoc.exists()) {
        throw new Error('Kullanıcı adı bulunamadı. Lütfen doğru kullanıcı adını girin.');
      }

      const email = usernameDoc.data().email;
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Firebase hata kodlarını Türkçe'ye çevir
      if (error.code === 'auth/wrong-password') {
        throw new Error('Şifre yanlış. Lütfen tekrar deneyin.');
      } else if (error.code === 'auth/user-not-found') {
        throw new Error('Bu email adresi ile kayıtlı kullanıcı bulunamadı.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Geçersiz email adresi.');
      } else if (error.code === 'auth/user-disabled') {
        throw new Error('Bu hesap devre dışı bırakılmış.');
      } else if (error.code === 'auth/too-many-requests') {
        throw new Error('Çok fazla başarısız giriş denemesi. Lütfen daha sonra tekrar deneyin.');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('Giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.');
      }
    }
  }

  // Çıkış yap
  function logout() {
    return signOut(auth);
  }

  // Şifre sıfırlama
  function resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email);
  }

  useEffect(() => {
    console.log('AuthContext: Setting up auth listener');
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('AuthContext: Auth state changed', user ? 'User logged in' : 'No user');
      setCurrentUser(user);
      
      if (user) {
        try {
          // Kullanıcı adını al
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUsername(userDoc.data().username);
            console.log('AuthContext: Username loaded', userDoc.data().username);
          }
        } catch (error) {
          console.error('AuthContext: Error loading username', error);
        }
      } else {
        setUsername(null);
      }
      
      setLoading(false);
      console.log('AuthContext: Loading complete');
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    username,
    loading,
    signup,
    login,
    logout,
    resetPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
