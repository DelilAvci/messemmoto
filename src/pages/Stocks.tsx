import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit, 
  Trash2, 
  AlertCircle,
  Tag,
  ArrowUpDown,
  X
} from 'lucide-react';
import { getProducts, getCategories, addProduct, updateProduct, addCategory, deleteCategory } from '../lib/services';
import { Product, Category } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Stocks() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    const unsubProducts = getProducts(setProducts);
    const unsubCategories = getCategories(setCategories);
    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);

  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = selectedCategory === 'all' || p.categoryId === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Stok Yönetimi</h2>
          <p className="text-slate-500">Ürünlerinizi takip edin ve güncelleyin.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowCatModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
          >
            <Tag size={18} />
            Kategoriler
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-bold shadow-md shadow-blue-100"
          >
            <Plus size={18} />
            Yeni Ürün
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 p-4 bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Ürün adı ile ara..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-all"
          />
        </div>
        <select 
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
          className="px-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium min-w-[150px]"
        >
          <option value="all">Tüm Kategoriler</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ürün Bilgisi</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Kategori</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Stok</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Alış Fiyatı</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Satış Fiyatı</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                        <Package size={20} />
                      </div>
                      <span className="font-bold text-slate-800 text-sm">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-600 rounded-full italic">
                      {categories.find(c => c.id === p.categoryId)?.name || 'Hata'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex flex-col items-center">
                      <span className={cn(
                        "text-sm font-black",
                        p.stock <= 5 ? "text-rose-600" : "text-slate-700"
                      )}>{p.stock}</span>
                      {p.stock <= 5 && <span className="text-[10px] text-rose-500 font-bold uppercase">Düşük</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 font-medium">{formatCurrency(p.purchasePrice)}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-900">{formatCurrency(p.unitPrice)}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => setEditingProduct(p)}
                      className="text-slate-400 hover:text-blue-600 p-2 rounded-lg transition-colors"
                    >
                      <Edit size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                    Ürün bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      <AnimatePresence>
        {showAddModal && <AddProductModal onClose={() => setShowAddModal(false)} categories={categories} />}
        {showCatModal && <CategoryModal onClose={() => setShowCatModal(false)} categories={categories} />}
        {editingProduct && <EditProductModal product={editingProduct} onClose={() => setEditingProduct(null)} categories={categories} />}
      </AnimatePresence>
    </div>
  );
}

function AddProductModal({ onClose, categories }: { onClose: () => void, categories: Category[] }) {
  const [formData, setFormData] = useState({
    name: '',
    stock: 0,
    unitPrice: 0,
    purchasePrice: 0,
    categoryId: categories[0]?.id || ''
  });
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // Modal açıldığında ilk input'a focus ver
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addProduct(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose} 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
      />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl relative w-full max-w-lg overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xl font-bold">Yeni Ürün Ekle</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Ürün Adı</label>
            <input 
              ref={inputRef}
              required 
              value={formData.name} 
              onChange={e => setFormData({...formData, name: e.target.value})} 
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Başlangıç Stoğu</label>
              <input type="number" required value={formData.stock} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Kategori</label>
              <select required value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg">
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Alış Fiyatı</label>
              <input type="number" step="0.01" required value={formData.purchasePrice} onChange={e => setFormData({...formData, purchasePrice: Number(e.target.value)})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Satış Fiyatı</label>
              <input type="number" step="0.01" required value={formData.unitPrice} onChange={e => setFormData({...formData, unitPrice: Number(e.target.value)})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" />
            </div>
          </div>
          <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all mt-4">ÜRÜNÜ KAYDET</button>
        </form>
      </motion.div>
    </div>
  );
}

function CategoryModal({ onClose, categories }: { onClose: () => void, categories: Category[] }) {
  const [newCat, setNewCat] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // Modal açıldığında input'a focus ver
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat) return;
    await addCategory(newCat);
    setNewCat('');
    inputRef.current?.focus(); // Kategori eklendikten sonra tekrar focus
  };

  const handleDeleteClick = (id: string) => {
    setDeleteConfirm(id);
  };

  const handleDeleteConfirm = async () => {
    if (deleteConfirm) {
      await deleteCategory(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-2xl relative w-full max-w-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xl font-bold">Kategoriler</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>
        <div className="p-6 space-y-6">
          <form onSubmit={handleAdd} className="flex gap-2">
            <input 
              ref={inputRef}
              value={newCat} 
              onChange={e => setNewCat(e.target.value)} 
              placeholder="Yeni kategori..." 
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" 
            />
            <button type="submit" className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"><Plus size={20}/></button>
          </form>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {categories.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-sm font-medium text-slate-700">
                <span>{c.name}</span>
                <button
                  onClick={() => handleDeleteClick(c.id)}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-all"
                  title="Sil"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-center text-slate-400 text-sm py-8">Henüz kategori yok</p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 flex items-center justify-center z-10"
          >
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm mx-4 border-2 border-red-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-50 rounded-full">
                  <AlertCircle size={24} className="text-red-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Kategoriyi Sil?</h4>
                  <p className="text-sm text-slate-600">Bu işlem geri alınamaz</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 py-2.5 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors"
                >
                  Sil
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditProductModal({ product, onClose, categories }: { product: Product, onClose: () => void, categories: Category[] }) {
  // Eğer ürünün kategorisi silinmişse, boş string kullan
  const validCategoryId = categories.find(c => c.id === product.categoryId) 
    ? product.categoryId 
    : '';

  const [formData, setFormData] = useState({
    name: product.name,
    stock: product.stock,
    unitPrice: product.unitPrice,
    purchasePrice: product.purchasePrice,
    categoryId: validCategoryId
  });
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // Modal açıldığında ilk input'a focus ver
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProduct(product.id, formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose} 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
      />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl relative w-full max-w-lg overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xl font-bold">Ürünü Düzenle</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Ürün Adı</label>
            <input 
              ref={inputRef}
              required 
              value={formData.name} 
              onChange={e => setFormData({...formData, name: e.target.value})} 
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Stok</label>
              <input 
                type="number" 
                required 
                value={formData.stock} 
                onChange={e => setFormData({...formData, stock: Number(e.target.value)})} 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Kategori</label>
              <select 
                required 
                value={formData.categoryId} 
                onChange={e => setFormData({...formData, categoryId: e.target.value})} 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="" disabled>Kategori Seçin</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Alış Fiyatı</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={formData.purchasePrice} 
                onChange={e => setFormData({...formData, purchasePrice: Number(e.target.value)})} 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Satış Fiyatı</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={formData.unitPrice} 
                onChange={e => setFormData({...formData, unitPrice: Number(e.target.value)})} 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg" 
              />
            </div>
          </div>
          <button 
            type="submit" 
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all mt-4"
          >
            DEĞİŞİKLİKLERİ KAYDET
          </button>
        </form>
      </motion.div>
    </div>
  );
}
