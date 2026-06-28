export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  stock: number;
  unitPrice: number;
  purchasePrice: number;
  categoryId: string;
}

export interface Movement {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  type: 'Giriş' | 'Çıkış' | 'Azaltıldı' | 'Arttırıldı';
  date: string;
}

export interface MaintenanceInfo {
  id: string;
  brand: string;
  model: string;
  engineType: string;
  oilFilterWithChange: number | null;
  oilFilterNoChange: number | null;
  recommendedOilType: string | null;
  oilChangePeriod: string | null;
  oilChangeKm: string | null;
  oilFilter: string | null;
  airFilter: string | null;
  fuelFilter: string | null;
  recommendedOilBrands: string | null;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Sale {
  id: string;
  plate: string;
  customerName: string;
  operation: string;
  items: SaleItem[];
  discount: number; // Percentage
  hasVat: boolean; // 20%
  totalPrice: number;
  paidAmount: number; // Ödenen miktar
  remainingDebt: number; // Kalan borç
  paymentStatus: 'paid' | 'partial' | 'unpaid'; // Ödeme durumu
  mileage?: number; // Kilometre
  createdAt: string;
  qrCode?: string; // QR kod data URL'i
}

export interface Note {
  id: string;
  title: string;
  content: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string; // Tamamlanma tarihi
  dueDate?: string; // Hedef tamamlanma tarihi (bildirim için)
  userId: string;
}

export interface UserSettings {
  id: string;
  userId: string;
  hiddenStats: { [key: string]: boolean }; // Hangi istatistikler gizli
  blurSales: boolean; // Son işlemler bulanık mı
  blurLowStock: boolean; // Kritik stok bulanık mı
  // SMS Tercihleri
  sendAppointmentSms: boolean; // Randevu onay SMS'i gönder
  sendReminderNotification: boolean; // Hatırlatma bildirimi gönder
  defaultReminderHours?: number; // Varsayilan randevu hatirlatma suresi
  updatedAt: string;
}

export interface MonthlyArchive {
  id: string;
  userId: string;
  month: string; // Format: "2026-05" (YYYY-MM)
  totalRevenue: number; // Toplam ciro
  totalUnpaidDebt: number; // Ödenmeyen borç tutarı
  totalSales: number; // Toplam satış sayısı
  totalProducts: number; // Toplam ürün sayısı
  totalStockValue: number; // Stok değeri
  lowStockCount: number; // Kritik stok sayısı
  createdAt: string;
}

export interface Appointment {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  plate: string;
  appointmentDate: string; // ISO date string
  appointmentTime: string; // Format: "14:30"
  service: string; // Yapılacak işlem
  notes?: string; // Ek notlar
  reminderHours: number; // Kaç saat önce hatırlatma (1, 2, 3, 6, 12, 24)
  reminderSent: boolean; // Hatırlatma gönderildi mi
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}
