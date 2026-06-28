import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export class NotificationService {
  private static initialized = false;

  /**
   * Bildirim izinlerini kontrol et ve iste
   */
  static async initialize() {
    if (!Capacitor.isNativePlatform()) {
      console.log('Web platformunda bildirimler desteklenmiyor');
      return false;
    }

    if (this.initialized) return true;

    try {
      // İzin durumunu kontrol et
      const permission = await LocalNotifications.checkPermissions();
      
      if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale') {
        // İzin iste
        const result = await LocalNotifications.requestPermissions();
        if (result.display !== 'granted') {
          console.warn('Bildirim izni reddedildi');
          return false;
        }
      } else if (permission.display !== 'granted') {
        console.warn('Bildirim izni yok');
        return false;
      }

      this.initialized = true;
      console.log('Bildirim servisi başlatıldı');
      return true;
    } catch (error) {
      console.error('Bildirim servisi başlatılamadı:', error);
      return false;
    }
  }

  /**
   * Belirli bir tarih için bildirim zamanla
   * @param id - Benzersiz bildirim ID'si
   * @param title - Bildirim başlığı
   * @param body - Bildirim içeriği
   * @param scheduleDate - Bildirimin gösterileceği tarih
   * @param appointmentId - Randevu ID'si (opsiyonel)
   */
  static async scheduleNotification(
    id: number,
    title: string,
    body: string,
    scheduleDate: Date,
    appointmentId?: string
  ) {
    if (!Capacitor.isNativePlatform()) {
      console.log('Web platformunda zamanlanmış bildirimler desteklenmiyor');
      return false;
    }

    try {
      await this.initialize();

      // Geçmiş tarih kontrolü
      if (scheduleDate.getTime() <= Date.now()) {
        console.warn('Geçmiş tarih için bildirim zamanlanamaz');
        return false;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title,
            body,
            schedule: {
              at: scheduleDate,
              allowWhileIdle: true, // Uygulama kapalıyken bile çalışsın
            },
            sound: 'default',
            smallIcon: 'ic_stat_icon_config_sample',
            iconColor: '#9333EA', // Purple-600
            extra: {
              noteId: id.toString(),
              appointmentId: appointmentId || ''
            }
          }
        ]
      });

      console.log(`Bildirim zamanlandı: ${title} - ${scheduleDate.toLocaleString('tr-TR')}`);
      return true;
    } catch (error) {
      console.error('Bildirim zamanlanamadı:', error);
      return false;
    }
  }

  /**
   * Bildirimi iptal et
   * @param id - İptal edilecek bildirim ID'si
   */
  static async cancelNotification(id: number) {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await LocalNotifications.cancel({
        notifications: [{ id }]
      });
      console.log(`Bildirim iptal edildi: ${id}`);
    } catch (error) {
      console.error('Bildirim iptal edilemedi:', error);
    }
  }

  /**
   * Tüm zamanlanmış bildirimleri iptal et
   */
  static async cancelAllNotifications() {
    if (!Capacitor.isNativePlatform()) return;

    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications
        });
        console.log(`${pending.notifications.length} bildirim iptal edildi`);
      }
    } catch (error) {
      console.error('Bildirimler iptal edilemedi:', error);
    }
  }

  /**
   * Zamanlanmış bildirimleri listele
   */
  static async getPendingNotifications() {
    if (!Capacitor.isNativePlatform()) return [];

    try {
      const result = await LocalNotifications.getPending();
      return result.notifications;
    } catch (error) {
      console.error('Zamanlanmış bildirimler alınamadı:', error);
      return [];
    }
  }

  /**
   * Not ID'sinden bildirim ID'si oluştur
   * Firestore ID'lerini sayıya çevirmek için hash fonksiyonu
   */
  static generateNotificationId(noteId: string): number {
    let hash = 0;
    for (let i = 0; i < noteId.length; i++) {
      const char = noteId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32-bit integer'a çevir
    }
    return Math.abs(hash);
  }
}

/**
 * Randevu için bildirim zamanla
 * @param appointment - Randevu bilgileri
 */
export async function scheduleAppointmentNotification(appointment: {
  id: string;
  customerName: string;
  customerPhone: string;
  appointmentDate: string;
  appointmentTime: string;
  reminderHours: number;
  service: string;
}) {
  try {
    // Randevu tarih ve saatini birleştir
    const [hours, minutes] = appointment.appointmentTime.split(':');
    const appointmentDateTime = new Date(appointment.appointmentDate);
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // Hatırlatma zamanını hesapla
    const reminderTime = new Date(appointmentDateTime.getTime() - (appointment.reminderHours * 60 * 60 * 1000));

    // Geçmiş tarih kontrolü
    if (reminderTime.getTime() <= Date.now()) {
      console.warn('Randevu hatırlatma zamanı geçmişte, bildirim zamanlanmadı');
      return false;
    }

    const notificationId = NotificationService.generateNotificationId(`apt-${appointment.id}`);
    
    // Telefon bildirimi zamanla
    await NotificationService.scheduleNotification(
      notificationId,
      `Randevu Hatırlatması - ${appointment.customerName}`,
      `${appointment.reminderHours} saat sonra randevunuz var: ${appointment.service}`,
      reminderTime,
      appointment.id // Appointment ID'sini gönder
    );

    // SMS gönderme zamanını hesapla ve zamanla
    // Not: Gerçek zamanlı SMS göndermek için bir background service gerekir
    // Şimdilik sadece bildirim zamanlanıyor
    // SMS göndermek için ayrı bir sistem kurulmalı (Firebase Functions veya background service)

    return true;
  } catch (error) {
    console.error('Randevu bildirimi zamanlanamadı:', error);
    return false;
  }
}

/**
 * Randevu bildirimini iptal et
 * @param appointmentId - Randevu ID'si
 */
export async function cancelAppointmentNotification(appointmentId: string) {
  try {
    const notificationId = NotificationService.generateNotificationId(`apt-${appointmentId}`);
    await NotificationService.cancelNotification(notificationId);
  } catch (error) {
    console.error('Randevu bildirimi iptal edilemedi:', error);
  }
}
