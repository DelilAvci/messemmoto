import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X,
  StickyNote,
  CheckCircle2,
  Circle,
  Bell,
  Calendar
} from 'lucide-react';
import { getNotes, addNote, updateNote, deleteNote } from '../lib/services';
import { Note } from '../types';
import { formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { NotificationService } from '../lib/notificationService';

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = getNotes(setNotes);
    return () => unsubscribe();
  }, []);

  // Bildirim servisini başlat
  useEffect(() => {
    NotificationService.initialize();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      const newNote = {
        title: title.trim(),
        content: content.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
        ...(dueDate && { dueDate: new Date(dueDate).toISOString() })
      };

      const noteId = await addNote(newNote);

      // Eğer tarih seçildiyse bildirim zamanla
      if (dueDate && noteId) {
        const notificationId = NotificationService.generateNotificationId(noteId);
        await NotificationService.scheduleNotification(
          notificationId,
          `📝 ${title.trim()}`,
          content.trim() || 'Bu notun tamamlanma tarihi geldi!',
          new Date(dueDate)
        );
      }

      setTitle('');
      setContent('');
      setDueDate('');
      setShowAddModal(false);
    } catch (error) {
      console.error('Not eklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote || !title.trim()) return;

    setLoading(true);
    try {
      const updates: any = {
        title: title.trim(),
        content: content.trim()
      };

      // Tarih güncellendiyse
      if (dueDate) {
        updates.dueDate = new Date(dueDate).toISOString();
        
        // Eski bildirimi iptal et ve yenisini zamanla
        const notificationId = NotificationService.generateNotificationId(editingNote.id);
        await NotificationService.cancelNotification(notificationId);
        await NotificationService.scheduleNotification(
          notificationId,
          `📝 ${title.trim()}`,
          content.trim() || 'Bu notun tamamlanma tarihi geldi!',
          new Date(dueDate)
        );
      } else if (editingNote.dueDate && !dueDate) {
        // Tarih kaldırıldıysa bildirimi iptal et
        const { deleteField } = await import('firebase/firestore');
        updates.dueDate = deleteField();
        const notificationId = NotificationService.generateNotificationId(editingNote.id);
        await NotificationService.cancelNotification(notificationId);
      }

      await updateNote(editingNote.id, updates);
      setTitle('');
      setContent('');
      setDueDate('');
      setEditingNote(null);
    } catch (error) {
      console.error('Not güncellenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async (note: Note) => {
    const newCompleted = !note.completed;
    
    // Optimistic update - önce UI'ı güncelle
    setNotes(prevNotes => 
      prevNotes.map(n => 
        n.id === note.id 
          ? { 
              ...n, 
              completed: newCompleted,
              completedAt: newCompleted ? new Date().toISOString() : undefined
            } 
          : n
      )
    );
    
    // Sonra veritabanını güncelle
    try {
      const updates: any = {
        completed: newCompleted
      };
      
      // Tamamlanıyorsa completedAt ekle, değilse alanı sil
      if (newCompleted) {
        updates.completedAt = new Date().toISOString();
      } else {
        // Firestore'da alanı silmek için deleteField kullan
        const { deleteField } = await import('firebase/firestore');
        updates.completedAt = deleteField();
      }
      
      await updateNote(note.id, updates);
    } catch (error) {
      console.error('Not durumu değiştirilirken hata:', error);
      // Hata olursa geri al
      setNotes(prevNotes => 
        prevNotes.map(n => 
          n.id === note.id 
            ? { ...n, completed: note.completed, completedAt: note.completedAt } 
            : n
        )
      );
    }
  };

  const handleDelete = async (note: Note) => {
    setDeletingNote(null);
    setNotes(prevNotes => prevNotes.filter(n => n.id !== note.id));

    try {
      // Bildirimi iptal et
      const notificationId = NotificationService.generateNotificationId(note.id);
      await NotificationService.cancelNotification(notificationId);
      
      await deleteNote(note.id);
    } catch (error) {
      console.error('Not silinirken hata:', error);
      setNotes(prevNotes => {
        if (prevNotes.some(n => n.id === note.id)) {
          return prevNotes;
        }
        return [note, ...prevNotes];
      });
      alert('Not silinemedi, tekrar deneyin.');
    }
  };

  const openEditModal = (note: Note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setDueDate(note.dueDate ? new Date(note.dueDate).toISOString().slice(0, 16) : '');
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingNote(null);
    setTitle('');
    setContent('');
    setDueDate('');
  };

  const activeNotes = notes.filter(n => !n.completed);
  const completedNotes = notes.filter(n => n.completed);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 border-l-4 border-purple-600 pl-4">
            Notlar
          </h2>
          <p className="text-slate-500 mt-1">Müşteri istekleri ve hatırlatmalar</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition-colors shadow-lg shadow-purple-200"
        >
          <Plus size={20} />
          Yeni Not
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-600 rounded-xl">
              <Circle size={24} className="text-white" />
            </div>
            <div>
              <p className="text-sm text-purple-600 font-medium">Tamamlanmamış Notlar</p>
              <p className="text-3xl font-black text-purple-900">{activeNotes.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-600 rounded-xl">
              <CheckCircle2 size={24} className="text-white" />
            </div>
            <div>
              <p className="text-sm text-green-600 font-medium">Tamamlanan</p>
              <p className="text-3xl font-black text-green-900">{completedNotes.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Notes */}
      {activeNotes.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-slate-900 mb-4">Tamamlanmamış Notlar</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {activeNotes.map((note) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => handleToggleComplete(note)}
                  className="bg-white border-2 border-purple-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer hover:border-purple-400"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-1">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full border-2 border-purple-400 bg-white" />
                      <h4 className="font-bold text-slate-900 line-clamp-1">{note.title}</h4>
                    </div>
                    <div className="flex gap-1 flex-shrink-0 ml-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(note);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingNote(note);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  {note.content && (
                    <p className="text-sm text-slate-600 mb-3 line-clamp-3 whitespace-pre-wrap">
                      {note.content}
                    </p>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">
                      <span className="font-medium">Oluşturulma:</span> {formatDate(note.createdAt)}
                    </p>
                    {note.dueDate && (
                      <p className="text-xs text-purple-600 font-medium flex items-center gap-1">
                        <Bell size={12} />
                        <span>Hedef:</span> {formatDate(note.dueDate)}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Completed Notes */}
      {completedNotes.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-slate-900 mb-4">Tamamlanan Notlar</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {completedNotes.map((note) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => handleToggleComplete(note)}
                  className="bg-white border-2 border-green-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all opacity-75 cursor-pointer hover:border-green-400"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-1">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                        <Check size={14} className="text-white" />
                      </div>
                      <h4 className="font-bold text-slate-600 line-through line-clamp-1">{note.title}</h4>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingNote(note);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0 ml-2"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  {note.content && (
                    <p className="text-sm text-slate-500 mb-3 line-clamp-3 line-through whitespace-pre-wrap">
                      {note.content}
                    </p>
                  )}
                  <div className="text-xs text-slate-400 space-y-0.5">
                    <p>
                      <span className="font-medium">Oluşturulma:</span> {formatDate(note.createdAt)}
                    </p>
                    {note.dueDate && (
                      <p className="text-purple-500 flex items-center gap-1">
                        <Calendar size={12} />
                        <span className="font-medium">Hedef:</span> {formatDate(note.dueDate)}
                      </p>
                    )}
                    {note.completedAt && (
                      <p className="text-green-600">
                        <span className="font-medium">Tamamlanma:</span> {formatDate(note.completedAt)}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Empty State */}
      {notes.length === 0 && (
        <div className="text-center py-16">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-purple-100 rounded-full mb-4">
            <StickyNote size={40} className="text-purple-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Henüz not yok</h3>
          <p className="text-slate-500 mb-6">İlk notunuzu ekleyerek başlayın</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition-colors"
          >
            <Plus size={20} />
            Yeni Not Ekle
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {(showAddModal || editingNote) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 bg-gradient-to-r from-purple-600 to-purple-700 text-white">
                <button
                  onClick={closeModal}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <StickyNote size={24} />
                  {editingNote ? 'Notu Düzenle' : 'Yeni Not'}
                </h3>
              </div>

              <form onSubmit={editingNote ? handleUpdate : handleAdd} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Başlık *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Örn: Müşteri X için parça siparişi"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    İçerik (Opsiyonel)
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Not detayları..."
                    rows={5}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                    <Bell size={16} className="text-purple-600" />
                    Hedef Tarih (Bildirim)
                  </label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Seçilen tarihte telefona bildirim gönderilecek (uygulama kapalı olsa bile)
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={loading || !title.trim()}
                    className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all"
                  >
                    {loading ? 'Kaydediliyor...' : editingNote ? 'Güncelle' : 'Ekle'}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    İptal
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingNote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeletingNote(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl relative w-full max-w-md overflow-hidden"
            >
              <div className="p-6 bg-gradient-to-r from-red-600 to-red-700 text-white">
                <button
                  onClick={() => setDeletingNote(null)}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <Trash2 size={24} />
                  Notu Sil
                </h3>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-sm text-red-800 font-medium mb-2">
                    Bu notu silmek istediğinizden emin misiniz?
                  </p>
                  <p className="text-sm text-red-600">
                    <span className="font-bold">"{deletingNote.title}"</span> kalıcı olarak silinecek.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(deletingNote)}
                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-all"
                  >
                    Evet, Sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingNote(null)}
                    className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    İptal
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
