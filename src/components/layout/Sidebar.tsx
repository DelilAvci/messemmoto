import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  Package, 
  Settings, 
  ShoppingCart, 
  History, 
  Wrench,
  LayoutDashboard,
  LogOut,
  User,
  Menu,
  X,
  Users,
  StickyNote,
  Calendar
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import messemLogo from '../../assets/messem-logo.png';

const navItems = [
  { icon: LayoutDashboard, label: 'Panel', path: '/' },
  { icon: ShoppingCart, label: 'Satış Yap', path: '/sales' },
  { icon: Package, label: 'Stoklar', path: '/products' },
  { icon: Wrench, label: 'Bakım Kataloğu', path: '/maintenance' },
  { icon: History, label: 'Geçmiş İşlemler', path: '/history' },
  { icon: StickyNote, label: 'Notlar', path: '/notes' },
  { icon: Calendar, label: 'Randevular', path: '/appointments' },
  { icon: Users, label: 'Müşteri Portalı', path: '/customer-admin' },
];

export function Sidebar() {
  const { username, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  async function handleLogout() {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Çıkış yapılırken hata:', error);
    }
  }

  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-[60] bg-slate-900 text-white p-3 rounded-lg shadow-lg"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "w-64 h-screen bg-slate-900 text-slate-100 flex flex-col fixed left-0 top-0 z-50 transition-transform duration-300",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center justify-center mb-2">
            <img 
              src={messemLogo} 
              alt="Messem Motor" 
              className="h-16 w-auto object-contain"
            />
          </div>
          <p className="text-xs text-slate-400 text-center uppercase tracking-widest font-medium">Stok & Satış Takip</p>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-800 rounded-lg">
            <div className="bg-blue-600 p-2 rounded-lg">
              <User size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Kullanıcı</p>
              <p className="text-sm font-bold text-white truncate">{username}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={closeSidebar}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group text-sm font-medium",
                isActive 
                  ? "bg-blue-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.2)]" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              )}
            >
              <item.icon size={20} className={cn(
                "transition-transform duration-200 group-hover:scale-110",
                "group-[.active]:text-white"
              )} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 mt-auto">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors text-sm font-medium"
          >
            <LogOut size={20} />
            Çıkış Yap
          </button>
        </div>
      </aside>
    </>
  );
}
