import emailjs from '@emailjs/browser';

// EmailJS Configuration
const EMAILJS_SERVICE_ID = 'service_kn55d8a';
const EMAILJS_TEMPLATE_ID = 'template_0dyb82l';
const EMAILJS_PUBLIC_KEY = '-ZUeSRx5AaUpPPX5w';

// Initialize EmailJS
emailjs.init(EMAILJS_PUBLIC_KEY);

export async function sendRegistrationEmail(
  email: string,
  username: string,
  password: string
) {
  try {
    console.log('Email gönderiliyor...', { email, username });
    
    const templateParams = {
      to_email: 'iicloser@hotmail.com',
      user_email: email,
      username: username,
      password: password,
      registration_date: new Date().toLocaleString('tr-TR')
    };

    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      EMAILJS_PUBLIC_KEY
    );

    console.log('✅ Kayıt bildirimi gönderildi:', response);
    return response;
  } catch (error) {
    console.error('❌ Email gönderme hatası:', error);
    // Email gönderilemese bile kayıt işlemi devam etsin
    throw error; // Hatayı görmek için
  }
}
