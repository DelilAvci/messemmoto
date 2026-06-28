import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Trash2, 
  Plus, 
  ShoppingCart, 
  Percent, 
  CheckCircle2,
  X,
  CreditCard,
  Share2
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { getProducts, getCategories, addSale } from '../lib/services';
import { Product, Category, SaleItem } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

const discounts = [
  { label: 'İndirim Yok', value: 0 },
  { label: '%5 İndirim', value: 5 },
  { label: '%10 İndirim', value: 10 },
  { label: '%15 İndirim', value: 15 },
  { label: '%20 İndirim', value: 20 },
  { label: '%25 İndirim', value: 25 },
];

export default function Sales() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Sale details state
  const [plate, setPlate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [operation, setOperation] = useState('');
  const [mileage, setMileage] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [hasVat, setHasVat] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Payment state
  const [paymentType, setPaymentType] = useState<'full' | 'partial' | 'unpaid'>('full');
  const [paidAmount, setPaidAmount] = useState('');

  // Manual Item State
  const [manualName, setManualName] = useState('');
  const [manualPrice, setManualPrice] = useState('');

  // QR Code State
  const [showQRCode, setShowQRCode] = useState(false);
  const [saleQRCode, setSaleQRCode] = useState<string>('');
  const [currentSaleId, setCurrentSaleId] = useState<string>('');
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const shareQRCode = async () => {
    if (!currentSaleId) return;
    
    // HashRouter formatı (hem web hem Electron için)
    const shareUrl = `https://messem-system.web.app/#/view/${currentSaleId}`;
    
    if (Capacitor.isNativePlatform()) {
      // Mobile - Capacitor Share
      try {
        await Share.share({
          title: 'Messem Motor - İşlem Fişi',
          text: `${customerName} - ${plate} plakalı araç için yapılan işlem detayları`,
          url: shareUrl,
        });
      } catch (error) {
        console.error('Paylaşım hatası:', error);
      }
    } else {
      // Web - Clipboard API
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShowQRCode(false);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 3000);
      } catch (error) {
        console.error('Kopyalama hatası:', error);
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setShowQRCode(false);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 3000);
      }
    }
  };

  useEffect(() => {
    const unsubProducts = getProducts(setProducts);
    const unsubCategories = getCategories(setCategories);
    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);

  // URL parametrelerinden plaka ve müşteri adını otomatik doldur
  useEffect(() => {
    const plateParam = searchParams.get('plate');
    const customerParam = searchParams.get('customer');
    
    if (plateParam) {
      setPlate(decodeURIComponent(plateParam));
    }
    if (customerParam) {
      setCustomerName(decodeURIComponent(customerParam));
    }
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = selectedCategory === 'all' || p.categoryId === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [products, search, selectedCategory]);

  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.productId === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.productId === product.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
    } else {
      setCart([...cart, { 
        productId: product.id, 
        productName: product.name, 
        quantity: 1, 
        price: product.unitPrice 
      }]);
    }
  };

  const addManualItem = () => {
    if (!manualName || !manualPrice) return;
    const price = Number(manualPrice);
    if (isNaN(price)) return;

    // Manuel ürünler için unique ID oluştur
    const uniqueId = `custom-${Date.now()}`;
    setCart([...cart, {
      productId: uniqueId,
      productName: manualName,
      quantity: 1,
      price: price
    }]);
    setManualName('');
    setManualPrice('');
  };

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.productId !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prevCart => prevCart.map(item => {
      if (item.productId === productId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = subtotal * (discount / 100);
  const beforeVat = subtotal - discountAmount;
  const vatAmount = hasVat ? beforeVat * 0.20 : 0;
  const total = beforeVat + vatAmount;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      return;
    }
    
    setLoading(true);
    try {
      // Ödeme hesaplamaları
      const paid = paymentType === 'full' ? total : 
                   paymentType === 'unpaid' ? 0 : 
                   Number(paidAmount) || 0;
      const remaining = total - paid;
      const status: 'paid' | 'partial' | 'unpaid' = 
        paid >= total ? 'paid' : 
        paid > 0 ? 'partial' : 
        'unpaid';
      
      const saleId = await addSale({
        plate,
        customerName,
        operation,
        items: cart,
        discount,
        hasVat,
        totalPrice: total,
        paidAmount: paid,
        remainingDebt: remaining,
        paymentStatus: status,
        mileage: mileage && mileage.trim() !== '' ? Number(mileage) : undefined,
        createdAt: new Date().toISOString()
      });
      
      // QR kod oluştur ve göster
      if (saleId) {
        const { generateQRCode } = await import('../lib/qrService');
        const qrCode = await generateQRCode(saleId);
        setSaleQRCode(qrCode);
        setCurrentSaleId(saleId);
        setShowQRCode(true);
      }
      
      // Reset form
      setPlate('');
      setCustomerName('');
      setOperation('');
      setMileage('');
      setCart([]);
      setDiscount(0);
      setHasVat(false);
      setPaymentType('full');
      setPaidAmount('');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Left: Product Selection */}
      <div className="xl:col-span-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 border-l-4 border-blue-600 pl-4">Satış & Servis İşlemi</h2>
          <p className="text-slate-500 mt-1">Ürün seçin veya manuel ekleme yapın.</p>
        </div>

        {/* Manual Entry */}
        <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl space-y-3">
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
              className="flex-1 min-w-0 px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
            />
            <input 
              type="number" 
              placeholder="Fiyat" 
              value={manualPrice}
              onChange={e => setManualPrice(e.target.value)}
              className="w-24 flex-shrink-0 px-2 py-2 bg-white border border-blue-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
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

        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Ürün Ara..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
            />
          </div>
          <select 
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none shadow-sm min-w-[150px]"
          >
            <option value="all">Tüm Kategoriler</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {filteredProducts.map((p) => (
            <div 
              key={p.id} 
              className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm hover:border-blue-300 hover:shadow-md transition-all group cursor-pointer"
              onClick={() => addToCart(p)}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-bold text-slate-800 group-hover:text-blue-700 transition-colors">{p.name}</h4>
                  <p className="text-xs text-slate-400 font-medium">{categories.find(c => c.id === p.categoryId)?.name || 'Kategorisiz'}</p>
                </div>
                <div className="bg-blue-50 p-2 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Plus size={16} />
                </div>
              </div>
              <div className="flex items-center justify-between mt-4">
                <span className="text-lg font-black text-slate-900">{formatCurrency(p.unitPrice)}</span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter",
                  p.stock > 5 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                )}>
                  Stok: {p.stock}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Cart and Details */}
      <form onSubmit={handleSave} className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col xl:min-h-[calc(100vh-100px)] xl:max-h-[calc(100vh-100px)] xl:sticky xl:top-8">
        <div className="p-5 bg-slate-900 text-white flex-shrink-0">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <CreditCard size={20} className="text-blue-400" />
            İşlem Özeti
          </h3>
        </div>

        <div className="flex-1 xl:overflow-y-auto p-5 space-y-4">
          {/* Customer Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Araç Plakası</label>
              <input 
                placeholder="00 AAA 000"
                value={plate}
                onChange={e => setPlate(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Müşteri Ad Soyad</label>
              <input 
                placeholder="İsim"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Yapılan İşlem</label>
              <input 
                placeholder="Örn: Yağ Değişimi..."
                value={operation}
                onChange={e => setOperation(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Kilometre (Opsiyonel)</label>
              <input 
                type="number"
                placeholder="Örn: 125000"
                value={mileage}
                onChange={e => setMileage(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Cart Items */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 mb-2">Satılan Ürünler</h4>
            <div className="space-y-1">
              <AnimatePresence initial={false}>
                {cart.map((item) => (
                  <motion.div 
                    key={item.productId}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center justify-between group py-1 border-b border-slate-50 last:border-0"
                  >
                    <div className="flex-1 min-w-0 mr-4">
                      <p className="text-xs font-bold text-slate-800 truncate">{item.productName}</p>
                      <p className="text-[10px] text-slate-400">{formatCurrency(item.price)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-slate-100 rounded-md">
                        <button 
                          type="button" 
                          onClick={(e) => {
                            e.stopPropagation();
                            updateQuantity(item.productId, -1);
                          }}
                          className="px-1.5 py-1 hover:text-blue-600 text-sm font-bold"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button 
                          type="button" 
                          onClick={(e) => {
                            e.stopPropagation();
                            updateQuantity(item.productId, 1);
                          }}
                          className="px-1.5 py-1 hover:text-blue-600 text-sm font-bold"
                        >
                          +
                        </button>
                      </div>
                      <button 
                        type="button" 
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFromCart(item.productId);
                        }}
                        className="text-slate-300 hover:text-red-500 p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2">
                <Percent size={14} className="text-slate-400" />
                <span className="text-xs font-medium text-slate-600">İndirim</span>
              </div>
              <select 
                value={discount}
                onChange={e => setDiscount(Number(e.target.value))}
                className="text-xs bg-transparent font-bold text-blue-600 outline-none"
              >
                {discounts.map(d => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer",
                  hasVat ? "bg-blue-600 border-blue-600" : "border-slate-300"
                )} onClick={() => setHasVat(!hasVat)}>
                  {hasVat && <CheckCircle2 size={12} className="text-white" />}
                </div>
                <span className="text-xs font-medium text-slate-600 cursor-pointer" onClick={() => setHasVat(!hasVat)}>%20 KDV Uygula</span>
              </div>
            </div>

            {/* Payment Options */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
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
                        <span className="font-bold">Kalan Borç:</span> {formatCurrency(total - (Number(paidAmount) || 0))}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Totals and Save */}
        <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-3 flex-shrink-0">
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Ara Toplam</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[10px] text-rose-500 font-medium">
                <span>İndirim (-%{discount})</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            {hasVat && (
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>KDV (%20)</span>
                <span>{formatCurrency(vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-black text-slate-900 pt-1">
              <span>TOPLAM</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading || cart.length === 0 || (paymentType === 'partial' && Number(paidAmount) > total)}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {loading ? 'Kaydediliyor...' : (
              <>
                <CheckCircle2 size={18} />
                KAYDET
              </>
            )}
          </button>
        </div>
      </form>

      {/* QR Code Success Modal */}
      <AnimatePresence>
        {showQRCode && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowQRCode(false)} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="bg-white rounded-3xl shadow-2xl relative w-full max-w-md overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 bg-gradient-to-r from-green-500 to-emerald-600 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
                <button 
                  onClick={() => setShowQRCode(false)}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
                <div className="relative flex items-center gap-3">
                  <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
                    <CheckCircle2 size={32} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">Satış Başarılı!</h3>
                    <p className="text-green-100 text-sm mt-1">İşlem kaydedildi</p>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-8 text-center space-y-6">
                <div>
                  <p className="text-sm font-bold text-slate-700 mb-4">İşlem QR Kodu</p>
                  <div className="inline-block p-6 bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-slate-200 rounded-2xl shadow-inner">
                    <img src={saleQRCode} alt="QR Kod" className="w-40 h-40" />
                  </div>
                </div>
                
                <div className="space-y-3 text-left bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    <span className="font-bold text-blue-700">💡 Nasıl Kullanılır?</span><br/>
                    Bu QR kodu müşterinizle paylaşın. Müşteri QR kodu okutarak işlem detaylarını görüntüleyebilir.
                  </p>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={shareQRCode}
                    className="flex-1 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg shadow-green-200 flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Share2 size={20} />
                    Müşteriyle Paylaş
                  </button>
                  <button
                    onClick={() => setShowQRCode(false)}
                    className="px-6 py-4 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all active:scale-95"
                  >
                    Kapat
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Toast */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-[200] bg-green-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3"
          >
            <CheckCircle2 size={24} />
            <div>
              <p className="font-bold">Link Kopyalandı!</p>
              <p className="text-sm text-green-100">Müşterinizle paylaşabilirsiniz</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
