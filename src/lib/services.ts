import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where,
  getDocs, 
  getDoc,
  onSnapshot,
  orderBy,
  serverTimestamp,
  increment,
  writeBatch,
  setDoc
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { handleFirestoreError, OperationType } from './error-handler';
import { Category, Product, Movement, MaintenanceInfo, Sale, Note, UserSettings, MonthlyArchive, Appointment } from '../types';
import { generateQRCode } from './qrService';

// Get current user ID
const getUserId = () => {
  const user = auth.currentUser;
  if (!user) {
    console.error('Auth state:', { currentUser: auth.currentUser, authInitialized: !!auth });
    throw new Error('Kullanıcı oturumu bulunamadı. Lütfen tekrar giriş yapın.');
  }
  return user.uid;
};

// --- CATEGORIES ---
export const getCategories = (callback: (categories: Category[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'categories'), 
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const categories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
    // Sort on client side
    categories.sort((a, b) => a.name.localeCompare(b.name));
    callback(categories);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'categories'));
};

export const addCategory = async (name: string) => {
  try {
    const userId = getUserId();
    await addDoc(collection(db, 'categories'), { 
      name,
      userId,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'categories');
  }
};

export const deleteCategory = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
};

// --- PRODUCTS ---
export const getProducts = (callback: (products: Product[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'products'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    // Sort on client side
    products.sort((a, b) => a.name.localeCompare(b.name));
    callback(products);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));
};

export const addProduct = async (product: Omit<Product, 'id'>) => {
  try {
    const userId = getUserId();
    const docRef = await addDoc(collection(db, 'products'), {
      ...product,
      userId,
      createdAt: serverTimestamp()
    });
    
    // Add movement
    await addDoc(collection(db, 'movements'), {
      productId: docRef.id,
      productName: product.name,
      quantity: product.stock,
      type: 'Giriş',
      userId,
      date: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'products');
  }
};

export const updateProduct = async (id: string, updates: Partial<Product>, movement?: { quantity: number, type: string }) => {
  try {
    const userId = getUserId();
    const batch = writeBatch(db);
    const productRef = doc(db, 'products', id);
    batch.update(productRef, updates);
    
    if (movement) {
      const movementRef = doc(collection(db, 'movements'));
      batch.set(movementRef, {
        productId: id,
        productName: updates.name || 'Bilinmeyen Ürün',
        quantity: Math.abs(movement.quantity),
        type: movement.type,
        userId,
        date: new Date().toISOString()
      });
    }
    
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

// --- MOVEMENTS ---
export const getMovements = (callback: (movements: Movement[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'movements'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const movements = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Movement));
    // Sort on client side by date descending
    movements.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    callback(movements);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'movements'));
};

// --- MAINTENANCE (Ortak - Herkes Görebilir) ---
export const getMaintenance = (callback: (info: MaintenanceInfo[]) => void) => {
  const q = query(collection(db, 'maintenance'), orderBy('brand'));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MaintenanceInfo));
    callback(data);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'maintenance'));
};

// --- SALES ---
export const addSale = async (sale: Omit<Sale, 'id'>) => {
  try {
    const userId = getUserId();
    const batch = writeBatch(db);
    
    // Stok kontrolü yap - negatif değerlere düşmesini engelle
    for (const item of sale.items) {
      // Manuel ürünleri atla (custom- ile başlayanlar)
      if (!item.productId.startsWith('custom')) {
        const productRef = doc(db, 'products', item.productId);
        const productSnap = await getDoc(productRef);
        
        if (productSnap.exists()) {
          const currentStock = productSnap.data().stock || 0;
          const newStock = currentStock - item.quantity;
          
          // Stok negatif olacaksa, sadece mevcut stok kadar düş
          if (newStock < 0) {
            // Stok 0'a düşür, daha fazla düşürme
            batch.update(productRef, { stock: 0 });
            
            // Hareket kaydı sadece düşen miktar kadar
            if (currentStock > 0) {
              const movementRef = doc(collection(db, 'movements'));
              batch.set(movementRef, {
                productId: item.productId,
                productName: item.productName,
                quantity: currentStock, // Sadece mevcut stok kadar
                type: 'Çıkış',
                userId,
                date: new Date().toISOString()
              });
            }
          } else {
            // Normal stok düşümü
            batch.update(productRef, { stock: increment(-item.quantity) });
            
            const movementRef = doc(collection(db, 'movements'));
            batch.set(movementRef, {
              productId: item.productId,
              productName: item.productName,
              quantity: item.quantity,
              type: 'Çıkış',
              userId,
              date: new Date().toISOString()
            });
          }
        }
      }
    }
    
    // Create Sale
    const saleRef = doc(collection(db, 'sales'));
    const saleId = saleRef.id;
    
    // QR kod oluştur
    const qrCode = await generateQRCode(saleId);
    
    // Firestore için veri hazırla - undefined değerleri çıkar
    const saleData: any = {
      plate: sale.plate,
      customerName: sale.customerName,
      operation: sale.operation,
      items: sale.items,
      discount: sale.discount,
      hasVat: sale.hasVat,
      totalPrice: sale.totalPrice,
      paidAmount: sale.paidAmount,
      remainingDebt: sale.remainingDebt,
      paymentStatus: sale.paymentStatus,
      userId,
      qrCode,
      createdAt: new Date().toISOString()
    };
    
    // Sadece mileage varsa ekle
    if (sale.mileage !== undefined) {
      saleData.mileage = sale.mileage;
    }
    
    batch.set(saleRef, saleData);
    
    await batch.commit();
    return saleId; // Satış ID'sini döndür
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'sales');
    throw error;
  }
};

export const getSales = (callback: (sales: Sale[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'sales'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const sales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sale));
    // Sort on client side by createdAt descending
    sales.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    callback(sales);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'sales'));
};

// Tek bir satışı ID ile getir (QR kod için)
export const getSaleById = async (saleId: string): Promise<Sale | null> => {
  try {
    const saleRef = doc(db, 'sales', saleId);
    const saleSnap = await getDoc(saleRef);
    
    if (!saleSnap.exists()) {
      return null;
    }
    
    return { id: saleSnap.id, ...saleSnap.data() } as Sale;
  } catch (error) {
    handleFirestoreError(error, OperationType.READ, `sales/${saleId}`);
    return null;
  }
};

export const updateSale = async (saleId: string, updates: Partial<Sale>) => {
  try {
    const saleRef = doc(db, 'sales', saleId);
    await updateDoc(saleRef, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sales/${saleId}`);
    throw error;
  }
};

// --- NOTES ---
export const getNotes = (callback: (notes: Note[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'notes'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const notes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Note));
    // Sort on client side by createdAt descending
    notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    callback(notes);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'notes'));
};

export const addNote = async (note: Omit<Note, 'id' | 'userId'>) => {
  try {
    const userId = getUserId();
    const docRef = await addDoc(collection(db, 'notes'), {
      ...note,
      userId,
      createdAt: new Date().toISOString()
    });
    return docRef.id; // Not ID'sini döndür
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notes');
    throw error;
  }
};

export const updateNote = async (noteId: string, updates: Partial<Note>) => {
  try {
    const noteRef = doc(db, 'notes', noteId);
    await updateDoc(noteRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notes/${noteId}`);
    throw error;
  }
};

export const deleteNote = async (noteId: string) => {
  try {
    await deleteDoc(doc(db, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notes/${noteId}`);
    throw error;
  }
};

// --- USER SETTINGS ---
export const getUserSettings = (callback: (settings: UserSettings | null) => void) => {
  const userId = getUserId();
  const settingsRef = doc(db, 'userSettings', userId);
  
  return onSnapshot(settingsRef, (snapshot) => {
    if (snapshot.exists()) {
      callback({ id: snapshot.id, ...snapshot.data() } as UserSettings);
    } else {
      callback(null);
    }
  }, (error) => handleFirestoreError(error, OperationType.READ, 'userSettings'));
};

export const updateUserSettings = async (settings: Partial<UserSettings>) => {
  try {
    const userId = getUserId();
    const settingsRef = doc(db, 'userSettings', userId);
    
    await setDoc(settingsRef, {
      ...settings,
      userId,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'userSettings');
    throw error;
  }
};

// --- MONTHLY ARCHIVES ---
const sortArchivesByMonthDesc = (archives: MonthlyArchive[]) => {
  return archives.sort((a, b) => b.month.localeCompare(a.month));
};

const safeNumber = (value: unknown) => {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

export const getMonthlyArchives = (callback: (archives: MonthlyArchive[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'monthlyArchives'),
    where('userId', '==', userId)
  );
  
  return onSnapshot(q, (snapshot) => {
    const archives = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MonthlyArchive));
    callback(sortArchivesByMonthDesc(archives));
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'monthlyArchives'));
};

export const getMonthlyArchivesOnce = async (): Promise<MonthlyArchive[]> => {
  try {
    const userId = getUserId();
    const q = query(
      collection(db, 'monthlyArchives'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(q);
    const archives = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MonthlyArchive));
    return sortArchivesByMonthDesc(archives);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'monthlyArchives');
    return [];
  }
};

export const createMonthlyArchive = async (archive: Omit<MonthlyArchive, 'id' | 'userId' | 'createdAt'>) => {
  try {
    const userId = getUserId();
    await addDoc(collection(db, 'monthlyArchives'), {
      ...archive,
      userId,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'monthlyArchives');
    throw error;
  }
};

// Aylık ciro hesaplama (sadece bu ayki satışlar - sadece ödenen miktar)
export const getCurrentMonthRevenue = (sales: Sale[]): number => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  
  return sales
    .filter(sale => {
      const saleDate = new Date(sale.createdAt);
      return saleDate.getMonth() === currentMonth && saleDate.getFullYear() === currentYear;
    })
    .reduce((sum, sale) => {
      // paidAmount varsa kullan, yoksa totalPrice - remainingDebt hesapla
      const paidAmount = sale.paidAmount ?? (safeNumber(sale.totalPrice) - safeNumber(sale.remainingDebt));
      return sum + paidAmount;
    }, 0);
};

// Aylık ödenmeyen borç hesaplama (sadece bu ayki satışlar)
export const getCurrentMonthUnpaidDebt = (sales: Sale[]): number => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  
  return sales
    .filter(sale => {
      const saleDate = new Date(sale.createdAt);
      return saleDate.getMonth() === currentMonth && 
             saleDate.getFullYear() === currentYear &&
             safeNumber(sale.remainingDebt) > 0; // Sadece borcu olanlar
    })
    .reduce((sum, sale) => sum + safeNumber(sale.remainingDebt), 0);
};

// Ay başı kontrolü ve arşivleme
export const checkAndArchiveMonth = async (
  sales: Sale[], 
  products: Product[]
): Promise<boolean> => {
  try {
    const userId = getUserId();
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
    
    // Bu ay için arşiv var mı kontrol et
    const archiveQuery = query(
      collection(db, 'monthlyArchives'),
      where('userId', '==', userId),
      where('month', '==', lastMonthStr)
    );
    
    const archiveSnapshot = await getDocs(archiveQuery);
    
    // Eğer geçen ay için arşiv yoksa oluştur
    if (archiveSnapshot.empty) {
      // Geçen ayki satışları filtrele
      const lastMonthSales = sales.filter(sale => {
        const saleDate = new Date(sale.createdAt);
        return saleDate.getMonth() === lastMonth.getMonth() && 
               saleDate.getFullYear() === lastMonth.getFullYear();
      });
      
      // Ciro = Sadece ödenen miktarlar
      const totalRevenue = lastMonthSales.reduce((sum, sale) => {
        const paidAmount = sale.paidAmount ?? (safeNumber(sale.totalPrice) - safeNumber(sale.remainingDebt));
        return sum + paidAmount;
      }, 0);
      // Borç = Ödenmeyen miktarlar
      const totalUnpaidDebt = lastMonthSales
        .filter(sale => safeNumber(sale.remainingDebt) > 0)
        .reduce((sum, sale) => sum + safeNumber(sale.remainingDebt), 0);
      const totalStockValue = products.reduce((sum, p) => sum + (safeNumber(p.stock) * safeNumber(p.purchasePrice)), 0);
      const lowStockCount = products.filter(p => safeNumber(p.stock) <= 5).length;
      
      await createMonthlyArchive({
        month: lastMonthStr,
        totalRevenue,
        totalUnpaidDebt,
        totalSales: lastMonthSales.length,
        totalProducts: products.length,
        totalStockValue,
        lowStockCount
      });
      
      return true; // Arşiv oluşturuldu
    }
    
    return false; // Arşiv zaten var
  } catch (error) {
    console.error('Aylık arşiv kontrolü hatası:', error);
    return false;
  }
};

// --- APPOINTMENTS ---
export const getAppointments = (callback: (appointments: Appointment[]) => void) => {
  const userId = getUserId();
  const q = query(
    collection(db, 'appointments'),
    where('userId', '==', userId),
    orderBy('appointmentDate', 'asc'),
    orderBy('appointmentTime', 'asc')
  );
  
  return onSnapshot(q, (snapshot) => {
    const appointments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
    callback(appointments);
  }, (error) => handleFirestoreError(error, OperationType.LIST, 'appointments'));
};

export const addAppointment = async (appointment: Omit<Appointment, 'id' | 'userId' | 'createdAt' | 'reminderSent'>) => {
  try {
    const userId = getUserId();
    const docRef = await addDoc(collection(db, 'appointments'), {
      ...appointment,
      userId,
      reminderSent: false,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'appointments');
    throw error;
  }
};

export const updateAppointment = async (appointmentId: string, updates: Partial<Appointment>) => {
  try {
    const appointmentRef = doc(db, 'appointments', appointmentId);
    await updateDoc(appointmentRef, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointmentId}`);
    throw error;
  }
};

export const deleteAppointment = async (appointmentId: string) => {
  try {
    await deleteDoc(doc(db, 'appointments', appointmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${appointmentId}`);
    throw error;
  }
};
