import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, AlertCircle, CheckCircle2, QrCode } from 'lucide-react';
import QrScanner from 'qr-scanner';
import { getSaleById } from '../lib/services';
import { parseQRCode } from '../lib/qrService';
import { Sale } from '../types';
import { formatCurrency } from '../lib/utils';

export default function QRScannerPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);

  const startScanning = async () => {
    if (!videoRef.current) return;
    
    try {
      setError('');
      setIsScanning(true);
      
      scannerRef.current = new QrScanner(
        videoRef.current,
        async (result) => {
          console.log('QR kod okundu:', result.data);
          
          // QR koddan satış ID'sini çıkar
          const saleId = parseQRCode(result.data);
          if (!saleId) {
            setError('Geçersiz QR kod! Bu bir Messem satış QR kodu değil.');
            return;
          }
          
          // Taramayı durdur
          stopScanning();
          setLoading(true);
          
          try {
            // Satış bilgilerini getir
            const saleData = await getSaleById(saleId);
            if (saleData) {
              setSale(saleData);
            } else {
              setError('Satış kaydı bulunamadı!');
            }
          } catch (err) {
            console.error('Satış getirme hatası:', err);
            setError('Satış bilgileri alınırken hata oluştu.');
          } finally {
            setLoading(false);
          }
        },
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
        }
      );
      
      await scannerRef.current.start();
    } catch (err) {
      console.error('Kamera başlatma hatası:', err);
      setError('Kamera erişimi reddedildi veya kamera bulunamadı.');
      setIsScanning(false);
    }
  };

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.stop();
      scannerRef.current.destroy();
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  const resetScanner = () => {
    setSale(null);
    setError('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 border-l-4 border-blue-600 pl-4">
          QR Kod Tarayıcı
        </h2>
        <p className="text-slate-500 mt-1">Satış QR kodunu tarayarak işlem detaylarını görüntüleyin.</p>
      </div>

      {/* Scanner Section */}
      {!sale && (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="p-6 space-y-4">
            {!isScanning ? (
              <div className="text-center space-y-4">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <QrCode size={40} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">QR Kod Tarama</h3>
                  <p className="text-slate-500 text-sm">Satış QR kodunu taramak için kamerayı başlatın</p>
                </div>
                <button
                  onClick={startScanning}
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
                >
                  <Camera size={20} />
                  Kamerayı Başlat
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">QR Kod Taranıyor...</h3>
                  <button
                    onClick={stopScanning}
                    className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>
                
                <div className="relative bg-black rounded-xl overflow-hidden">
                  <video
                    ref={videoRef}
                    className="w-full h-64 object-cover"
                    playsInline
                  />
                  {loading && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                      <div className="text-white text-center">
                        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full mx-auto mb-2"></div>
                        <p>Satış bilgileri yükleniyor...</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <p className="text-sm text-slate-500 text-center">
                  QR kodu kamera görüş alanına getirin
                </p>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                <AlertCircle size={20} className="text-red-500 flex-shrink-0" />
                <div>
                  <p className="text-red-700 font-medium">Hata</p>
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sale Details */}
      {sale && (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="p-6 bg-green-50 border-b border-green-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={24} className="text-green-600" />
              <div>
                <h3 className="text-lg font-bold text-green-900">Satış Kaydı Bulundu</h3>
                <p className="text-green-700 text-sm">İşlem detayları aşağıda görüntüleniyor</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Customer Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Araç Plakası</label>
                <p className="text-lg font-mono font-bold text-slate-900">{sale.plate}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Müşteri</label>
                <p className="text-lg font-bold text-slate-900">{sale.customerName}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Tarih</label>
                <p className="text-lg font-bold text-slate-900">
                  {new Date(sale.createdAt).toLocaleDateString('tr-TR')}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Yapılan İşlem</label>
              <p className="text-lg text-slate-900">{sale.operation}</p>
            </div>

            {/* Items */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-700">Satılan Ürünler</h4>
              <div className="space-y-2">
                {sale.items.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-bold text-slate-900">{item.productName}</p>
                      <p className="text-sm text-slate-500">Birim Fiyat: {formatCurrency(item.price)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">x{item.quantity}</p>
                      <p className="text-sm text-slate-500">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="space-y-2 p-4 bg-slate-50 rounded-xl">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Ara Toplam</span>
                <span>{formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0))}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-sm text-red-600">
                  <span>İndirim (-%{sale.discount})</span>
                  <span>-{formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0) * (sale.discount / 100))}</span>
                </div>
              )}
              {sale.hasVat && (
                <div className="flex justify-between text-sm text-slate-600">
                  <span>KDV (%20)</span>
                  <span>{formatCurrency(sale.totalPrice * 0.2 / 1.2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>TOPLAM</span>
                <span>{formatCurrency(sale.totalPrice)}</span>
              </div>
            </div>

            {/* QR Code Display */}
            {sale.qrCode && (
              <div className="text-center space-y-3">
                <h4 className="text-sm font-bold text-slate-700">İşlem QR Kodu</h4>
                <div className="inline-block p-4 bg-white border-2 border-slate-200 rounded-xl">
                  <img src={sale.qrCode} alt="QR Kod" className="w-32 h-32" />
                </div>
                <p className="text-xs text-slate-500">Bu QR kodu müşteriyle paylaşabilirsiniz</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={resetScanner}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                Yeni QR Kod Tara
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}