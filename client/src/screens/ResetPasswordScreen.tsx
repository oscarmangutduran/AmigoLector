import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  Alert, 
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import { colors, borderRadius, shadows } from '../theme/colors';
import { useSmartBack } from '../hooks/useSmartBack';

export default function ResetPasswordScreen({ route, navigation }: any) {
  const { email } = route.params || {};
  const handleGoBack = useSmartBack(navigation, 'Login');
  
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleReset = async () => {
    if (!code || !newPassword) {
      Alert.alert('Campos requeridos', 'Por favor, ingresa el código de 6 dígitos y tu nueva contraseña.');
      return;
    }

    if (code.trim().length !== 6) {
      Alert.alert('Código incorrecto', 'El código de seguridad debe tener exactamente 6 dígitos.');
      return;
    }

    setIsLoading(true);
    setSuccessMessage('');
    try {
      const res = await fetch('http://localhost:4000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: code.trim(), newPassword }),
      });

      const data = await res.json();
      
      if (res.ok) {
        setSuccessMessage('¡Contraseña restablecida con éxito! Redirigiendo...');
        setTimeout(() => {
          navigation.navigate('Login');
        }, 1800);
      } else {
        Alert.alert('Error', data.error || 'Código inválido o expirado.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Back button */}
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={handleGoBack}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.cream} />
            <Text style={styles.backButtonText}>Volver al Login</Text>
          </TouchableOpacity>

          <View style={styles.card}>
            <View style={styles.header}>
              <View style={styles.iconCircle}>
                <Ionicons name="shield-checkmark-outline" size={28} color={colors.primary} />
              </View>
              <Text style={styles.title}>Nueva Contraseña</Text>
              <Text style={styles.subtitle}>
                Hemos enviado un código a {email ? <Text style={{ color: colors.cream, fontWeight: '700' }}>{email}</Text> : 'tu correo'}.
              </Text>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Código de 6 dígitos</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="keypad-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                  <TextInput 
                    style={[styles.inputField, styles.codeInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                    placeholder="123456"
                    placeholderTextColor={colors.darkMuted}
                    keyboardType="number-pad"
                    maxLength={6}
                    value={code}
                    onChangeText={setCode}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nueva Contraseña</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                  <TextInput 
                    style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                    placeholder="Mínimo 6 caracteres"
                    placeholderTextColor={colors.darkMuted}
                    secureTextEntry={!showPassword}
                    value={newPassword}
                    onChangeText={setNewPassword}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons 
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                      size={18} 
                      color={colors.muted} 
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.primaryButton, isLoading && styles.buttonDisabled]} 
                onPress={handleReset}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#0B0E0B" />
                ) : (
                  <Text style={styles.primaryButtonText}>Actualizar Contraseña</Text>
                )}
              </TouchableOpacity>

              {successMessage ? (
                <View style={styles.successBanner}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} style={{ marginRight: 8 }} />
                  <Text style={styles.successText}>{successMessage}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: 24,
    flexGrow: 1,
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHover,
  },
  backButtonText: {
    color: colors.cream,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },
  card: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  formContainer: {
    width: '100%',
  },
  fieldGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    height: 48,
  },
  fieldIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
  },
  codeInput: {
    letterSpacing: 4,
    fontSize: 16,
    fontWeight: '700',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.glow,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(78, 154, 104, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(78, 154, 104, 0.3)',
    borderRadius: borderRadius.md,
    padding: 12,
    marginTop: 16,
  },
  successText: {
    flex: 1,
    color: colors.success,
    fontSize: 13,
    fontWeight: '600',
  },
});
