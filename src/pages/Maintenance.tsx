import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Wrench, 
  Droplet, 
  Filter, 
  Info,
  ChevronRight,
  Book
} from 'lucide-react';
import { getMaintenance } from '../lib/services';
import { MaintenanceInfo } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Maintenance() {
  const [data, setData] = useState<MaintenanceInfo[]>([]);
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');

  useEffect(() => {
    const unsub = getMaintenance(setData);
    return () => unsub();
  }, []);

  const brands = Array.from(new Set(data.map(i => i.brand))).sort();

  const filtered = data.filter(i => {
    const s = search.toLowerCase();
    const matchSearch = i.brand.toLowerCase().includes(s) || i.model.toLowerCase().includes(s) || i.engineType.toLowerCase().includes(s);
    const matchBrand = selectedBrand === 'all' || i.brand === selectedBrand;
    return matchSearch && matchBrand;
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-200 text-white">
          <Book size={32} />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Bakım Kataloğu</h2>
          <p className="text-slate-500">Motosiklet ve araç bakım periyotları, yağ kapasiteleri.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Katalogda ara (Marka, Model...)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>
        <select 
          value={selectedBrand}
          onChange={e => setSelectedBrand(e.target.value)}
          className="px-6 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-600"
        >
          <option value="all">Tüm Markalar</option>
          {brands.map(b => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Wrench size={64} className="rotate-12" />
            </div>

            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full ring-1 ring-blue-100">
                  {item.brand}
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-2">{item.model}</h3>
                <p className="text-sm font-medium text-slate-400">{item.engineType}</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Capacity section */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Filtreli</p>
                  <p className="text-sm font-black text-slate-700">{item.oilFilterWithChange} L</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Filtresiz</p>
                  <p className="text-sm font-black text-slate-700">{item.oilFilterNoChange} L</p>
                </div>
              </div>

              {/* Details List */}
              <div className="space-y-2">
                <DetailRow label="Yağ Türü" value={item.recommendedOilType} icon={Droplet} />
                <DetailRow label="Periyot (Süre)" value={item.oilChangePeriod} icon={Info} />
                <DetailRow label="Periyot (Km)" value={item.oilChangeKm} icon={Info} />
              </div>

              {/* Filters list */}
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <FilterChip label="Yağ Filtresi" value={item.oilFilter} />
                <FilterChip label="Hava Filtresi" value={item.airFilter} />
                <FilterChip label="Yakıt Filtresi" value={item.fuelFilter} />
              </div>
              
              {item.recommendedOilBrands && (
                <div className="text-[10px] text-slate-400 font-medium italic mt-2">
                  Önerilen: {item.recommendedOilBrands}
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center text-slate-400 italic">
            Katalogda eşleşen kayıt bulunamadı.
          </div>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value, icon: Icon }: { label: string, value: string | null, icon: any }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2">
      <Icon size={14} className="text-blue-500" />
      <span className="text-xs text-slate-600 font-medium">{label}:</span>
      <span className="text-xs text-slate-800 font-bold ml-auto">{value}</span>
    </div>
  );
}

function FilterChip({ label, value }: { label: string, value: string | null }) {
  if (!value || value === '-') return null;
  return (
    <div className="flex justify-between items-center text-[10px]">
      <span className="text-slate-400 font-bold uppercase">{label}</span>
      <span className="text-slate-700 font-bold tracking-tight">{value}</span>
    </div>
  );
}
