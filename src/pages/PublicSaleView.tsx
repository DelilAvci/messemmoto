import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  FileText, 
  Download, 
  Calendar, 
  User, 
  Car,
  Package,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Sale } from '../types';
import { formatCurrency } from '../lib/utils';
import html2pdf from 'html2pdf.js';
import messemLogo from '../assets/messem-logo.png';

export default function PublicSaleView() {
  const { saleId } = useParams<{ saleId: string }>();
  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    console.log('PublicSaleView: Component mounted');
    console.log('PublicSaleView: saleId from params:', saleId);
    console.log('PublicSaleView: Current URL:', window.location.href);
    
    const fetchSale = async () => {
      if (!saleId) {
        console.error('PublicSaleView: No saleId provided');
        setError('Geçersiz işlem ID\'si');
        setLoading(false);
        return;
      }

      console.log('PublicSaleView: Fetching sale with ID:', saleId);
      
      try {
        const saleRef = doc(db, 'sales', saleId);
        const saleSnap = await getDoc(saleRef);
        
        console.log('PublicSaleView: Firestore response exists:', saleSnap.exists());
        
        if (!saleSnap.exists()) {
          console.error('PublicSaleView: Sale not found in Firestore');
          setError('İşlem kaydı bulunamadı');
          setLoading(false);
          return;
        }
        
        const saleData = { id: saleSnap.id, ...saleSnap.data() } as Sale;
        console.log('PublicSaleView: Sale data loaded:', saleData);
        setSale(saleData);
      } catch (err) {
        console.error('PublicSaleView: Error fetching sale:', err);
        setError('İşlem bilgileri alınırken hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    fetchSale();
  }, [saleId]);

  const downloadPDF = async () => {
    if (!sale) return;

    try {
      // PDF için HTML içeriği oluştur
      const pdfContent = document.createElement('div');
      pdfContent.style.padding = '40px';
      pdfContent.style.fontFamily = 'Arial, sans-serif';
      pdfContent.style.color = '#333';
      pdfContent.style.lineHeight = '1.6';

      // Başlık
      pdfContent.innerHTML = `
        <div style="text-align: center; margin-bottom: 40px; border-bottom: 2px solid #2563eb; padding-bottom: 20px;">
          <h1 style="color: #2563eb; margin: 0; font-size: 28px;">MESSEM MOTOR</h1>
          <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Servis ve Satış Fişi</p>
        </div>

        <div style="margin-bottom: 30px;">
          <h2 style="color: #2563eb; font-size: 18px; margin-bottom: 15px;">İşlem Bilgileri</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; font-weight: bold; width: 30%;">Araç Plakası:</td>
              <td style="padding: 8px 0;">${sale.plate}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold;">Müşteri:</td>
              <td style="padding: 8px 0;">${sale.customerName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold;">Tarih:</td>
              <td style="padding: 8px 0;">${new Date(sale.createdAt).toLocaleDateString('tr-TR')}</td>
            </tr>
            ${sale.mileage ? `
            <tr>
              <td style="padding: 8px 0; font-weight: bold;">Kilometre:</td>
              <td style="padding: 8px 0;">${sale.mileage.toLocaleString('tr-TR')} km</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; font-weight: bold;">Yapılan İşlem:</td>
              <td style="padding: 8px 0;">${sale.operation}</td>
            </tr>
          </table>
        </div>

        <div style="margin-bottom: 30px;">
          <h2 style="color: #2563eb; font-size: 18px; margin-bottom: 15px;">Satılan Ürünler</h2>
          <table style="width: 100%; border-collapse: collapse; border: 1px solid #ddd;">
            <thead>
              <tr style="background-color: #f8f9fa;">
                <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Ürün Adı</th>
                <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Adet</th>
                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Birim Fiyat</th>
                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Toplam</th>
              </tr>
            </thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;">${item.productName}</td>
                  <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${item.quantity}</td>
                  <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${formatCurrency(item.price)}</td>
                  <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${formatCurrency(item.price * item.quantity)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div style="margin-top: 30px; padding: 20px; background-color: #f8f9fa; border-radius: 8px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 5px 0; text-align: right; font-size: 14px;">Ara Toplam:</td>
              <td style="padding: 5px 0; text-align: right; width: 120px; font-size: 14px;">${formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0))}</td>
            </tr>
            ${sale.discount > 0 ? `
            <tr>
              <td style="padding: 5px 0; text-align: right; color: #dc2626; font-size: 14px;">İndirim (-%${sale.discount}):</td>
              <td style="padding: 5px 0; text-align: right; color: #dc2626; font-size: 14px;">-${formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0) * (sale.discount / 100))}</td>
            </tr>
            ` : ''}
            ${sale.hasVat ? `
            <tr>
              <td style="padding: 5px 0; text-align: right; font-size: 14px;">KDV (%20):</td>
              <td style="padding: 5px 0; text-align: right; font-size: 14px;">${formatCurrency(sale.totalPrice * 0.2 / 1.2)}</td>
            </tr>
            ` : ''}
            <tr style="border-top: 2px solid #2563eb;">
              <td style="padding: 10px 0; text-align: right; font-weight: bold; font-size: 18px; color: #2563eb;">GENEL TOPLAM:</td>
              <td style="padding: 10px 0; text-align: right; font-weight: bold; font-size: 18px; color: #2563eb;">${formatCurrency(sale.totalPrice)}</td>
            </tr>
          </table>
        </div>

        <div style="margin-top: 40px; text-align: center; color: #666; font-size: 12px;">
          <p>Bu belge elektronik ortamda oluşturulmuştur.</p>
          <p>Messem Motor - ${new Date().getFullYear()}</p>
        </div>
      `;

      // PDF oluştur ve indir
      const options = {
        margin: 10,
        filename: `Messem_Fis_${sale.plate}_${new Date(sale.createdAt).toLocaleDateString('tr-TR').replace(/\./g, '-')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      await html2pdf().set(options).from(pdfContent).save();
    } catch (error) {
      console.error('PDF oluşturma hatası:', error);
      alert('PDF oluşturulurken hata oluştu.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-600">İşlem bilgileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Hata</h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <p className="text-sm text-slate-500">
            QR kod geçerli değil veya işlem kaydı bulunamadı.
          </p>
        </div>
      </div>
    );
  }

  if (!sale) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <img 
                src={messemLogo} 
                alt="Messem Motor" 
                className="h-20 w-auto object-contain"
              />
            </div>
            <p className="text-slate-600 mt-1">Servis ve Satış Fişi</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Success Header */}
          <div className="p-6 bg-green-50 border-b border-green-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={24} className="text-green-600" />
              <div>
                <h2 className="text-lg font-bold text-green-900">İşlem Detayları</h2>
                <p className="text-green-700 text-sm">Aşağıda işlem bilgilerinizi görüntüleyebilirsiniz</p>
              </div>
            </div>
          </div>

          <div className="p-8 space-y-8">
            {/* Customer Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Car size={20} className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-500">Araç Plakası</p>
                    <p className="text-xl font-bold text-slate-900 font-mono">{sale.plate}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <User size={20} className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-500">Müşteri</p>
                    <p className="text-xl font-bold text-slate-900">{sale.customerName}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar size={20} className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-500">İşlem Tarihi</p>
                    <p className="text-xl font-bold text-slate-900">
                      {new Date(sale.createdAt).toLocaleDateString('tr-TR')}
                    </p>
                  </div>
                </div>

                {sale.mileage && (
                  <div className="flex items-center gap-3">
                    <Package size={20} className="text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-500">Kilometre</p>
                      <p className="text-xl font-bold text-slate-900">{sale.mileage.toLocaleString('tr-TR')} km</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Package size={20} className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-500">Yapılan İşlem</p>
                    <p className="text-lg font-medium text-slate-900">{sale.operation}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText size={20} className="text-blue-600" />
                Satılan Ürünler
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-200 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-200 px-4 py-3 text-left font-medium text-slate-700">Ürün Adı</th>
                      <th className="border border-slate-200 px-4 py-3 text-center font-medium text-slate-700">Adet</th>
                      <th className="border border-slate-200 px-4 py-3 text-right font-medium text-slate-700">Birim Fiyat</th>
                      <th className="border border-slate-200 px-4 py-3 text-right font-medium text-slate-700">Toplam</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.items.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-50">
                        <td className="border border-slate-200 px-4 py-3 font-medium text-slate-900">{item.productName}</td>
                        <td className="border border-slate-200 px-4 py-3 text-center text-slate-700">{item.quantity}</td>
                        <td className="border border-slate-200 px-4 py-3 text-right text-slate-700">{formatCurrency(item.price)}</td>
                        <td className="border border-slate-200 px-4 py-3 text-right font-medium text-slate-900">{formatCurrency(item.price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="bg-slate-50 rounded-xl p-6 space-y-3">
              <div className="flex justify-between text-slate-600">
                <span>Ara Toplam</span>
                <span>{formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0))}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>İndirim (-%{sale.discount})</span>
                  <span>-{formatCurrency(sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0) * (sale.discount / 100))}</span>
                </div>
              )}
              {sale.hasVat && (
                <div className="flex justify-between text-slate-600">
                  <span>KDV (%20)</span>
                  <span>{formatCurrency(sale.totalPrice * 0.2 / 1.2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xl font-bold text-blue-600 pt-3 border-t border-slate-200">
                <span>GENEL TOPLAM</span>
                <span>{formatCurrency(sale.totalPrice)}</span>
              </div>
            </div>

            {/* Download Button */}
            <div className="text-center">
              <button
                onClick={downloadPDF}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg"
              >
                <Download size={20} />
                PDF İndir
              </button>
              <p className="text-sm text-slate-500 mt-2">
                Bu fişi PDF olarak indirebilirsiniz
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-slate-500 text-sm">
          <p>Bu belge elektronik ortamda oluşturulmuştur.</p>
          <p className="font-medium">Messem Motor - {new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  );
}