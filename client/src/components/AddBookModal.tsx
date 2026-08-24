import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';

interface AddBookModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userToken: string;
}

export default function AddBookModal({ visible, onClose, onSuccess, userToken }: AddBookModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('WANT_TO_READ');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title || !author) {
      Alert.alert('Error', 'Por favor ingresa al menos el título y el autor.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          title,
          author,
          description,
          status,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        Alert.alert('Éxito', 'Libro agregado a tu colección');
        onSuccess();
        handleClose();
      } else {
        Alert.alert('Error', data.error || data.message || 'No se pudo agregar el libro');
      }
    } catch (error) {
      Alert.alert('Error de Red', 'No se pudo conectar al servidor');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setAuthor('');
    setDescription('');
    setStatus('WANT_TO_READ');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Agregar Libro</Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Título *</Text>
              <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Ej. Cien años de soledad" />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Autor *</Text>
              <TextInput style={styles.input} value={author} onChangeText={setAuthor} placeholder="Ej. Gabriel García Márquez" />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Descripción / Notas</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                value={description} 
                onChangeText={setDescription} 
                multiline 
                numberOfLines={3} 
                placeholder="Opcional"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Estado de Lectura</Text>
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
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity 
              style={[styles.submitButton, isLoading && { opacity: 0.7 }]} 
              onPress={handleSubmit}
              disabled={isLoading}
            >
              <Text style={styles.submitButtonText}>{isLoading ? 'Guardando...' : 'Guardar Libro'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: '#F9F8F3',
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
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4A5043',
  },
  closeButton: {
    fontSize: 24,
    color: '#888',
    padding: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#4A5043',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E3D6',
    borderRadius: 8,
    padding: 12,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E6E3D6',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  statusButtonActive: {
    backgroundColor: '#5C6053',
    borderColor: '#5C6053',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4A5043',
  },
  statusTextActive: {
    color: '#FFFFFF',
  },
  footer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E6E3D6',
  },
  submitButton: {
    backgroundColor: '#4A5043',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
