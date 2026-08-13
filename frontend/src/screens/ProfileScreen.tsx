import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, Modal, Image, TextInput, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { profileService, ProfileData } from '../services/profileService';
import { useAuthStore } from '../hooks/useAuthStore';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isEditingPreferences, setIsEditingPreferences] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [isGenreLimitModalVisible, setGenreLimitModalVisible] = useState(false);

  const AVAILABLE_GENRES = [
    'Ficción', 'No Ficción', 'Fantasía', 'Ciencia Ficción', 'Misterio', 
    'Romance', 'Terror', 'Thriller', 'Biografía', 'Historia', 
    'Autoayuda', 'Poesía', 'Aventura', 'Clásicos', 'Novela Histórica'
  ];

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await profileService.getProfile();
      setProfileData(data);
      if (data.user.bookPreferences) {
        setSelectedGenres(data.user.bookPreferences.split(',').filter(Boolean));
      } else {
        setSelectedGenres([]);
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo cargar el perfil');
    }
  };

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos para cambiar la imagen de perfil.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setIsUploadingImage(true);
        const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
        
        await profileService.updateProfile({ profilePicture: base64Image });
        await loadProfile(); // Recargar para actualizar la foto en la UI
        Alert.alert('¡Éxito!', 'Foto de perfil actualizada correctamente.');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar la foto de perfil.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSavePreferences = async () => {
    try {
      await profileService.updateProfile({ bookPreferences: selectedGenres.join(',') });
      setIsEditingPreferences(false);
      await loadProfile();
    } catch (error) {
      Alert.alert('Error', 'No se pudieron guardar las preferencias.');
    }
  };

  const executeDelete = async () => {
    try {
      await profileService.deleteAccount();
      logout();
    } catch (e) {
      if (Platform.OS === 'web') {
        window.alert('No se pudo eliminar la cuenta');
      } else {
        Alert.alert('Error', 'No se pudo eliminar la cuenta');
      }
    }
  };

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genre));
    } else {
      if (selectedGenres.length >= 3) {
        setGenreLimitModalVisible(true);
        return;
      }
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const handleDeleteAccount = () => {
    setDeleteModalVisible(true);
  };

  if (!profileData) {
    return <View style={styles.container}><Text>Cargando...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handlePickImage} disabled={isUploadingImage} style={styles.profileImageContainer}>
          {profileData.user.profilePicture ? (
            <Image source={{ uri: profileData.user.profilePicture }} style={styles.profileImage} />
          ) : (
            <View style={styles.profileImagePlaceholder}>
              <Text style={styles.profileImageText}>{profileData.user.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          {isUploadingImage && (
            <View style={styles.uploadingOverlay}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.name}>{profileData.user.name}</Text>
        <Text style={styles.email}>{profileData.user.email}</Text>
        {profileData.user.pin && (
          <Text style={styles.pinText}>PIN: {profileData.user.pin}</Text>
        )}
        <Text style={styles.friendsCount}>{profileData.friendsCount} Amigos</Text>
      </View>

      <View style={styles.preferencesSection}>
        <View style={styles.preferencesHeader}>
          <Text style={styles.sectionTitle}>Preferencias de Lectura</Text>
          {!isEditingPreferences ? (
            <TouchableOpacity onPress={() => setIsEditingPreferences(true)}>
              <Text style={styles.editBtnText}>Editar</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {isEditingPreferences ? (
          <View>
            <View style={styles.genresContainer}>
              {AVAILABLE_GENRES.map(genre => {
                const isSelected = selectedGenres.includes(genre);
                return (
                  <TouchableOpacity 
                    key={genre} 
                    style={[styles.genreChip, isSelected && styles.genreChipSelected]}
                    onPress={() => toggleGenre(genre)}
                  >
                    <Text style={[styles.genreChipText, isSelected && styles.genreChipTextSelected]}>{genre}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.genreLimitText}>{selectedGenres.length}/3 géneros seleccionados</Text>

            <View style={styles.preferencesActions}>
              <TouchableOpacity onPress={() => {
                setIsEditingPreferences(false);
                setSelectedGenres(profileData.user.bookPreferences ? profileData.user.bookPreferences.split(',').filter(Boolean) : []);
              }} style={styles.cancelPrefBtn}>
                <Text style={styles.cancelPrefText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSavePreferences} style={styles.savePrefBtn}>
                <Text style={styles.savePrefText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.genresContainer}>
            {selectedGenres.length > 0 ? (
              selectedGenres.map(genre => (
                <View key={genre} style={[styles.genreChip, styles.genreChipSelected]}>
                  <Text style={styles.genreChipTextSelected}>{genre}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.preferencesBody}>
                Aún no has seleccionado tus géneros favoritos.
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.dangerZone}>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.deleteAccountBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteAccountBtnText}>Eliminar Cuenta</Text>
        </TouchableOpacity>
      </View>

      <Modal
        animationType="fade"
        transparent={true}
        visible={isDeleteModalVisible}
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Eliminar Cuenta</Text>
            <Text style={styles.modalText}>
              ¿Estás seguro de que deseas eliminar tu cuenta? Esta acción no se puede deshacer y perderás todos tus datos de forma permanente.
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalCancelBtn]} 
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalDeleteBtn]} 
                onPress={() => {
                  setDeleteModalVisible(false);
                  executeDelete();
                }}
              >
                <Text style={styles.modalDeleteBtnText}>Sí, eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={isGenreLimitModalVisible}
        onRequestClose={() => setGenreLimitModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Límite alcanzado</Text>
            <Text style={styles.modalText}>
              Solo puedes seleccionar hasta un máximo de 3 géneros literarios.
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, { backgroundColor: '#1c2e4a' }]} 
                onPress={() => setGenreLimitModalVisible(false)}
              >
                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Entendido</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent', padding: 20, paddingTop: 50 },
  header: { alignItems: 'center', marginBottom: 30 },
  profileImageContainer: { width: 100, height: 100, borderRadius: 50, marginBottom: 15, position: 'relative', overflow: 'hidden', backgroundColor: '#e2e8f0', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  profileImage: { width: '100%', height: '100%', borderRadius: 50 },
  profileImagePlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', backgroundColor: '#1c2e4a' },
  profileImageText: { color: '#fff', fontSize: 40, fontWeight: 'bold' },
  uploadingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  name: { fontSize: 24, fontWeight: 'bold' },
  email: { color: '#666', marginTop: 5 },
  pinText: { color: '#1c2e4a', fontSize: 16, fontWeight: 'bold', marginTop: 8, backgroundColor: '#e2e8f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  friendsCount: { color: '#1c2e4a', fontWeight: 'bold', marginTop: 10 },
  
  preferencesSection: { backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 30, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  preferencesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1c2e4a' },
  editBtnText: { color: '#4a90e2', fontWeight: 'bold' },
  preferencesBody: { color: '#555', fontSize: 15, lineHeight: 22 },
  genresContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 5 },
  genreChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  genreChipSelected: { backgroundColor: '#1c2e4a', borderColor: '#1c2e4a' },
  genreChipText: { color: '#64748b', fontSize: 14, fontWeight: '500' },
  genreChipTextSelected: { color: '#ffffff', fontWeight: 'bold' },
  genreLimitText: { color: '#64748b', fontSize: 12, marginTop: 10, textAlign: 'right' },
  preferencesActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10, gap: 10 },
  cancelPrefBtn: { padding: 8, paddingHorizontal: 15, borderRadius: 6, backgroundColor: '#e2e8f0' },
  cancelPrefText: { color: '#555', fontWeight: 'bold' },
  savePrefBtn: { padding: 8, paddingHorizontal: 15, borderRadius: 6, backgroundColor: '#1c2e4a' },
  savePrefText: { color: '#fff', fontWeight: 'bold' },

  dangerZone: { alignItems: 'center', marginTop: 'auto', marginBottom: 20 },
  logoutBtn: { marginTop: 15, padding: 10, backgroundColor: '#ffcccc', borderRadius: 8, width: 200, alignItems: 'center' },
  logoutBtnText: { color: '#cc0000', fontWeight: 'bold' },
  deleteAccountBtn: { marginTop: 20, padding: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cc0000', borderRadius: 8, width: 200, alignItems: 'center' },
  deleteAccountBtnText: { color: '#cc0000', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 400, backgroundColor: '#fff', borderRadius: 16, padding: 25, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#1c2e4a', marginBottom: 15 },
  modalText: { fontSize: 16, color: '#333', textAlign: 'center', marginBottom: 25, lineHeight: 22 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', gap: 15 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  modalCancelBtn: { backgroundColor: '#e2e8f0' },
  modalCancelBtnText: { color: '#1c2e4a', fontWeight: 'bold', fontSize: 16 },
  modalDeleteBtn: { backgroundColor: '#cc0000' },
  modalDeleteBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
