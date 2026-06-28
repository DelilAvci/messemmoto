import React, { useState } from 'react';
import { 
  Search, 
  Car, 
  Calendar, 
  FileText, 
  AlertCircle,
  CheckCircle2,
  Wrench,
  X
} from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Sale } from '../types';
import { formatCurrency, formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import messemLogo from '../assets/messem-logo.png';

export default function CustomerPortalPublic() {
  const [plate, setPlate] = useState('');
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;

    setLoading(true);
    setSearched(true);
    
    try {
      const salesRef = collection(db, 'sales');
      const q = query(salesRef, where('plate', '==', plate.toUpperCase().trim()));
      const snapshot = await getDocs(q);
      
      const salesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Sale[];
      
      salesData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setSales(salesData);
    } catch (error) {
      console.error('Arama hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalSpent = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-center gap-4">
            <img src={messemLogo} alt="Messem Motor" className="h-16 w-auto" />
            <div className="text-center">
              <h1 className="text-3xl font-bold text-slate-900">Müşteri Portalı</h1>
              <p className="text-slate-600 mt-1">Araç bakım ve servis geçmişinizi sorgulayın</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Search Box */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Car size={32} className="text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Araç Plakası ile Sorgula</h2>
            <p className="text-slate-600">Müşterinin plakasını girerek tüm servis geçmişini görüntüleyin</p>
          </div>

          <form onSubmit={handleSearch} className="max-w-md mx-auto">
            <input
              type="text"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              placeholder="Örn: 34 ABC 123"
              className="w-full px-6 py-4 text-center text-2xl font-bold bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all uppercase tracking-wider"
              maxLength={15}
            />
            <button
              type="submit"
              disabled={loading || !plate.trim()}
              className="w-full mt-4 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold text-lg hover:from-blue-700 hover:to-blue-800 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  Aranıyor...
                </>
              ) : (
                <>
                  <Search size={20} />
                  Sorgula
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Results */}
        {searched && (
          <AnimatePresence mode="wait">
            {sales.length > 0 ? (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-600">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <FileText size={24} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-600">Toplam İşlem</p>
                        <p className="text-2xl font-bold text-slate-900">{sales.length}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-600">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-green-100 rounded-lg">
                        <CheckCircle2 size={24} className="text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-600">Toplam Harcama</p>
                        <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalSpent)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-600">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-purple-100 rounded-lg">
                        <Calendar size={24} className="text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-600">Son İşlem</p>
                        <p className="text-lg font-bold text-slate-900">{formatDate(sales[0].createdAt)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sales List */}
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                  <div className="p-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <Wrench size={24} />
                      Servis Geçmişi - {plate} - {sales[0]?.customerName || 'Müşteri'}
                    </h3>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {sales.map((sale) => (
                      <div
                        key={sale.id}
                        onClick={() => setSelectedSale(sale)}
                        className="p-6 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">
                                {formatDate(sale.createdAt)}
                              </span>
                            </div>
                            <h4 className="text-lg font-bold text-slate-900 mb-2">{sale.operation}</h4>
                            <div className="flex flex-wrap gap-2">
                              {sale.items.map((item, idx) => (
                                <span key={idx} className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                                  {item.productName} x{item.quantity}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className="text-2xl font-bold text-blue-600">{formatCurrency(sale.totalPrice)}</p>
                            {sale.paymentStatus === 'partial' && (
                              <span className="inline-block mt-1 text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-bold">
                                Borç: {formatCurrency(sale.remainingDebt)}
                              </span>
                            )}
                            {sale.paymentStatus === 'unpaid' && (
                              <span className="inline-block mt-1 text-xs bg-rose-100 text-rose-700 px-2 py-1 rounded-full font-bold">
                                Ödenmedi
                              </span>
                            )}
                            {sale.paymentStatus === 'paid' && (
                              <span className="inline-block mt-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">
                                Ödendi
                              </span>
                            )}
                            <button className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium block">
                              Detayları Gör →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="no-results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-xl p-12 text-center"
              >
                <div className="inline-flex items-center justify-center w-20 h-20 bg-amber-100 rounded-full mb-4">
                  <AlertCircle size={40} className="text-amber-600" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Kayıt Bulunamadı</h3>
                <p className="text-slate-600 mb-6">
                  <span className="font-bold">{plate}</span> plakalı araç için henüz bir servis kaydı bulunmuyor.
                </p>
                <button
                  onClick={() => {
                    setPlate('');
                    setSearched(false);
                    setSales([]);
                  }}
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
                >
                  Yeni Arama Yap
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedSale && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSale(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                <button
                  onClick={() => setSelectedSale(null)}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
                <h3 className="text-2xl font-bold mb-1">{selectedSale.operation}</h3>
                <p className="text-blue-100">{formatDate(selectedSale.createdAt)}</p>
              </div>

              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">Araç Plakası</p>
                    <p className="text-lg font-bold text-slate-900">{selectedSale.plate}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">Müşteri</p>
                    <p className="text-lg font-bold text-slate-900">{selectedSale.customerName}</p>
                  </div>
                  {selectedSale.mileage && (
                    <div className="col-span-2">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Kilometre</p>
                      <p className="text-xl font-bold text-blue-600">{selectedSale.mileage.toLocaleString('tr-TR')} km</p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase mb-3">İşlem Detayları</p>
                  <div className="space-y-2">
                    {selectedSale.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="font-bold text-slate-900">{item.productName}</p>
                          <p className="text-sm text-slate-600">Adet: {item.quantity}</p>
                        </div>
                        <p className="font-bold text-slate-900">{formatCurrency(item.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-2">
                  {selectedSale.discount > 0 && (
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>İndirim</span>
                      <span>%{selectedSale.discount}</span>
                    </div>
                  )}
                  {selectedSale.hasVat && (
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>KDV</span>
                      <span>%20</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                    <span className="text-lg font-bold text-slate-900">TOPLAM</span>
                    <span className="text-2xl font-bold text-blue-600">{formatCurrency(selectedSale.totalPrice)}</span>
                  </div>
                  
                  {/* Payment Status */}
                  <div className={cn(
                    "p-4 rounded-xl border-2 mt-4",
                    selectedSale.paymentStatus === 'paid' ? "bg-green-50 border-green-200" :
                    selectedSale.paymentStatus === 'partial' ? "bg-amber-50 border-amber-200" :
                    "bg-rose-50 border-rose-200"
                  )}>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-bold text-slate-700">Ödenen:</span>
                        <span className="font-bold text-green-700">{formatCurrency(selectedSale.paidAmount || 0)}</span>
                      </div>
                      {selectedSale.remainingDebt > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="font-bold text-slate-700">Kalan Borç:</span>
                          <span className="font-bold text-rose-700">{formatCurrency(selectedSale.remainingDebt)}</span>
                        </div>
                      )}
                      <div className={cn(
                        "text-center py-2 rounded-lg font-bold text-sm",
                        selectedSale.paymentStatus === 'paid' ? "bg-green-200 text-green-800" :
                        selectedSale.paymentStatus === 'partial' ? "bg-amber-200 text-amber-800" :
                        "bg-rose-200 text-rose-800"
                      )}>
                        {selectedSale.paymentStatus === 'paid' ? '✓ TAM ÖDENDİ' :
                         selectedSale.paymentStatus === 'partial' ? '⚠ KISMİ ÖDEME' :
                         '✗ ÖDENMEDİ'}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedSale(null)}
                  className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <div className="max-w-6xl mx-auto px-4 py-8 text-center text-slate-500 text-sm">
        <p>© {new Date().getFullYear()} Messem Motor - Tüm hakları saklıdır</p>
      </div>
    </div>
  );
}
