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
  Image, 
  ScrollView, 
  ImageBackground, 
  StatusBar,
  ActivityIndicator
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, shadows } from '../theme/colors';
import { useSmartBack } from '../hooks/useSmartBack';

export default function RegisterScreen({ navigation }: any) {
  const handleGoBack = useSmartBack(navigation, 'Login');
  const [formData, setFormData] = useState({
    name: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    location: ''
  });
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita permiso para acceder a la galería.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setProfilePhoto(`data:image/jpeg;base64,${asset.base64}`);
    }
  };

  const handleRegister = async () => {
    if (!formData.name || !formData.lastName || !formData.email || !formData.password) {
      Alert.alert('Campos requeridos', 'Por favor, completa los campos obligatorios (Nombre, Apellido, Correo y Contraseña).');
      return;
    }

    setIsLoading(true);
    try {
      const payload: any = { ...formData };
      if (!payload.location) delete payload.location;
      if (profilePhoto) payload.profilePhoto = profilePhoto;

      const res = await fetch('http://localhost:4000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      
      if (res.ok) {
        Alert.alert('¡Bienvenido!', 'Tu cuenta ha sido creada con éxito.');
        navigation.navigate('Login');
      } else {
        Alert.alert('Error', data.error || 'No se pudo crear la cuenta.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={require('../../assets/login_bg.jpg')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.cardContainer}>
              {/* Back Button */}
              <TouchableOpacity 
                style={styles.backButton} 
                onPress={handleGoBack}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={18} color={colors.cream} />
                <Text style={styles.backButtonText}>Volver al Inicio</Text>
              </TouchableOpacity>

              {/* Brand Header */}
              <View style={styles.brandHeader}>
                <View style={styles.logoBadge}>
                  <Image source={require('../../assets/logo.png')} style={styles.logoImage} />
                </View>
                <Text style={styles.brandTitle}>Únete a AmigoLector</Text>
                <Text style={styles.brandSubtitle}>Crea tu perfil y comparte tu pasión por la lectura</Text>
              </View>

              {/* Navigation Tabs */}
              <View style={styles.tabBar}>
                <TouchableOpacity 
                  style={styles.tabInactive} 
                  onPress={handleGoBack}
                  activeOpacity={0.8}
                >
                  <Text style={styles.tabInactiveText}>Iniciar Sesión</Text>
                </TouchableOpacity>
                <View style={styles.tabActive}>
                  <Text style={styles.tabActiveText}>Registrarse</Text>
                </View>
              </View>

              {/* Avatar Selector */}
              <View style={styles.avatarSection}>
                <TouchableOpacity onPress={handlePickImage} style={styles.avatarButton} activeOpacity={0.8}>
                  {profilePhoto ? (
                    <Image source={{ uri: profilePhoto }} style={styles.avatarImage} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Ionicons name="camera-outline" size={26} color={colors.primary} />
                    </View>
                  )}
                  <View style={styles.avatarBadgeAdd}>
                    <Ionicons name="add" size={14} color="#0B0E0B" />
                  </View>
                </TouchableOpacity>
                <Text style={styles.avatarHint}>Foto de perfil (opcional)</Text>
              </View>

              {/* Form Inputs */}
              <View style={styles.formContainer}>
                <View style={styles.rowFields}>
                  <View style={[styles.fieldGroup, { flex: 1, marginRight: 6 }]}>
                    <Text style={styles.fieldLabel}>Nombre *</Text>
                    <View style={styles.inputContainer}>
                      <TextInput 
                        style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="Juan"
                        placeholderTextColor={colors.darkMuted}
                        value={formData.name}
                        onChangeText={(t) => setFormData({...formData, name: t})}
                      />
                    </View>
                  </View>
                  <View style={[styles.fieldGroup, { flex: 1, marginLeft: 6 }]}>
                    <Text style={styles.fieldLabel}>Apellido *</Text>
                    <View style={styles.inputContainer}>
                      <TextInput 
                        style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="Pérez"
                        placeholderTextColor={colors.darkMuted}
                        value={formData.lastName}
                        onChangeText={(t) => setFormData({...formData, lastName: t})}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Nombre de usuario</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="at-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="juanperez"
                      placeholderTextColor={colors.darkMuted}
                      autoCapitalize="none"
                      value={formData.username}
                      onChangeText={(t) => setFormData({...formData, username: t})}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Correo Electrónico *</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="ejemplo@correo.com"
                      placeholderTextColor={colors.darkMuted}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={formData.email}
                      onChangeText={(t) => setFormData({...formData, email: t})}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Localidad (Opcional)</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="location-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="Ej. Madrid, España"
                      placeholderTextColor={colors.darkMuted}
                      value={formData.location}
                      onChangeText={(t) => setFormData({...formData, location: t})}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Contraseña *</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="Mínimo 6 caracteres"
                      placeholderTextColor={colors.darkMuted}
                      secureTextEntry={!showPassword}
                      value={formData.password}
                      onChangeText={(t) => setFormData({...formData, password: t})}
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

                {/* Primary Button */}
                <TouchableOpacity 
                  style={[styles.primaryButton, isLoading && styles.buttonDisabled]} 
                  onPress={handleRegister}
                  disabled={isLoading}
                  activeOpacity={0.85}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#0B0E0B" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Crear mi cuenta</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Footer */}
              <View style={styles.cardFooter}>
                <Text style={styles.footerPrompt}>¿Ya tienes una cuenta? </Text>
                <TouchableOpacity onPress={handleGoBack}>
                  <Text style={styles.footerLink}>Inicia Sesión</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 14, 11, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: 'rgba(19, 24, 19, 0.94)',
    borderRadius: borderRadius.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  backButtonText: {
    color: colors.cream,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(229, 169, 59, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
    marginBottom: 10,
  },
  logoImage: {
    width: 38,
    height: 38,
    resizeMode: 'contain',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.4,
  },
  brandSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0F130F',
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabActive: {
    flex: 1,
    backgroundColor: colors.surfaceHover,
    paddingVertical: 9,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  tabActiveText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  tabInactive: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabInactiveText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '500',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarButton: {
    position: 'relative',
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  avatarImage: {
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  avatarPlaceholder: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#161C16',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBadgeAdd: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarHint: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 6,
  },
  formContainer: {
    width: '100%',
  },
  rowFields: {
    flexDirection: 'row',
  },
  fieldGroup: {
    marginBottom: 16,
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
    height: 46,
  },
  fieldIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    ...shadows.glow,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  footerPrompt: {
    fontSize: 13,
    color: colors.muted,
  },
  footerLink: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
});
