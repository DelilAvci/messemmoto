import { Capacitor } from '@capacitor/core';
import { registerPlugin } from '@capacitor/core';

export interface SmsPlugin {
  send(options: { numbers: string[]; text: string }): Promise<{ sent: boolean }>;
}

const Sms = registerPlugin<SmsPlugin>('Sms', {
  web: () => import('./sms-web').then(m => new m.SmsWeb()),
});

export class SmsService {
  /**
   * SMS gönderme izinlerini kontrol et
   */
  static async checkPermissions(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('Web platformunda SMS gönderilemez');
      return false;
    }

    try {
      // Android'de SMS izni otomatik olarak AndroidManifest.xml'den alınır
      return true;
    } catch (error) {
      console.error('SMS izni kontrolü hatası:', error);
      return false;
    }
  }

  /**
   * Tek bir kişiye SMS gönder
   * @param phoneNumber - Telefon numarası (örn: "05551234567")
   * @param message - SMS mesajı
   */
  static async sendSms(phoneNumber: string, message: string): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('Web platformunda SMS gönderilemez');
      throw new Error('SMS gönderme sadece mobil cihazlarda çalışır');
    }

    try {
      // Telefon numarasını temizle (boşluk, tire vb. kaldır)
      const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
      
      // Türkiye formatına çevir (+90 ekle)
      let formattedPhone = cleanPhone;
      if (cleanPhone.startsWith('0')) {
        formattedPhone = '+90' + cleanPhone.substring(1);
      } else if (!cleanPhone.startsWith('+')) {
        formattedPhone = '+90' + cleanPhone;
      }

      console.log(`SMS gönderiliyor: ${formattedPhone}`);
      console.log(`Mesaj: ${message}`);

      const result = await Sms.send({
        numbers: [formattedPhone],
        text: message,
      });

      console.log('SMS gönderim sonucu:', result);
      return result.sent;
    } catch (error) {
      console.error('SMS gönderme hatası:', error);
      throw error;
    }
  }

  /**
   * Birden fazla kişiye SMS gönder
   * @param phoneNumbers - Telefon numaraları dizisi
   * @param message - SMS mesajı
   */
  static async sendBulkSms(phoneNumbers: string[], message: string): Promise<number> {
    let successCount = 0;

    for (const phone of phoneNumbers) {
      const success = await this.sendSms(phone, message);
      if (success) {
        successCount++;
      }
      // SMS'ler arasında kısa bir bekleme (spam önleme)
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return successCount;
  }

  /**
   * Randevu hatırlatma SMS'i gönder
   * @param customerName - Müşteri adı
   * @param phoneNumber - Telefon numarası
   * @param appointmentDate - Randevu tarihi
   * @param appointmentTime - Randevu saati
   * @param service - Yapılacak işlem
   * @param hoursUntil - Kaç saat sonra
   */
  static async sendAppointmentReminder(
    customerName: string,
    phoneNumber: string,
    appointmentDate: string,
    appointmentTime: string,
    service: string,
    hoursUntil: number
  ): Promise<boolean> {
    const dateObj = new Date(appointmentDate);
    const formattedDate = dateObj.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const message = `Sayın ${customerName},

${formattedDate} tarihinde saat ${appointmentTime}'da randevunuz bulunmaktadır.

İşlem: ${service}

Randevunuza ${hoursUntil} saat kaldı. Lütfen zamanında gelmek için hazırlıklarınızı yapınız.

ME&SEM MOTOR`;

    return await this.sendSms(phoneNumber, message);
  }

  /**
   * Randevu onay SMS'i gönder
   * @param customerName - Müşteri adı
   * @param phoneNumber - Telefon numarası
   * @param appointmentDate - Randevu tarihi
   * @param appointmentTime - Randevu saati
   * @param service - Yapılacak işlem
   */
  static async sendAppointmentConfirmation(
    customerName: string,
    phoneNumber: string,
    appointmentDate: string,
    appointmentTime: string,
    service: string
  ): Promise<boolean> {
    const dateObj = new Date(appointmentDate);
    const formattedDate = dateObj.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const message = `Sayın ${customerName},

Randevunuz başarıyla oluşturulmuştur.

Tarih: ${formattedDate}
Saat: ${appointmentTime}
İşlem: ${service}

ME&SEM MOTOR`;

    return await this.sendSms(phoneNumber, message);
  }

  /**
   * Randevu iptal SMS'i gönder
   * @param customerName - Müşteri adı
   * @param phoneNumber - Telefon numarası
   * @param appointmentDate - Randevu tarihi
   * @param appointmentTime - Randevu saati
   */
  static async sendAppointmentCancellation(
    customerName: string,
    phoneNumber: string,
    appointmentDate: string,
    appointmentTime: string
  ): Promise<boolean> {
    const dateObj = new Date(appointmentDate);
    const formattedDate = dateObj.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const message = `Sayın ${customerName},

${formattedDate} tarihli saat ${appointmentTime}'daki randevunuz iptal edilmiştir.

Yeni randevu oluşturmak için bizimle iletişime geçebilirsiniz.

ME&SEM MOTOR`;

    return await this.sendSms(phoneNumber, message);
  }
}
