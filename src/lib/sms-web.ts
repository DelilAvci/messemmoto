import { WebPlugin } from '@capacitor/core';
import type { SmsPlugin } from './smsService';

export class SmsWeb extends WebPlugin implements SmsPlugin {
  async send(options: { numbers: string[]; text: string }): Promise<{ sent: boolean }> {
    console.log('SMS Web - Bu özellik sadece mobil cihazlarda çalışır');
    console.log('Gönderilecek numara:', options.numbers);
    console.log('Mesaj:', options.text);
    
    // Web'de çalışmaz, sadece log
    return { sent: false };
  }
}
