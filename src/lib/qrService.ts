import QRCode from 'qrcode';

export const generateQRCode = async (saleId: string): Promise<string> => {
  try {
    // HashRouter formatı (hem web hem Electron için)
    const qrData = `https://messem-system.web.app/#/view/${saleId}`;
    
    // QR kod oluştur (data URL olarak)
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    return qrCodeDataURL;
  } catch (error) {
    console.error('QR kod oluşturma hatası:', error);
    throw error;
  }
};

export const parseQRCode = (qrData: string): string | null => {
  try {
    // Web URL'den satış ID'sini çıkar
    if (qrData.includes('/view/')) {
      const parts = qrData.split('/view/');
      return parts[1] || null;
    }
    // Eski format için backward compatibility
    if (qrData.startsWith('MESSEM_SALE:')) {
      return qrData.replace('MESSEM_SALE:', '');
    }
    return null;
  } catch (error) {
    console.error('QR kod parse hatası:', error);
    return null;
  }
};