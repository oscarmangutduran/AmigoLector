import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, shadows } from '../theme/colors';

interface FeedbackModalProps {
  visible: boolean;
  type: 'success' | 'error' | 'confirm';
  title?: string;
  message: string;
  onConfirm?: () => void;
  onClose?: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}

export default function FeedbackModal({ 
  visible, 
  type, 
  title, 
  message, 
  onConfirm, 
  onClose,
  onCancel, 
  confirmText, 
  cancelText 
}: FeedbackModalProps) {
  const isError = type === 'error';
  const isConfirm = type === 'confirm';
  
  const handleAction = () => {
    if (onClose) onClose();
    if (onConfirm) onConfirm();
  };
  
  const iconColor = isError ? colors.danger : (isConfirm ? colors.primary : colors.success);
  const iconName: keyof typeof Ionicons.glyphMap = isError 
    ? 'alert-circle' 
    : (isConfirm ? 'help-circle' : 'checkmark-circle');

  return (
    <Modal 
      visible={visible} 
      transparent 
      animationType="fade" 
      onRequestClose={() => {
        if (onCancel) onCancel();
        else if (onClose) onClose();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={[styles.iconCircle, { backgroundColor: `${iconColor}20`, borderColor: `${iconColor}40` }]}>
            <Ionicons name={iconName} size={36} color={iconColor} />
          </View>

          <Text style={styles.title}>
            {title || (isError ? 'Error' : (isConfirm ? 'Confirmación' : 'Éxito'))}
          </Text>
          <Text style={styles.message}>{message}</Text>
          
          <View style={styles.buttonsContainer}>
            {isConfirm && onCancel && (
              <TouchableOpacity 
                style={styles.cancelBtn} 
                onPress={onCancel}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>{cancelText || 'Cancelar'}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={[
                styles.confirmBtn, 
                isError && { backgroundColor: colors.danger },
                !isError && { backgroundColor: colors.primary, ...shadows.glow }
              ]} 
              onPress={handleAction}
              activeOpacity={0.85}
            >
              <Text style={[styles.confirmBtnText, isError && { color: '#FFFFFF' }]}>
                {confirmText || 'Aceptar'}
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  message: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 19,
    paddingHorizontal: 8,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cancelBtnText: {
    color: colors.muted,
    fontWeight: '600',
    fontSize: 13,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    color: '#0B0E0B',
    fontWeight: '700',
    fontSize: 13,
  },
});
