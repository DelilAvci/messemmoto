import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Package, 
  AlertCircle, 
  DollarSign, 
  Clock,
  ArrowRight,
  Eye,
  EyeOff,
  Archive,
  Calendar,
  AlertTriangle,
  X,
  Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  getProducts, 
  getSales, 
  getUserSettings, 
  updateUserSettings,
  getMonthlyArchives,
  getMonthlyArchivesOnce,
  getCurrentMonthRevenue,
  getCurrentMonthUnpaidDebt,
  checkAndArchiveMonth
} from '../lib/services';
import { Product, Sale, UserSettings, MonthlyArchive } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [archives, setArchives] = useState<MonthlyArchive[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [showArchives, setShowArchives] = useState(false);
  const [archivesLoading, setArchivesLoading] = useState(false);
  const [showUnpaidDebts, setShowUnpaidDebts] = useState(false);
  const [selectedArchiveMonth, setSelectedArchiveMonth] = useState<string | null>(null);
  const [dataLoaded, setDataLoaded] = useState({
    products: false,
    sales: false,
    settings: false,
    archives: false
  });
  
  // Ayarları state'den al veya varsayılan değerleri kullan
  const hiddenStats = userSettings?.hiddenStats || {};
  const blurSales = userSettings?.blurSales || false;
  const blurLowStock = userSettings?.blurLowStock || false;

  useEffect(() => {
    const unsubProducts = getProducts((data) => {
      setProducts(data);
      setDataLoaded(prev => ({ ...prev, products: true }));
    });
    const unsubSales = getSales((data) => {
      setSales(data);
      setDataLoaded(prev => ({ ...prev, sales: true }));
    });
    const unsubSettings = getUserSettings((data) => {
      setUserSettings(data);
      setDataLoaded(prev => ({ ...prev, settings: true }));
    });
    const unsubArchives = getMonthlyArchives((data) => {
      setArchives(data);
      setDataLoaded(prev => ({ ...prev, archives: true }));
    });
    
    return () => {
      unsubProducts();
      unsubSales();
      unsubSettings();
      unsubArchives();
    };
  }, []);

  // Ay başı kontrolü - TÜM veriler yüklendikten SONRA çalışsın
  useEffect(() => {
    const allDataLoaded = Object.values(dataLoaded).every(loaded => loaded);
    
    if (allDataLoaded && products.length > 0 && sales.length > 0) {
      // Tüm veriler yüklendikten sonra kontrol et
      const timer = setTimeout(() => {
        checkAndArchiveMonth(sales, products);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [dataLoaded, products.length, sales.length]);

  const openArchives = async () => {
    setShowArchives(true);
    setArchivesLoading(true);

    const freshArchives = await getMonthlyArchivesOnce();
    setArchives(freshArchives);
    setDataLoaded(prev => ({ ...prev, archives: true }));
    setArchivesLoading(false);
  };

  // Aylık ciro hesapla (sadece bu ay)
  const monthlyRevenue = getCurrentMonthRevenue(sales);
  const monthlyUnpaidDebt = getCurrentMonthUnpaidDebt(sales);
  const lowStockProducts = products.filter(p => p.stock <= 5);
  const totalStockValue = products.reduce((sum, p) => sum + (p.stock * p.purchasePrice), 0);

  // Bu ayki borçlu satışlar
  const unpaidSales = sales.filter(sale => {
    const saleDate = new Date(sale.createdAt);
    const now = new Date();
    return saleDate.getMonth() === now.getMonth() && 
           saleDate.getFullYear() === now.getFullYear() &&
           (sale.remainingDebt || 0) > 0;
  });

  // Seçili arşiv ayının borçlu satışları
  const archiveUnpaidSales = selectedArchiveMonth ? sales.filter(sale => {
    const saleDate = new Date(sale.createdAt);
    const [year, month] = selectedArchiveMonth.split('-');
    return saleDate.getMonth() === parseInt(month) - 1 && 
           saleDate.getFullYear() === parseInt(year) &&
           (sale.remainingDebt || 0) > 0;
  }) : [];

  const showArchiveDebts = (month: string) => {
    setShowArchives(false); // Önce arşiv modalını kapat
    setSelectedArchiveMonth(month);
    setShowUnpaidDebts(true);
  };

  const toggleStatVisibility = async (label: string) => {
    const newHiddenStats = {
      ...hiddenStats,
      [label]: !hiddenStats[label]
    };
    
    await updateUserSettings({
      hiddenStats: newHiddenStats
    });
  };

  const toggleBlurSales = async () => {
    await updateUserSettings({
      blurSales: !blurSales
    });
  };

  const toggleBlurLowStock = async () => {
    await updateUserSettings({
      blurLowStock: !blurLowStock
    });
  };

  const stats = [
    { 
      label: 'Aylık Ciro', 
      value: formatCurrency(monthlyRevenue), 
      hiddenValue: '*****',
      icon: DollarSign, 
      color: 'text-emerald-600', 
      bg: 'bg-emerald-50',
      subtitle: 'Bu ay',
      hasDetail: false
    },
    { 
      label: 'Ödenmeyen Borç', 
      value: formatCurrency(monthlyUnpaidDebt), 
      hiddenValue: '*****',
      icon: AlertTriangle, 
      color: 'text-orange-600', 
      bg: 'bg-orange-50',
      subtitle: 'Bu ay',
      hasDetail: true,
      detailCount: unpaidSales.length
    },
    { 
      label: 'Toplam Ürün', 
      value: products.length, 
      hiddenValue: '***',
      icon: Package, 
      color: 'text-blue-600', 
      bg: 'bg-blue-50',
      subtitle: 'Aktif ürün',
      hasDetail: false
    },
    { 
      label: 'Stok Değeri', 
      value: formatCurrency(totalStockValue), 
      hiddenValue: '*****',
      icon: TrendingUp, 
      color: 'text-amber-600', 
      bg: 'bg-amber-50',
      subtitle: 'Toplam değer',
      hasDetail: false
    },
    { 
      label: 'Kritik Stok', 
      value: lowStockProducts.length, 
      hiddenValue: '***',
      icon: AlertCircle, 
      color: 'text-rose-600', 
      bg: 'bg-rose-50',
      subtitle: '≤5 adet',
      hasDetail: false
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Genel Bakış</h2>
          <p className="text-slate-500">İşletmenizin güncel durum özeti.</p>
        </div>
        <button
          onClick={openArchives}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-colors"
        >
          <Archive size={18} />
          Aylık Arşiv
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3 flex-1">
                <div className={cn("p-2 rounded-lg flex-shrink-0", stat.bg)}>
                  <stat.icon className={stat.color} size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 leading-tight">{stat.label}</p>
                  <p className="text-[10px] text-slate-400 leading-tight mt-0.5">{stat.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => toggleStatVisibility(stat.label)}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                title={hiddenStats[stat.label] ? "Göster" : "Gizle"}
              >
                {hiddenStats[stat.label] ? (
                  <EyeOff size={16} className="text-slate-400" />
                ) : (
                  <Eye size={16} className="text-slate-400" />
                )}
              </button>
            </div>
            <motion.div
              className="mt-auto"
              key={hiddenStats[stat.label] ? 'hidden' : 'visible'}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              {stat.hasDetail && stat.detailCount > 0 ? (
                <button
                  onClick={() => setShowUnpaidDebts(true)}
                  className="text-2xl font-bold hover:text-orange-600 transition-colors text-left w-full group"
                  title="Detayları Gör"
                >
                  <span className="group-hover:underline">
                    {hiddenStats[stat.label] ? stat.hiddenValue : stat.value}
                  </span>
                </button>
              ) : (
                <h3 className="text-2xl font-bold">
                  {hiddenStats[stat.label] ? stat.hiddenValue : stat.value}
                </h3>
              )}
            </motion.div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Sales */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2">
              <Clock size={18} className="text-blue-500" />
              Son İşlemler
            </h3>
            <button
              onClick={toggleBlurSales}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
              title={blurSales ? "Göster" : "Gizle"}
            >
              {blurSales ? (
                <EyeOff size={18} className="text-slate-400" />
              ) : (
                <Eye size={18} className="text-slate-400" />
              )}
            </button>
          </div>
          <div className={cn("divide-y divide-slate-50 transition-all duration-300", blurSales && "blur-sm")}>
            {sales.slice(0, 5).map((sale) => (
              <div key={sale.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div>
                  <p className="font-medium text-sm">{sale.customerName || 'İsimsiz Müşteri'} <span className="text-slate-400 font-normal">({sale.plate})</span></p>
                  <p className="text-xs text-slate-500">{formatDate(sale.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">{formatCurrency(sale.totalPrice)}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400">{sale.operation}</p>
                </div>
              </div>
            ))}
            {sales.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-sm italic">Henüz işlem bulunmuyor.</div>
            )}
          </div>
        </section>

        {/* Low Stock Items */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2">
              <AlertCircle size={18} className="text-rose-500" />
              Kritik Stok Uyarıları
            </h3>
            <button
              onClick={toggleBlurLowStock}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
              title={blurLowStock ? "Göster" : "Gizle"}
            >
              {blurLowStock ? (
                <EyeOff size={18} className="text-slate-400" />
              ) : (
                <Eye size={18} className="text-slate-400" />
              )}
            </button>
          </div>
          <div className={cn("divide-y divide-slate-50 transition-all duration-300", blurLowStock && "blur-sm")}>
            {lowStockProducts.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{p.name}</p>
                  <p className="text-xs text-slate-500">Kalan: {p.stock} Adet</p>
                </div>
                <div className="px-2 py-1 bg-rose-50 text-rose-600 rounded text-[10px] font-bold uppercase ring-1 ring-rose-200">
                  Kritik
                </div>
              </div>
            ))}
            {lowStockProducts.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-sm italic">Tüm stoklar yeterli seviyede.</div>
            )}
          </div>
        </section>
      </div>

      {/* Unpaid Debts Modal */}
      <AnimatePresence>
        {showUnpaidDebts && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowUnpaidDebts(false);
                setSelectedArchiveMonth(null);
              }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-4xl max-h-[80vh] overflow-hidden"
            >
              <div className="p-6 bg-gradient-to-r from-orange-600 to-orange-700 text-white">
                <button
                  onClick={() => {
                    setShowUnpaidDebts(false);
                    setSelectedArchiveMonth(null);
                  }}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <AlertTriangle size={24} />
                  Ödenmeyen Borçlar
                </h3>
                <p className="text-orange-100 text-sm mt-1">
                  {selectedArchiveMonth 
                    ? `${new Date(selectedArchiveMonth + '-01').toLocaleDateString('tr-TR', { year: 'numeric', month: 'long' })} - ${archiveUnpaidSales.length} işlem`
                    : `Bu ay - ${unpaidSales.length} işlem`
                  }
                </p>
              </div>

              <div className="overflow-y-auto" style={{ maxHeight: 'calc(80vh - 200px)' }}>
                <div className="p-6">
                  {(selectedArchiveMonth ? archiveUnpaidSales : unpaidSales).length === 0 ? (
                    <div className="text-center py-12">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                        <Check size={32} className="text-green-600" />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">Tüm borçlar ödendi!</h4>
                      <p className="text-slate-500">Bu dönemde hiç ödenmeyen borç yok</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(selectedArchiveMonth ? archiveUnpaidSales : unpaidSales).map((sale) => (
                        <motion.div
                          key={sale.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200 hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-bold text-slate-900">{sale.customerName || 'İsimsiz Müşteri'}</h4>
                                <span className="text-xs px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full font-medium">
                                  {sale.plate}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">{sale.operation}</p>
                              <p className="text-xs text-slate-400 mt-1">{formatDate(sale.createdAt)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-slate-500 mb-1">Toplam Tutar</p>
                              <p className="text-lg font-bold text-slate-900">{formatCurrency(sale.totalPrice)}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-orange-200 mb-3">
                            <div className="text-center">
                              <p className="text-xs text-slate-500 mb-1">Ödenen</p>
                              <p className="text-sm font-bold text-green-600">
                                {formatCurrency(sale.paidAmount || (sale.totalPrice - (sale.remainingDebt || 0)))}
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-slate-500 mb-1">Kalan Borç</p>
                              <p className="text-sm font-bold text-orange-600">
                                {formatCurrency(sale.remainingDebt || 0)}
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-slate-500 mb-1">Durum</p>
                              <span className={cn(
                                "text-xs px-2 py-1 rounded-full font-bold",
                                sale.paymentStatus === 'paid' && "bg-green-100 text-green-700",
                                sale.paymentStatus === 'partial' && "bg-orange-100 text-orange-700",
                                sale.paymentStatus === 'unpaid' && "bg-red-100 text-red-700"
                              )}>
                                {sale.paymentStatus === 'paid' && 'Ödendi'}
                                {sale.paymentStatus === 'partial' && 'Kısmi'}
                                {sale.paymentStatus === 'unpaid' && 'Ödenmedi'}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              navigate(`/history?saleId=${sale.id}`);
                              setShowUnpaidDebts(false);
                              setSelectedArchiveMonth(null);
                            }}
                            className="w-full py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                          >
                            <ArrowRight size={16} />
                            Ödeme Yap / Detay Gör
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-600">Toplam Ödenmeyen Borç</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatCurrency(
                      (selectedArchiveMonth ? archiveUnpaidSales : unpaidSales)
                        .reduce((sum, sale) => sum + (sale.remainingDebt || 0), 0)
                    )}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Monthly Archives Modal */}
      <AnimatePresence>
        {showArchives && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowArchives(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-4xl max-h-[80vh] overflow-hidden"
            >
              <div className="p-6 bg-gradient-to-r from-slate-700 to-slate-800 text-white">
                <button
                  onClick={() => setShowArchives(false)}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <Eye size={20} />
                </button>
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <Archive size={24} />
                  Aylık Ciro Arşivi
                </h3>
                <p className="text-slate-300 text-sm mt-1">Geçmiş ayların performans özeti</p>
              </div>

              <div className="overflow-y-auto" style={{ maxHeight: 'calc(80vh - 120px)' }}>
                <div className="p-6">
                  {archivesLoading || !dataLoaded.archives ? (
                    <div className="text-center py-12">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-100 rounded-full mb-4">
                        <Calendar size={32} className="text-slate-400 animate-pulse" />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">Arşiv yükleniyor</h4>
                      <p className="text-slate-500">Geçmiş ay verileri alınıyor</p>
                    </div>
                  ) : archives.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-100 rounded-full mb-4">
                        <Calendar size={32} className="text-slate-400" />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">Henüz arşiv yok</h4>
                      <p className="text-slate-500">Ay sonunda otomatik olarak arşiv oluşturulacak</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {archives.map((archive) => (
                        <motion.div
                          key={archive.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-6 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200"
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-slate-700 rounded-lg">
                                <Calendar size={20} className="text-white" />
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-900">
                                  {new Date(archive.month + '-01').toLocaleDateString('tr-TR', { 
                                    year: 'numeric', 
                                    month: 'long' 
                                  })}
                                </h4>
                                <p className="text-xs text-slate-500">
                                  Arşivlendi: {formatDate(archive.createdAt)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                            <div className="bg-white p-4 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">Toplam Ciro</p>
                              <p className="text-lg font-bold text-emerald-600">
                                {formatCurrency(archive.totalRevenue)}
                              </p>
                            </div>
                            <button
                              onClick={() => showArchiveDebts(archive.month)}
                              className="bg-white p-4 rounded-lg border border-orange-200 hover:border-orange-400 hover:shadow-md transition-all text-left group"
                            >
                              <p className="text-xs text-slate-500 mb-1">Ödenmeyen Borç</p>
                              <p className="text-lg font-bold text-orange-600 group-hover:underline">
                                {formatCurrency(archive.totalUnpaidDebt)}
                              </p>
                            </button>
                            <div className="bg-white p-4 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">Satış Sayısı</p>
                              <p className="text-lg font-bold text-blue-600">
                                {archive.totalSales}
                              </p>
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">Ürün Sayısı</p>
                              <p className="text-lg font-bold text-purple-600">
                                {archive.totalProducts}
                              </p>
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">Stok Değeri</p>
                              <p className="text-lg font-bold text-amber-600">
                                {formatCurrency(archive.totalStockValue)}
                              </p>
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-500 mb-1">Kritik Stok</p>
                              <p className="text-lg font-bold text-rose-600">
                                {archive.lowStockCount}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Utility for cn in this file since it's not exported globally yet in my thoughts
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
