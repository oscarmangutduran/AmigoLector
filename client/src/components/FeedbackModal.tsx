import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FeedbackModalProps {
  visible: boolean;
  type: 'success' | 'error' | 'confirm';
  title?: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}

export default function FeedbackModal({ visible, type, title, message, onConfirm, onCancel, confirmText, cancelText }: FeedbackModalProps) {
  const isError = type === 'error';
  const isConfirm = type === 'confirm';
  const color = isError ? '#F44336' : (isConfirm ? '#F48342' : '#95AF9A');
  const iconName: keyof typeof Ionicons.glyphMap = isError ? 'alert-circle' : (isConfirm ? 'help-circle' : 'checkmark-circle');

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <Ionicons name={iconName} size={60} color={color} style={{ marginBottom: 16 }} />
          <Text style={styles.title}>{title || (isError ? 'Error' : (isConfirm ? 'Atención' : 'Éxito'))}</Text>
          <Text style={styles.message}>{message}</Text>
          
          <View style={styles.buttonsContainer}>
            {isConfirm && onCancel && (
              <TouchableOpacity style={[styles.button, { backgroundColor: '#F5F5F5', marginRight: 10 }]} onPress={onCancel}>
                <Text style={[styles.buttonText, { color: '#A0A59A' }]}>{cancelText || 'Cancelar'}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.button, { backgroundColor: color }]} onPress={onConfirm}>
              <Text style={[styles.buttonText, { color: isConfirm || isError ? '#FFF' : '#4A5043' }]}>{confirmText || 'Aceptar'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: {
    backgroundColor: '#262C21',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center'
  },
  message: {
    fontSize: 15,
    color: '#A0A59A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%'
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    fontWeight: 'bold',
    fontSize: 16
  }
});
