import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon,
  Clock,
  Plus,
  X,
  Edit,
  Trash2,
  Phone,
  Car,
  CheckCircle,
  XCircle,
  AlertCircle,
  Bell
} from 'lucide-react';
import { getAppointments, addAppointment, updateAppointment, deleteAppointment, getUserSettings, updateUserSettings } from '../lib/services';
import { Appointment, UserSettings } from '../types';
import { formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { scheduleAppointmentNotification, cancelAppointmentNotification } from '../lib/notificationService';
import { SmsService } from '../lib/smsService';

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [appointmentToDelete, setAppointmentToDelete] = useState<Appointment | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [errorModal, setErrorModal] = useState<{ show: boolean; message: string }>({ show: false, message: '' });

  useEffect(() => {
    const unsubAppointments = getAppointments(setAppointments);
    const unsubSettings = getUserSettings(setUserSettings);
    
    return () => {
      unsubAppointments();
      unsubSettings();
    };
  }, []);

  // Randevu zamanı geçince otomatik olarak durumunu "Tamamlandı" yap
  useEffect(() => {
    const interval = setInterval(async () => {
      const now = new Date();

      for (const appointment of appointments) {
        // Durum "Tamamlandı" veya "İptal" değilse ve randevu zamanı geçmişse
        if (appointment.status !== 'completed' && appointment.status !== 'cancelled') {
          const [hours, minutes] = appointment.appointmentTime.split(':');
          const appointmentDateTime = new Date(appointment.appointmentDate);
          appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          // Randevu zamanı geçmişse hemen "Tamamlandı" yap (15 dakika bekleme YOK)
          if (now >= appointmentDateTime) {
            console.log(`Otomatik: ${appointment.customerName} randevusu tamamlandı olarak işaretleniyor`);
            try {
              await updateAppointment(appointment.id!, {
                ...appointment,
                status: 'completed'
              });
              // Bildirim ID'sini iptal et
              await cancelAppointmentNotification(appointment.id!);
            } catch (error) {
              console.error('Otomatik durum güncelleme hatası:', error);
            }
          }
        }
      }
    }, 30000); // Her 30 saniyede kontrol et

    return () => clearInterval(interval);
  }, [appointments]);

  const filteredAppointments = appointments.filter(apt => 
    filterStatus === 'all' || apt.status === filterStatus
  );

  // Randevuları tarihe göre grupla
  const groupedAppointments = filteredAppointments.reduce((groups, apt) => {
    const date = apt.appointmentDate;
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(apt);
    return groups;
  }, {} as Record<string, Appointment[]>);

  // Durum önceliği: pending/confirmed üstte, completed/cancelled altta
  const getStatusPriority = (status: string) => {
    switch (status) {
      case 'pending': return 1;
      case 'confirmed': return 2;
      case 'cancelled': return 3;
      case 'completed': return 4;
      default: return 5;
    }
  };

  const handleDelete = async () => {
    if (!appointmentToDelete) return;
    const appointment = appointmentToDelete;

    setShowDeleteConfirm(false);
    setAppointmentToDelete(null);
    setAppointments(prevAppointments => prevAppointments.filter(apt => apt.id !== appointment.id));
    
    try {
      // Bildirimi iptal et
      await cancelAppointmentNotification(appointment.id!);
      
      // Randevuyu sil
      await deleteAppointment(appointment.id!);
    } catch (error) {
      setAppointments(prevAppointments => {
        if (prevAppointments.some(apt => apt.id === appointment.id)) {
          return prevAppointments;
        }
        return [appointment, ...prevAppointments];
      });
      alert('Randevu silinemedi, tekrar deneyin.');
      console.error('Randevu silme hatası:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'confirmed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <AlertCircle size={16} />;
      case 'confirmed': return <CheckCircle size={16} />;
      case 'completed': return <CheckCircle size={16} />;
      case 'cancelled': return <XCircle size={16} />;
      default: return <AlertCircle size={16} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Bekliyor';
      case 'confirmed': return 'Onaylandı';
      case 'completed': return 'Tamamlandı';
      case 'cancelled': return 'İptal';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 border-l-4 border-blue-600 pl-4">Randevular</h2>
          <p className="text-slate-500 mt-1">Müşteri randevularını yönetin ve takip edin.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-md"
        >
          <Plus size={18} />
          Yeni Randevu
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {[
          { value: 'all', label: 'Tümü', count: appointments.length },
          { value: 'pending', label: 'Bekliyor', count: appointments.filter(a => a.status === 'pending').length },
          { value: 'completed', label: 'Tamamlandı', count: appointments.filter(a => a.status === 'completed').length },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilterStatus(tab.value as any)}
            className={cn(
              "px-4 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap",
              filterStatus === tab.value
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            )}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Appointments List */}
      <div className="space-y-6">
        {Object.keys(groupedAppointments).length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-100 rounded-full mb-4">
              <CalendarIcon size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Henüz randevu yok</h3>
            <p className="text-slate-500 mb-4">Yeni randevu oluşturmak için yukarıdaki butona tıklayın</p>
          </div>
        ) : (
          Object.entries(groupedAppointments)
            .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
            .map(([date, dayAppointments]) => (
              <div key={date} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <CalendarIcon size={18} className="text-blue-600" />
                    {new Date(date).toLocaleDateString('tr-TR', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {dayAppointments
                    .sort((a, b) => {
                      // Önce duruma göre sırala (Bekliyor üstte, Tamamlandı altta)
                      const statusDiff = getStatusPriority(a.status) - getStatusPriority(b.status);
                      if (statusDiff !== 0) return statusDiff;
                      // Aynı durumdaysa saate göre sırala
                      return a.appointmentTime.localeCompare(b.appointmentTime);
                    })
                    .map((apt) => (
                      <motion.div
                        key={apt.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="flex items-center gap-2 text-blue-600 font-bold">
                                <Clock size={16} />
                                {apt.appointmentTime}
                              </div>
                              <div className={cn(
                                "px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 border",
                                getStatusColor(apt.status)
                              )}>
                                {getStatusIcon(apt.status)}
                                {getStatusText(apt.status)}
                              </div>
                            </div>
                            
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900">{apt.customerName}</span>
                                <span className="text-slate-400">•</span>
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Phone size={14} />
                                  <span className="text-sm">{apt.customerPhone}</span>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2 text-sm text-slate-600">
                                <Car size={14} />
                                <span className="font-medium">{apt.plate}</span>
                              </div>
                              
                              <p className="text-sm text-slate-700 mt-2">
                                <span className="font-medium">İşlem:</span> {apt.service}
                              </p>
                              
                              {apt.notes && (
                                <p className="text-xs text-slate-500 italic mt-1">
                                  Not: {apt.notes}
                                </p>
                              )}
                              
                              <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
                                <Bell size={12} />
                                <span>Hatırlatma: {apt.reminderHours} saat önce</span>
                                {apt.reminderSent && (
                                  <span className="text-green-600 font-medium">✓ Gönderildi</span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setEditingAppointment(apt)}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Düzenle"
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              onClick={() => {
                                setAppointmentToDelete(apt);
                                setShowDeleteConfirm(true);
                              }}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Sil"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>
            ))
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {(showAddModal || editingAppointment) && (
          <AppointmentModal
            appointment={editingAppointment}
            userSettings={userSettings}
            onClose={() => {
              setShowAddModal(false);
              setEditingAppointment(null);
            }}
            onShowError={(message) => setErrorModal({ show: true, message })}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && appointmentToDelete && (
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
              <div className="p-6 bg-red-600 text-white">
                <h3 className="text-xl font-bold">Randevuyu Sil</h3>
                <p className="text-red-100 text-sm mt-1">Bu işlem geri alınamaz</p>
              </div>
              
              <div className="p-6 space-y-4">
                <p className="text-slate-700">
                  <span className="font-bold">{appointmentToDelete.customerName}</span> için{' '}
                  <span className="font-bold">{new Date(appointmentToDelete.appointmentDate).toLocaleDateString('tr-TR')}</span>{' '}
                  tarihli randevuyu silmek istediğinize emin misiniz?
                </p>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setAppointmentToDelete(null);
                  }}
                  className="flex-1 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300 transition-colors"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors"
                >
                  Sil
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AppointmentModal({ appointment, userSettings, onClose, onShowError }: { 
  appointment: Appointment | null; 
  userSettings: UserSettings | null;
  onClose: () => void;
  onShowError: (message: string) => void;
}) {
  const [customerName, setCustomerName] = useState(appointment?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(appointment?.customerPhone || '');
  const [plate, setPlate] = useState(appointment?.plate || '');
  const [appointmentDate, setAppointmentDate] = useState(appointment?.appointmentDate || '');
  const [appointmentTime, setAppointmentTime] = useState(appointment?.appointmentTime || '');
  const [service, setService] = useState(appointment?.service || '');
  const [notes, setNotes] = useState(appointment?.notes || '');
  const [reminderHours, setReminderHours] = useState(
    appointment?.reminderHours ?? userSettings?.defaultReminderHours ?? 24
  );

  // Kullanıcının kayıtlı tercihlerini kullan, yoksa varsayılan true
  const [sendSms, setSendSms] = useState(
    userSettings?.sendAppointmentSms ?? true
  );
  const [sendReminderSms, setSendReminderSms] = useState(
    userSettings?.sendReminderNotification ?? true
  );
  const [loading, setLoading] = useState(false);

  // Modal açıldığında SMS'i etkinleştir
  React.useEffect(() => {
    if (appointment) {
      // Var olan randevuyu düzenlerken SMS göndermeyi etkinleştir
      setSendSms(true);
    }
  }, [appointment?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerName || !customerPhone || !plate || !appointmentDate || !appointmentTime || !service) {
      alert('Lütfen tüm zorunlu alanları doldurun');
      return;
    }

    setLoading(true);
    try {
      const appointmentData = {
        customerName,
        customerPhone,
        plate,
        appointmentDate,
        appointmentTime,
        service,
        notes,
        reminderHours,
        status: appointment?.status || 'pending'
      };

      // Kullanıcının SMS tercihlerini kaydet
      await updateUserSettings({
        sendAppointmentSms: sendSms,
        sendReminderNotification: sendReminderSms,
        defaultReminderHours: reminderHours
      });

      if (appointment) {
        // Güncelleme
        await updateAppointment(appointment.id!, appointmentData);
        

        
        // Bildirimi güncelle
        await cancelAppointmentNotification(appointment.id!);
        if (sendReminderSms && appointmentData.status !== 'cancelled' && appointmentData.status !== 'completed') {
          await scheduleAppointmentNotification({
            id: appointment.id!,
            ...appointmentData,
            userId: appointment.userId,
            reminderSent: false,
            createdAt: appointment.createdAt
          });
        }
      } else {
        // Yeni randevu
        const newId = await addAppointment(appointmentData);
        
        // Onay SMS'i gönder
        if (sendSms) {
          try {
            await SmsService.sendAppointmentConfirmation(
              customerName,
              customerPhone,
              appointmentDate,
              appointmentTime,
              service
            );
          } catch (smsError: any) {
            console.error('SMS gönderme hatası:', smsError);
            onShowError(smsError.message || 'SMS gönderilemedi!');
          }
        }
        
        // Hatırlatma bildirimi planla
        if (sendReminderSms) {
          await scheduleAppointmentNotification({
            id: newId,
            ...appointmentData,
            userId: '', // getUserId() ile alınacak
            reminderSent: false,
            createdAt: new Date().toISOString()
          });
        }
      }
      
      onClose();
    } catch (error) {
      console.error('Randevu kaydetme hatası:', error);
      const errorMsg = (error as any).message || 'Randevu kaydedilemedi!';
      onShowError(errorMsg);
    } finally {
      setLoading(false);
    }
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
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl relative w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="p-6 bg-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CalendarIcon size={24} />
            <div>
              <h3 className="text-xl font-bold">
                {appointment ? 'Randevuyu Düzenle' : 'Yeni Randevu'}
              </h3>
              <p className="text-blue-100 text-sm">Müşteri randevu bilgilerini girin</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Müşteri Adı *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ahmet Yılmaz"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Telefon *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="05551234567"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Plaka *
            </label>
            <input
              type="text"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="34 ABC 123"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Randevu Tarihi *
              </label>
              <input
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Randevu Saati *
              </label>
              <input
                type="time"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Yapılacak İşlem *
            </label>
            <input
              type="text"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Yağ değişimi, Fren bakımı, vb."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Hatırlatma Süresi *
            </label>
            <select
              value={reminderHours}
              onChange={(e) => setReminderHours(Number(e.target.value))}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value={1}>1 saat önce</option>
              <option value={2}>2 saat önce</option>
              <option value={3}>3 saat önce</option>
              <option value={6}>6 saat önce</option>
              <option value={12}>12 saat önce</option>
              <option value={24}>24 saat önce (1 gün)</option>
              <option value={48}>48 saat önce (2 gün)</option>
            </select>
          </div>



          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Notlar (Opsiyonel)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              rows={3}
              placeholder="Ek bilgiler..."
            />
          </div>

          {/* SMS Seçenekleri */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
            <h4 className="font-bold text-blue-900 flex items-center gap-2">
              <Phone size={16} />
              SMS Bildirimleri
            </h4>
            
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendSms}
                onChange={(e) => setSendSms(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Randevu onay SMS\'i gönder
                </p>
                <p className="text-xs text-slate-500">
                  Müşteriye randevu bilgileri SMS ile gönderilir
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendReminderSms}
                onChange={(e) => setSendReminderSms(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Hatırlatma bildirimi gönder
                </p>
                <p className="text-xs text-slate-500">
                  Randevu saatinden {reminderHours} saat önce telefona bildirim gelir
                </p>
              </div>
            </label>

            <div className="text-xs text-blue-700 bg-blue-100 p-2 rounded">
              <strong>Not:</strong> SMS'ler telefonunuzun kendi SMS hakkınızdan gönderilir (ücretsiz değildir)
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300 transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Kaydediliyor...' : appointment ? 'Güncelle' : 'Oluştur'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
