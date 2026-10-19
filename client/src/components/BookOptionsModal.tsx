import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  Alert, 
  Image, 
  Platform,
  ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, shadows } from '../theme/colors';

interface Book {
  id: number;
  title: string;
  author: string;
  coverUrl?: string;
}

interface UserBook {
  id: number;
  status: 'WANT_TO_READ' | 'READING' | 'COMPLETED';
  progress?: number;
  rating?: number;
  book: Book;
}

interface BookOptionsModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userToken: string;
  userBook: UserBook | null;
}

export default function BookOptionsModal({ visible, onClose, onSuccess, userToken, userBook }: BookOptionsModalProps) {
  const [status, setStatus] = useState<'WANT_TO_READ' | 'READING' | 'COMPLETED'>('WANT_TO_READ');
  const [rating, setRating] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (userBook) {
      setStatus(userBook.status);
      setRating(userBook.rating || 0);
      setShowDeleteConfirm(false);
    }
  }, [userBook]);

  const handleUpdateStatus = async () => {
    if (!userBook) return;

    if (status === 'COMPLETED' && rating === 0) {
      Alert.alert('Calificación requerida', 'Por favor, asigna una calificación en estrellas al libro terminado.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: any = { status };
      if (status === 'COMPLETED' && rating > 0) {
        payload.rating = rating;
      }

      const res = await fetch(`http://localhost:4000/api/books/${userBook.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        Alert.alert('Éxito', 'Estado del libro actualizado');
        onSuccess();
        onClose();
      } else {
        Alert.alert('Error', data.error || data.message || 'No se pudo actualizar el estado');
      }
    } catch (error) {
      Alert.alert('Error de Red', 'No se pudo conectar al servidor');
    } finally {
      setIsSaving(false);
    }
  };

  const performDelete = async () => {
    if (!userBook) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`http://localhost:4000/api/books/${userBook.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${userToken}`,
        },
      });

      if (res.ok) {
        onSuccess();
        onClose();
        setShowDeleteConfirm(false);
      } else {
        const data = await res.json();
        Alert.alert('Error', data.error || data.message || 'No se pudo eliminar el libro');
        setShowDeleteConfirm(false);
      }
    } catch (error) {
      Alert.alert('Error de Red', 'No se pudo conectar al servidor');
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!userBook) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeading}>Gestionar Lectura</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Book Info Summary */}
          <View style={styles.bookSummaryRow}>
            {userBook.book.coverUrl ? (
              <Image source={{ uri: userBook.book.coverUrl }} style={styles.coverImg} />
            ) : (
              <View style={styles.coverFallback}>
                <Ionicons name="book-outline" size={24} color={colors.primary} />
              </View>
            )}
            <View style={styles.summaryMeta}>
              <Text style={styles.summaryTitle} numberOfLines={2}>{userBook.book.title}</Text>
              <Text style={styles.summaryAuthor} numberOfLines={1}>{userBook.book.author}</Text>
            </View>
          </View>

          {!showDeleteConfirm ? (
            <>
              {/* Status Chips */}
              <Text style={styles.fieldLabel}>Cambiar Estado de Lectura</Text>
              <View style={styles.statusChipsRow}>
                <TouchableOpacity 
                  style={[styles.statusChip, status === 'WANT_TO_READ' && styles.statusChipActive]}
                  onPress={() => setStatus('WANT_TO_READ')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.statusChipText, status === 'WANT_TO_READ' && styles.statusChipTextActive]}>
                    Por Leer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.statusChip, status === 'READING' && styles.statusChipActive]}
                  onPress={() => setStatus('READING')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.statusChipText, status === 'READING' && styles.statusChipTextActive]}>
                    Leyendo
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.statusChip, status === 'COMPLETED' && styles.statusChipActive]}
                  onPress={() => setStatus('COMPLETED')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.statusChipText, status === 'COMPLETED' && styles.statusChipTextActive]}>
                    Terminado
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Rating Stars (If Completed) */}
              {status === 'COMPLETED' && (
                <View style={styles.ratingSection}>
                  <Text style={styles.fieldLabel}>Calificación personal</Text>
                  <View style={styles.starsWrapper}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TouchableOpacity 
                        key={star} 
                        onPress={() => setRating(star)} 
                        style={{ padding: 4 }}
                        activeOpacity={0.8}
                      >
                        <Ionicons 
                          name={star <= rating ? 'star' : 'star-outline'} 
                          size={28} 
                          color={colors.primary} 
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Primary Actions */}
              <TouchableOpacity 
                style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} 
                onPress={handleUpdateStatus}
                disabled={isSaving}
                activeOpacity={0.85}
              >
                {isSaving ? (
                  <ActivityIndicator color="#0B0E0B" />
                ) : (
                  <Text style={styles.saveBtnText}>Actualizar Estado</Text>
                )}
              </TouchableOpacity>

              {/* Delete Trigger */}
              <TouchableOpacity 
                style={styles.deleteTriggerBtn} 
                onPress={() => setShowDeleteConfirm(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} style={{ marginRight: 6 }} />
                <Text style={styles.deleteTriggerText}>Quitar de mi estantería</Text>
              </TouchableOpacity>
            </>
          ) : (
            /* Delete Confirmation Box */
            <View style={styles.deleteConfirmBox}>
              <View style={styles.deleteWarningIcon}>
                <Ionicons name="alert-circle-outline" size={36} color={colors.danger} />
              </View>
              <Text style={styles.deleteConfirmTitle}>¿Quitar libro de tu estantería?</Text>
              <Text style={styles.deleteConfirmSub}>
                Se eliminará el registro de lectura y tu calificación asociada.
              </Text>

              <View style={styles.deleteActionsRow}>
                <TouchableOpacity 
                  style={styles.cancelDeleteBtn} 
                  onPress={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelDeleteText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.confirmDeleteBtn, isDeleting && { opacity: 0.7 }]} 
                  onPress={performDelete}
                  disabled={isDeleting}
                  activeOpacity={0.85}
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.confirmDeleteText}>Sí, quitar</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 560 : '100%',
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.cream,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E130E',
    borderRadius: borderRadius.lg,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  coverImg: {
    width: 48,
    height: 72,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
  },
  coverFallback: {
    width: 48,
    height: 72,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryMeta: {
    flex: 1,
    marginLeft: 14,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
  },
  summaryAuthor: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 8,
  },
  statusChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  statusChipActive: {
    backgroundColor: colors.surfaceHover,
    borderColor: colors.primary,
  },
  statusChipText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  statusChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  ratingSection: {
    marginBottom: 20,
    alignItems: 'center',
  },
  starsWrapper: {
    flexDirection: 'row',
    marginTop: 6,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.glow,
  },
  saveBtnText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
  },
  deleteTriggerBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
  },
  deleteTriggerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  deleteConfirmBox: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteWarningIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(217, 83, 79, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  deleteConfirmTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 6,
  },
  deleteConfirmSub: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: 280,
  },
  deleteActionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
  },
  cancelDeleteText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.danger,
    alignItems: 'center',
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
