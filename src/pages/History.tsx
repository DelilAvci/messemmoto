import React, { useState, useEffect } from 'react';
import { 
  History as HistoryIcon,
  Search,
  Download,
  Calendar,
  ChevronRight,
  X,
  FileText,
  Share2,
  Copy,
  Edit,
  Save,
  Plus,
  Trash2,
  ShoppingCart
} from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getSales } from '../lib/services';
import { Sale } from '../types';
import { formatCurrency, formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import html2pdf from 'html2pdf.js';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export default function History() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);

  const showSuccessToast = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  useEffect(() => {
    const unsub = getSales(setSales);
    return () => unsub();
  }, []);

  // URL'den gelen saleId'yi kontrol et ve düzenleme modalını aç
  useEffect(() => {
    const saleId = searchParams.get('saleId');
    if (saleId && sales.length > 0) {
      const sale = sales.find(s => s.id === saleId);
      if (sale) {
        setEditingSale(sale); // Düzenleme modunda aç
        // URL parametresini temizle
        setSearchParams({});
      }
    }
  }, [searchParams, sales, setSearchParams]);

  const filtered = sales.filter(s => 
    s.customerName.toLowerCase().includes(search.toLowerCase()) ||
    s.plate.toLowerCase().includes(search.toLowerCase()) ||
    s.operation.toLowerCase().includes(search.toLowerCase())
  );

  const exportToPDF = async () => {
    try {
      // HTML encode karakterlerini düzelt
      const escapeHtml = (text: string) => {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
      };
      
      // Toplam tutar hesapla
      const totalAmount = filtered.reduce((sum, sale) => sum + sale.totalPrice, 0);
      
      // PDF için HTML içeriği oluştur
      const pdfContent = document.createElement('div');
      pdfContent.style.padding = '40px';
      pdfContent.style.fontFamily = 'Arial, sans-serif';
      pdfContent.style.backgroundColor = 'white';
      
      // Tablo satırlarını oluştur
      const tableRows = filtered.map((sale, index) => {
        const row = document.createElement('tr');
        row.style.backgroundColor = index % 2 === 0 ? '#f8fafc' : 'white';
        
        row.innerHTML = `
          <td style="padding: 10px; font-size: 11px; color: #475569; border: 1px solid #e2e8f0;">${escapeHtml(formatDate(sale.createdAt))}</td>
          <td style="padding: 10px; font-size: 11px; color: #0f172a; font-weight: bold; border: 1px solid #e2e8f0;">${escapeHtml(sale.plate)}</td>
          <td style="padding: 10px; font-size: 11px; color: #475569; border: 1px solid #e2e8f0;">${escapeHtml(sale.customerName)}</td>
          <td style="padding: 10px; font-size: 11px; color: #475569; border: 1px solid #e2e8f0;">${escapeHtml(sale.operation)}</td>
          <td style="padding: 10px; font-size: 11px; color: #0f172a; font-weight: bold; text-align: right; border: 1px solid #e2e8f0;">${escapeHtml(formatCurrency(sale.totalPrice))}</td>
        `;
        return row.outerHTML;
      }).join('');
      
      pdfContent.innerHTML = `
        <div style="margin-bottom: 30px;">
          <h1 style="color: #1e293b; font-size: 28px; font-weight: bold; margin: 0 0 10px 0;">Geçmiş İşlemler Raporu</h1>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0;">Rapor Tarihi: ${escapeHtml(new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }))}</p>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0;">Toplam İşlem Sayısı: ${filtered.length}</p>
          <hr style="border: none; border-top: 2px solid #e2e8f0; margin: 20px 0;" />
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="background-color: #2563eb;">
              <th style="padding: 12px; text-align: left; color: white; font-size: 12px; font-weight: bold; border: 1px solid #1e40af;">Tarih</th>
              <th style="padding: 12px; text-align: left; color: white; font-size: 12px; font-weight: bold; border: 1px solid #1e40af;">Plaka</th>
              <th style="padding: 12px; text-align: left; color: white; font-size: 12px; font-weight: bold; border: 1px solid #1e40af;">Müşteri</th>
              <th style="padding: 12px; text-align: left; color: white; font-size: 12px; font-weight: bold; border: 1px solid #1e40af;">İşlem</th>
              <th style="padding: 12px; text-align: right; color: white; font-size: 12px; font-weight: bold; border: 1px solid #1e40af;">Tutar</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        
        <div style="background-color: #2563eb; padding: 15px 20px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <span style="color: white; font-size: 16px; font-weight: bold;">TOPLAM CİRO:</span>
          <span style="color: white; font-size: 18px; font-weight: bold;">${escapeHtml(formatCurrency(totalAmount))}</span>
        </div>
        
        <div style="margin-top: 40px; text-align: center;">
          <p style="color: #94a3b8; font-size: 11px;">Messem Yönetim Sistemi</p>
        </div>
      `;
      
      const fileName = `Gecmis-Islemler-${new Date().toLocaleDateString('tr-TR').replace(/\./g, '-')}.pdf`;
      
      // Mobil cihazda mı kontrol et
      if (Capacitor.isNativePlatform()) {
        // Mobil için: PDF oluştur ve paylaş
        const opt = {
          margin: 10,
          filename: fileName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        
        // PDF'i blob olarak oluştur
        const pdfBlob = await html2pdf().set(opt).from(pdfContent).output('blob');
        
        // Blob'u base64'e çevir
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob);
        reader.onloadend = async () => {
          const base64data = reader.result as string;
          const base64 = base64data.split(',')[1];
          
          try {
            // Dosyayı kaydet
            const savedFile = await Filesystem.writeFile({
              path: fileName,
              data: base64,
              directory: Directory.Cache
            });
            
            // Dosyayı paylaş
            await Share.share({
              title: 'Geçmiş İşlemler Raporu',
              text: 'PDF Raporu',
              url: savedFile.uri,
              dialogTitle: 'PDF Raporunu Paylaş'
            });
          } catch (error) {
            console.error('Mobil PDF hatası:', error);
            showSuccessToast('PDF oluşturulamadı. Lütfen tekrar deneyin.');
          }
        };
      } else {
        // Web/Desktop için: Normal indirme
        const opt = {
          margin: 10,
          filename: fileName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        
        html2pdf().set(opt).from(pdfContent).save();
      }
    } catch (error) {
      console.error('PDF oluşturma hatası:', error);
      showSuccessToast('PDF oluşturulamadı. Lütfen tekrar deneyin.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 border-l-4 border-slate-800 pl-4">Geçmiş İşlemler</h2>
          <p className="text-slate-500 mt-1">Yapılan tüm satış ve servis kayıtları.</p>
        </div>
        <button 
          onClick={exportToPDF}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors shadow-md"
        >
          <FileText size={16} />
          PDF İndir
        </button>
      </div>

      <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Plaka veya müşteri ismi ile ara..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-all"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tarih</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Araç / Müşteri</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">İşlem</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Tutar</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Detay</th>
              </tr>
            </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((sale) => (
              <tr key={sale.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={14} className="text-slate-300" />
                    {formatDate(sale.createdAt)}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm font-black text-slate-900">{sale.plate}</p>
                  <p className="text-xs text-slate-400">{sale.customerName}</p>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-medium bg-slate-100 px-2 py-1 rounded text-slate-600">{sale.operation}</span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-bold text-slate-900">{formatCurrency(sale.totalPrice)}</span>
                    {sale.paymentStatus === 'partial' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSaleToDelete(sale);
                          setShowDeleteConfirm(true);
                        }}
                        className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-700 px-2 py-0.5 rounded-full font-bold transition-colors cursor-pointer"
                        title="Borcu silmek için tıklayın"
                      >
                        Borç: {formatCurrency(sale.remainingDebt)}
                      </button>
                    )}
                    {sale.paymentStatus === 'unpaid' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSaleToDelete(sale);
                          setShowDeleteConfirm(true);
                        }}
                        className="text-xs bg-rose-100 hover:bg-rose-200 text-rose-700 px-2 py-0.5 rounded-full font-bold transition-colors cursor-pointer"
                        title="Borcu silmek için tıklayın"
                      >
                        Ödenmedi
                      </button>
                    )}
                    {sale.paymentStatus === 'paid' && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                        Ödendi
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <button 
                      onClick={() => setEditingSale(sale)}
                      className="p-2 text-slate-400 hover:text-amber-600 transition-colors"
                      title="Düzenle"
                    >
                      <Edit size={18} />
                    </button>
                    <button 
                      onClick={() => setSelectedSale(sale)}
                      className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                      title="Detay"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <button 
                      onClick={() => navigate(`/sales?plate=${encodeURIComponent(sale.plate)}&customer=${encodeURIComponent(sale.customerName)}`)}
                      className="p-2 text-slate-400 hover:text-green-600 transition-colors"
                      title="Satış Yap"
                    >
                      <ShoppingCart size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">Kayıt bulunamadı.</td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedSale && (
          <SaleDetailModal sale={selectedSale} onClose={() => setSelectedSale(null)} showToast={showSuccessToast} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editingSale && (
          <EditSaleModal sale={editingSale} onClose={() => setEditingSale(null)} showToast={showSuccessToast} />
        )}
      </AnimatePresence>

      {/* Delete Debt Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && saleToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowDeleteConfirm(false)} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-md overflow-hidden"
            >
              <div className="p-6 bg-rose-600 text-white">
                <h3 className="text-xl font-bold">Borcu Sil</h3>
                <p className="text-rose-100 text-sm mt-1">Bu işlem geri alınamaz</p>
              </div>
              
              <div className="p-6 space-y-4">
                <p className="text-slate-700">
                  <span className="font-bold">{saleToDelete.plate}</span> plakalı araç için <span className="font-bold text-rose-600">{formatCurrency(saleToDelete.paymentStatus === 'unpaid' ? saleToDelete.totalPrice : saleToDelete.remainingDebt)}</span> tutarındaki borcu silmek istediğinize emin misiniz?
                </p>
                <p className="text-sm text-slate-500">
                  Borç silindiğinde işlem "Tam Ödendi" olarak işaretlenecektir.
                </p>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setSaleToDelete(null);
                  }}
                  className="flex-1 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300 transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={async () => {
                    try {
                      const { doc, updateDoc } = await import('firebase/firestore');
                      const { db } = await import('../lib/firebase');
                      const saleRef = doc(db, 'sales', saleToDelete.id!);
                      await updateDoc(saleRef, {
                        paidAmount: saleToDelete.totalPrice,
                        remainingDebt: 0,
                        paymentStatus: 'paid',
                        updatedAt: new Date().toISOString()
                      });
                      setShowDeleteConfirm(false);
                      setSaleToDelete(null);
                      showSuccessToast('Borç başarıyla silindi!');
                    } catch (error) {
                      console.error('Borç silme hatası:', error);
                      showSuccessToast('Borç silinemedi!');
                    }
                  }}
                  className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-colors"
                >
                  Borcu Sil
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-[200] bg-green-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3"
          >
            <FileText size={24} />
            <div>
              <p className="font-bold">{toastMessage}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SaleDetailModal({ sale, onClose, showToast }: { sale: Sale, onClose: () => void, showToast: (msg: string) => void }) {
  const shareQRCode = async () => {
    // HashRouter formatı (hem web hem Electron için)
    const shareUrl = `https://messem-system.web.app/#/view/${sale.id}`;
    
    if (Capacitor.isNativePlatform()) {
      // Mobile - Capacitor Share
      try {
        await Share.share({
          title: 'Messem Motor - İşlem Fişi',
          text: `${sale.customerName} - ${sale.plate} plakalı araç için yapılan işlem detayları`,
          url: shareUrl,
        });
      } catch (error) {
        console.error('Paylaşım hatası:', error);
      }
    } else {
      // Web - Clipboard API
      try {
        await navigator.clipboard.writeText(shareUrl);
        onClose();
        showToast('Link kopyalandı! Müşterinizle paylaşabilirsiniz.');
      } catch (error) {
        console.error('Kopyalama hatası:', error);
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        onClose();
        showToast('Link kopyalandı! Müşterinizle paylaşabilirsiniz.');
      }
    }
  };
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl relative w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">{sale.plate}</h3>
            <p className="text-xs text-blue-400 font-medium">İşlem Detayları</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-300"><X size={24} /></button>
        </div>

        <div className="p-8 overflow-y-auto space-y-8">
          <div className="grid grid-cols-2 gap-8 text-sm">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Müşteri</p>
              <p className="font-bold text-slate-800">{sale.customerName}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tarih</p>
              <p className="font-bold text-slate-800">{formatDate(sale.createdAt)}</p>
            </div>
            {sale.mileage && (
              <div className="col-span-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Kilometre</p>
                <p className="font-bold text-slate-800 text-lg">{sale.mileage.toLocaleString('tr-TR')} km</p>
              </div>
            )}
            <div className="col-span-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Yapılan İşlem</p>
              <p className="p-3 bg-slate-50 rounded-lg border border-slate-100 font-medium text-slate-700 italic">"{sale.operation}"</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">İşlem Kalemleri</p>
            <div className="space-y-2">
              {sale.items.map((item, i) => (
                <div key={i} className="flex justify-between items-center text-sm">
                  <span className="font-medium text-slate-600">{item.productName} <span className="text-xs text-slate-300">x{item.quantity}</span></span>
                  <span className="font-bold text-slate-800">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>İndirim</span>
              <span>%{sale.discount}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-400">
              <span>KDV</span>
              <span>{sale.hasVat ? '%20' : 'Uygulanmadı'}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-sm font-black text-slate-400 uppercase">Genel Toplam</span>
              <span className="text-2xl font-black text-blue-600">{formatCurrency(sale.totalPrice)}</span>
            </div>
            
            {/* Payment Status */}
            <div className={cn(
              "p-4 rounded-xl border-2 mt-4",
              sale.paymentStatus === 'paid' ? "bg-green-50 border-green-200" :
              sale.paymentStatus === 'partial' ? "bg-amber-50 border-amber-200" :
              "bg-rose-50 border-rose-200"
            )}>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-700">Ödenen:</span>
                  <span className="font-bold text-green-700">{formatCurrency(sale.paidAmount || 0)}</span>
                </div>
                {sale.remainingDebt > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-slate-700">Kalan Borç:</span>
                    <span className="font-bold text-rose-700">{formatCurrency(sale.remainingDebt)}</span>
                  </div>
                )}
                <div className={cn(
                  "text-center py-2 rounded-lg font-bold text-sm",
                  sale.paymentStatus === 'paid' ? "bg-green-200 text-green-800" :
                  sale.paymentStatus === 'partial' ? "bg-amber-200 text-amber-800" :
                  "bg-rose-200 text-rose-800"
                )}>
                  {sale.paymentStatus === 'paid' ? '✓ TAM ÖDENDİ' :
                   sale.paymentStatus === 'partial' ? '⚠ KISMİ ÖDEME' :
                   '✗ ÖDENMEDİ'}
                </div>
              </div>
            </div>
          </div>

          {/* QR Code Section */}
          {sale.qrCode && (
            <div className="pt-6 border-t border-slate-100 text-center space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">İşlem QR Kodu</p>
              <div className="inline-block p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <img src={sale.qrCode} alt="QR Kod" className="w-24 h-24" />
              </div>
              <p className="text-xs text-slate-500">Bu QR kodu müşteriyle paylaşabilirsiniz</p>
              
              {/* Share Button */}
              <div className="flex gap-2 justify-center">
                <button
                  onClick={shareQRCode}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  <Share2 size={16} />
                  Müşteriyle Paylaş
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function EditSaleModal({ sale, onClose, showToast }: { sale: Sale, onClose: () => void, showToast: (msg: string) => void }) {
  const [plate, setPlate] = useState(sale.plate);
  const [customerName, setCustomerName] = useState(sale.customerName);
  const [operation, setOperation] = useState(sale.operation);
  const [items, setItems] = useState(sale.items);
  const [discount, setDiscount] = useState(sale.discount);
  const [hasVat, setHasVat] = useState(sale.hasVat);
  const [paymentType, setPaymentType] = useState<'full' | 'partial' | 'unpaid'>(
    sale.paymentStatus === 'paid' ? 'full' : 
    sale.paymentStatus === 'unpaid' ? 'unpaid' : 
    'partial'
  );
  const [paidAmount, setPaidAmount] = useState(String(sale.paidAmount || 0));
  const [loading, setLoading] = useState(false);

  // Manuel ürün ekleme state'leri
  const [manualName, setManualName] = useState('');
  const [manualPrice, setManualPrice] = useState('');

  const updateQuantity = (index: number, delta: number) => {
    setItems(items.map((item, i) => 
      i === index ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
    ));
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const addManualItem = () => {
    if (!manualName || !manualPrice) return;
    const price = Number(manualPrice);
    if (isNaN(price) || price <= 0) return;

    const uniqueId = `custom-${Date.now()}`;
    setItems([...items, {
      productId: uniqueId,
      productName: manualName,
      quantity: 1,
      price: price
    }]);
    setManualName('');
    setManualPrice('');
  };

  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = subtotal * (discount / 100);
  const beforeVat = subtotal - discountAmount;
  const vatAmount = hasVat ? beforeVat * 0.20 : 0;
  const total = beforeVat + vatAmount;

  const paid = paymentType === 'full' ? total : 
               paymentType === 'unpaid' ? 0 : 
               Number(paidAmount) || 0;
  const remaining = total - paid;
  const status: 'paid' | 'partial' | 'unpaid' = 
    paid >= total ? 'paid' : 
    paid > 0 ? 'partial' : 
    'unpaid';

  const handleSave = async () => {
    if (items.length === 0) {
      showToast('En az bir ürün olmalıdır!');
      return;
    }

    setLoading(true);
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../lib/firebase');
      
      const saleRef = doc(db, 'sales', sale.id!);
      await updateDoc(saleRef, {
        plate,
        customerName,
        operation,
        items,
        discount,
        hasVat,
        totalPrice: total,
        paidAmount: paid,
        remainingDebt: remaining,
        paymentStatus: status,
        updatedAt: new Date().toISOString()
      });
      
      onClose();
      showToast('İşlem başarıyla güncellendi!');
    } catch (error) {
      console.error('Güncelleme hatası:', error);
      showToast('Güncelleme başarısız oldu!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl relative w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-6 bg-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Edit size={24} />
            <div>
              <h3 className="text-xl font-bold">İşlemi Düzenle</h3>
              <p className="text-xs text-amber-100 font-medium">{sale.plate}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-amber-700 rounded-lg transition-colors"><X size={24} /></button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Customer Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Araç Plakası</label>
              <input 
                value={plate}
                onChange={e => setPlate(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Müşteri Adı</label>
              <input 
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Yapılan İşlem</label>
              <input 
                value={operation}
                onChange={e => setOperation(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
          </div>

          {/* Items */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">Ürünler</label>
            
            {/* Manuel Ürün Ekleme */}
            <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl space-y-3 mb-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-blue-700 uppercase tracking-widest">Manuel Ürün / Hizmet Ekle</h4>
                <button 
                  type="button" 
                  onClick={addManualItem}
                  className="md:hidden w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors active:scale-95 flex-shrink-0"
                  title="Ekle"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="flex gap-2">
                <input 
                  placeholder="Ürün Adı" 
                  value={manualName}
                  onChange={e => setManualName(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                />
                <input 
                  type="number" 
                  placeholder="Fiyat" 
                  value={manualPrice}
                  onChange={e => setManualPrice(e.target.value)}
                  className="w-20 sm:w-24 px-2 sm:px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                />
                <button 
                  type="button" 
                  onClick={addManualItem}
                  className="hidden md:flex w-10 h-10 items-center justify-center bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors active:scale-95 flex-shrink-0"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-800">{item.productName}</p>
                    <p className="text-xs text-slate-500">{formatCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-white rounded-md border border-slate-200">
                      <button 
                        onClick={() => updateQuantity(index, -1)}
                        className="px-2 py-1 hover:text-amber-600 text-sm font-bold"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(index, 1)}
                        className="px-2 py-1 hover:text-amber-600 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                    <button 
                      onClick={() => removeItem(index)}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discount & VAT */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">İndirim</label>
              <select 
                value={discount}
                onChange={e => setDiscount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              >
                <option value={0}>İndirim Yok</option>
                <option value={5}>%5</option>
                <option value={10}>%10</option>
                <option value={15}>%15</option>
                <option value={20}>%20</option>
                <option value={25}>%25</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={hasVat}
                  onChange={e => setHasVat(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-sm font-medium text-slate-700">%20 KDV Uygula</span>
              </label>
            </div>
          </div>

          {/* Payment Options */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h4 className="text-xs font-bold text-slate-700">Ödeme Durumu</h4>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 p-3 bg-green-50 border-2 border-green-200 rounded-xl cursor-pointer hover:bg-green-100 transition-colors">
                <input 
                  type="radio" 
                  name="paymentType" 
                  value="full"
                  checked={paymentType === 'full'}
                  onChange={() => setPaymentType('full')}
                  className="w-4 h-4 text-green-600"
                />
                <span className="text-sm font-bold text-green-700">Tamamını Ödedi</span>
              </label>

              <label className="flex items-center gap-2 p-3 bg-amber-50 border-2 border-amber-200 rounded-xl cursor-pointer hover:bg-amber-100 transition-colors">
                <input 
                  type="radio" 
                  name="paymentType" 
                  value="partial"
                  checked={paymentType === 'partial'}
                  onChange={() => setPaymentType('partial')}
                  className="w-4 h-4 text-amber-600"
                />
                <span className="text-sm font-bold text-amber-700">Kısmi Ödeme</span>
              </label>

              <label className="flex items-center gap-2 p-3 bg-rose-50 border-2 border-rose-200 rounded-xl cursor-pointer hover:bg-rose-100 transition-colors">
                <input 
                  type="radio" 
                  name="paymentType" 
                  value="unpaid"
                  checked={paymentType === 'unpaid'}
                  onChange={() => setPaymentType('unpaid')}
                  className="w-4 h-4 text-rose-600"
                />
                <span className="text-sm font-bold text-rose-700">Ödenecek</span>
              </label>
            </div>

            {paymentType === 'partial' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <label className="text-xs font-bold text-slate-500 uppercase">Ödenen Miktar</label>
                <input 
                  type="number"
                  placeholder="0.00"
                  value={paidAmount}
                  onChange={e => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border-2 border-amber-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                />
                {paidAmount && Number(paidAmount) > total && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg">
                    <p className="text-xs text-rose-700 font-bold">
                      ⚠️ Ödenen miktar toplam tutardan fazla olamaz!
                    </p>
                  </div>
                )}
                {paidAmount && Number(paidAmount) <= total && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg">
                    <p className="text-xs text-rose-700">
                      <span className="font-bold">Kalan Borç:</span> {formatCurrency(remaining)}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* Total */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Ara Toplam</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-rose-600">
                <span>İndirim (-%{discount})</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            {hasVat && (
              <div className="flex justify-between text-sm text-slate-600">
                <span>KDV (%20)</span>
                <span>{formatCurrency(vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="font-bold text-slate-900">TOPLAM</span>
              <span className="text-2xl font-bold text-amber-600">{formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 bg-slate-50 border-t border-slate-200 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300 transition-colors"
          >
            İptal
          </button>
          <button
            onClick={handleSave}
            disabled={loading || items.length === 0 || (paymentType === 'partial' && Number(paidAmount) > total)}
            className="flex-1 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? 'Kaydediliyor...' : (
              <>
                <Save size={18} />
                Kaydet
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
