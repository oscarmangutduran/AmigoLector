import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  Image, 
  Modal,
  ActivityIndicator
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import ScreenWrapper from '../components/ScreenWrapper';
import WebImageCropper from '../components/WebImageCropper';
import { colors, borderRadius, shadows } from '../theme/colors';
import { useSmartBack } from '../hooks/useSmartBack';

export default function EditProfileScreen({ navigation, route }: any) {
  const handleGoBack = useSmartBack(navigation, 'MainTabs', { screen: 'Perfil' });
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [readingChallengeGoal, setReadingChallengeGoal] = useState('');
  const [favoriteGenres, setFavoriteGenres] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingWebImage, setPendingWebImage] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.profile) {
      const p = route.params.profile;
      setName(p.name || '');
      setBio(p.bio || '');
      setReadingChallengeGoal(p.readingChallengeGoal ? p.readingChallengeGoal.toString() : '');
      setFavoriteGenres(p.favoriteGenres || '');
      if (p.profilePhoto) {
        setProfilePhoto(p.profilePhoto);
      }
    }
  }, [route.params]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: Platform.OS !== 'web',
      aspect: [1, 1],
      quality: 0.5,
      base64: Platform.OS !== 'web',
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      if (Platform.OS === 'web') {
        setPendingWebImage(asset.uri);
      } else {
        setProfilePhoto(`data:image/jpeg;base64,${asset.base64}`);
      }
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
        
      if (!token) {
        setErrorMessage('No estás autenticado');
        setShowErrorModal(true);
        return;
      }

      const payload = { 
        name, 
        bio, 
        readingChallengeGoal: readingChallengeGoal ? parseInt(readingChallengeGoal) : 0, 
        favoriteGenres,
        profilePhoto
      };

      const res = await fetch('http://localhost:4000/api/users/profile', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      const responseData = await res.json();

      if (res.ok) {
        setShowSuccessModal(true);
      } else {
        setErrorMessage(responseData.error || responseData.message || 'No se pudo actualizar el perfil');
        setShowErrorModal(true);
      }
    } catch (error) {
      setErrorMessage('Error de Red: No se pudo conectar al servidor.');
      setShowErrorModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color={colors.cream} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Editar Perfil</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Avatar Edit Section */}
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={pickImage} style={styles.avatarTouchBox} activeOpacity={0.85}>
              <View style={styles.avatarBorder}>
                {profilePhoto ? (
                  <Image source={{ uri: profilePhoto }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons name="person" size={42} color={colors.muted} />
                  </View>
                )}
              </View>
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={14} color="#0B0E0B" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarLabel}>Toca para cambiar tu foto</Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nombre</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                <TextInput 
                  style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                  placeholder="Tu nombre"
                  placeholderTextColor={colors.darkMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Biografía</Text>
              <View style={[styles.inputContainer, styles.textAreaContainer]}>
                <TextInput 
                  style={[styles.inputField, styles.textAreaField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                  placeholder="Comparte tus autores preferidos o qué te inspira a leer..."
                  placeholderTextColor={colors.darkMuted}
                  multiline
                  numberOfLines={3}
                  value={bio}
                  onChangeText={setBio}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Reto de Lectura Anual (Libros)</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="trophy-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                <TextInput 
                  style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                  placeholder="Ej. 24"
                  placeholderTextColor={colors.darkMuted}
                  keyboardType="numeric"
                  value={readingChallengeGoal}
                  onChangeText={setReadingChallengeGoal}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Géneros Favoritos</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="bookmarks-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                <TextInput 
                  style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                  placeholder="Novela histórica, Ciencia ficción, Ensayo"
                  placeholderTextColor={colors.darkMuted}
                  value={favoriteGenres}
                  onChangeText={setFavoriteGenres}
                />
              </View>
              <Text style={styles.fieldHint}>Separa tus géneros favoritos con comas</Text>
            </View>

            {/* Save Button */}
            <TouchableOpacity 
              style={[styles.saveButton, isLoading && styles.buttonDisabled]} 
              onPress={handleSave}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#0B0E0B" />
              ) : (
                <Text style={styles.saveButtonText}>Guardar Cambios</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Web Image Cropper */}
      {pendingWebImage && (
        <WebImageCropper
          imageUri={pendingWebImage}
          onCropComplete={(croppedBase64) => {
            setProfilePhoto(croppedBase64);
            setPendingWebImage(null);
          }}
          onCancel={() => setPendingWebImage(null)}
        />
      )}

      {/* Success Modal */}
      <Modal 
        visible={showSuccessModal} 
        transparent 
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          handleGoBack();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.successIconBox}>
              <Ionicons name="checkmark-circle" size={48} color={colors.success} />
            </View>
            <Text style={styles.modalHeading}>Perfil Actualizado</Text>
            <Text style={styles.modalBodyText}>Tus datos se han guardado exitosamente.</Text>
            <TouchableOpacity 
              style={styles.modalConfirmBtn}
              onPress={() => {
                setShowSuccessModal(false);
                handleGoBack();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.modalConfirmText}>Continuar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal 
        visible={showErrorModal} 
        transparent 
        animationType="fade"
        onRequestClose={() => setShowErrorModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.errorIconBox}>
              <Ionicons name="alert-circle" size={48} color={colors.danger} />
            </View>
            <Text style={[styles.modalHeading, { color: colors.danger }]}>Ocurrió un error</Text>
            <Text style={styles.modalBodyText}>{errorMessage}</Text>
            <TouchableOpacity 
              style={[styles.modalConfirmBtn, { backgroundColor: colors.surfaceHover }]}
              onPress={() => setShowErrorModal(false)}
              activeOpacity={0.85}
            >
              <Text style={[styles.modalConfirmText, { color: colors.cream }]}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: 'center',
    marginVertical: 16,
  },
  avatarTouchBox: {
    position: 'relative',
  },
  avatarBorder: {
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 3,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 44,
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 44,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  avatarLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 8,
  },
  formCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  fieldGroup: {
    marginBottom: 18,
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
  textAreaContainer: {
    height: 90,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  fieldIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
  },
  textAreaField: {
    height: '100%',
    textAlignVertical: 'top',
  },
  fieldHint: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    ...shadows.glow,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  successIconBox: {
    marginBottom: 12,
  },
  errorIconBox: {
    marginBottom: 12,
  },
  modalHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 8,
  },
  modalBodyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  modalConfirmBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#0B0E0B',
    fontSize: 13,
    fontWeight: '700',
  },
});
