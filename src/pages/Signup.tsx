import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, AlertCircle, CheckCircle } from 'lucide-react';
import { isBrowser } from '../lib/platform';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  // Check if accessed from browser
  useEffect(() => {
    if (isBrowser()) {
      // Redirect to customer portal if accessed from browser
      navigate('/customer', { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!email || !username || !password || !confirmPassword) {
      return setError('Lütfen tüm alanları doldurun');
    }

    if (password !== confirmPassword) {
      return setError('Şifreler eşleşmiyor');
    }

    if (username.length < 3) {
      return setError('Kullanıcı adı en az 3 karakter olmalıdır');
    }

    // Kullanıcı adı kontrolü (sadece harf, rakam ve alt çizgi)
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return setError('Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir');
    }

    try {
      setError('');
      setLoading(true);
      await signup(email, password, username);
      navigate('/');
    } catch (err: any) {
      console.error('Kayıt hatası:', err);
      if (err.message === 'Bu kullanıcı adı zaten kullanılıyor') {
        setError('Bu kullanıcı adı zaten kullanılıyor');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Bu email adresi zaten kullanılıyor');
      } else if (err.code === 'auth/invalid-email') {
        setError('Geçersiz email adresi');
      } else if (err.code === 'auth/weak-password') {
        setError('Şifre en az 6 karakter olmalıdır');
      } else {
        setError('Kayıt olurken bir hata oluştu: ' + (err.message || 'Bilinmeyen hata'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        <div className="flex items-center justify-center mb-8">
          <div className="bg-green-600 p-4 rounded-2xl shadow-lg">
            <UserPlus size={32} className="text-white" />
          </div>
        </div>

        <h2 className="text-3xl font-bold text-center text-slate-900 mb-2">Kayıt Ol</h2>
        <p className="text-center text-slate-500 mb-8">Yeni hesap oluşturun</p>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
              placeholder="ornek@email.com"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Kullanıcı Adı
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
              placeholder="kullaniciadi"
              disabled={loading}
            />
            <p className="text-xs text-slate-500 mt-1">Sadece harf, rakam ve alt çizgi kullanabilirsiniz</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Şifre
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
              placeholder="••••••••"
              disabled={loading}
            />
            <p className="text-xs text-slate-500 mt-1">Firebase minimum 6 karakter gerektirir</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Şifre Tekrar
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Kayıt Yapılıyor...' : 'Kayıt Ol'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-slate-600">
            Zaten hesabınız var mı?{' '}
            <Link
              to="/login"
              className="font-bold text-green-600 hover:text-green-700 transition-colors"
            >
              Giriş Yap
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
