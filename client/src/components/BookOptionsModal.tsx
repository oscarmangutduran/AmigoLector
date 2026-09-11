import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Alert, Image, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
    }
  }, [userBook]);

  const handleUpdateStatus = async () => {
    if (!userBook) return;

    if (status === 'COMPLETED' && rating === 0) {
      Alert.alert('Valoración requerida', 'Por favor, asigna una valoración al libro terminado.');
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
        Alert.alert('Éxito', 'Estado actualizado correctamente');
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

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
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
        setShowDeleteConfirm(false); // Reset state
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

  const renderStars = () => {
    return (
      <View style={styles.ratingContainer}>
        <Text style={styles.ratingLabel}>Valora tu lectura:</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => {
            let iconName: 'star' | 'star-half-outline' | 'star-outline' = 'star-outline';
            if (rating >= star) iconName = 'star';
            else if (rating >= star - 0.5) iconName = 'star-half-outline';

            return (
              <View key={star} style={styles.starWrapper}>
                <Ionicons 
                  name={iconName} 
                  size={36} 
                  color={rating >= star - 0.5 ? '#F5A623' : '#E6E3D6'} 
                  style={styles.starIcon}
                />
                <TouchableOpacity 
                  style={styles.starHalfLeft} 
                  onPress={() => setRating(star - 0.5)} 
                />
                <TouchableOpacity 
                  style={styles.starHalfRight} 
                  onPress={() => setRating(star)} 
                />
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (!userBook) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {showDeleteConfirm ? (
            <View style={styles.confirmContainer}>
              <View style={styles.warningIconContainer}>
                <Ionicons name="warning-outline" size={48} color="#FF3B30" />
              </View>
              <Text style={styles.confirmTitle}>¿Eliminar libro?</Text>
              <Text style={styles.confirmText}>
                Estás a punto de eliminar "{userBook.book.title}" de tu colección. Esta acción no se puede deshacer.
              </Text>
              <View style={styles.confirmButtons}>
                <TouchableOpacity 
                  style={styles.cancelConfirmButton} 
                  onPress={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                >
                  <Text style={styles.cancelConfirmText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.deleteConfirmButton} 
                  onPress={performDelete}
                  disabled={isDeleting}
                >
                  <Text style={styles.deleteConfirmText}>{isDeleting ? 'Eliminando...' : 'Sí, eliminar'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Opciones del Libro</Text>
                <TouchableOpacity onPress={() => { onClose(); setShowDeleteConfirm(false); }}>
                  <Text style={styles.closeButton}>✕</Text>
                </TouchableOpacity>
              </View>
          
          <View style={styles.bookInfoContainer}>
            {userBook.book.coverUrl ? (
              <Image source={{ uri: userBook.book.coverUrl }} style={styles.bookCover} />
            ) : (
              <View style={[styles.bookCover, styles.bookCoverPlaceholder]}>
                <Ionicons name="book" size={32} color="#A0A0A0" />
              </View>
            )}
            <View style={styles.bookTextInfo}>
              <Text style={styles.bookTitle} numberOfLines={2}>{userBook.book.title}</Text>
              <Text style={styles.bookAuthor} numberOfLines={1}>{userBook.book.author}</Text>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Cambiar estado:</Text>
            <View style={styles.statusContainer}>
              <TouchableOpacity 
                style={[styles.statusButton, status === 'WANT_TO_READ' && styles.statusButtonActive]}
                onPress={() => setStatus('WANT_TO_READ')}
              >
                <Text style={[styles.statusText, status === 'WANT_TO_READ' && styles.statusTextActive]}>Quiero Leer</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusButton, status === 'READING' && styles.statusButtonActive]}
                onPress={() => setStatus('READING')}
              >
                <Text style={[styles.statusText, status === 'READING' && styles.statusTextActive]}>Leyendo</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusButton, status === 'COMPLETED' && styles.statusButtonActive]}
                onPress={() => setStatus('COMPLETED')}
              >
                <Text style={[styles.statusText, status === 'COMPLETED' && styles.statusTextActive]}>Terminado</Text>
              </TouchableOpacity>
            </View>
          </View>

          {status === 'COMPLETED' && renderStars()}

          <View style={styles.footer}>
            <TouchableOpacity 
              style={[styles.submitButton, isSaving && { opacity: 0.7 }]} 
              onPress={handleUpdateStatus}
              disabled={isSaving || isDeleting}
            >
              <Text style={styles.submitButtonText}>{isSaving ? 'Guardando...' : 'Guardar Cambios'}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.deleteButton, isDeleting && { opacity: 0.7 }]} 
              onPress={handleDeleteClick}
              disabled={isSaving || isDeleting}
            >
              <Ionicons name="trash-outline" size={20} color="#FF3B30" style={{ marginRight: 8 }} />
              <Text style={styles.deleteButtonText}>Eliminar de mi colección</Text>
            </TouchableOpacity>
          </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0F0F13',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  closeButton: {
    fontSize: 24,
    color: '#8A8A8E',
    padding: 8,
  },
  bookInfoContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: '#1C1C22',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2C2C35',
  },
  bookCover: {
    width: 60,
    height: 90,
    borderRadius: 6,
  },
  bookCoverPlaceholder: {
    backgroundColor: '#141418',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookTextInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bookAuthor: {
    fontSize: 14,
    color: '#8A8A8E',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2C2C35',
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#1C1C22',
  },
  statusButtonActive: {
    backgroundColor: '#F0B576',
    borderColor: '#5C6053',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statusTextActive: {
    color: '#FFFFFF',
  },
  ratingContainer: {
    marginTop: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  starIcon: {
    marginHorizontal: 0,
  },
  starWrapper: {
    position: 'relative',
    width: 36,
    height: 36,
    marginHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  starHalfLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    zIndex: 1,
  },
  starHalfRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    zIndex: 1,
  },
  footer: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2C2C35',
    paddingTop: 16,
  },
  submitButton: {
    backgroundColor: '#4A5043',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD6D6',
  },
  deleteButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: 'bold',
  },
  confirmContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  warningIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  confirmText: {
    fontSize: 15,
    color: '#8A8A8E',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelConfirmButton: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#141418',
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  deleteConfirmButton: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    alignItems: 'center',
  },
  deleteConfirmText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
});
