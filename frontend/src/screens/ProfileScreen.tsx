import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, Modal } from 'react-native';
import { profileService, ProfileData } from '../services/profileService';
import { useAuthStore } from '../hooks/useAuthStore';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await profileService.getProfile();
      setProfileData(data);
    } catch (e) {
      Alert.alert('Error', 'No se pudo cargar el perfil');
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

  const handleDeleteAccount = () => {
    setDeleteModalVisible(true);
  };

  if (!profileData) {
    return <View style={styles.container}><Text>Cargando...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.name}>{profileData.user.name}</Text>
        <Text style={styles.email}>{profileData.user.email}</Text>
        {profileData.user.pin && (
          <Text style={styles.pinText}>PIN: {profileData.user.pin}</Text>
        )}
        <Text style={styles.friendsCount}>{profileData.friendsCount} Amigos</Text>
        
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent', padding: 20, paddingTop: 50 },
  header: { alignItems: 'center', marginBottom: 30 },
  name: { fontSize: 24, fontWeight: 'bold' },
  email: { color: '#666', marginTop: 5 },
  pinText: { color: '#1c2e4a', fontSize: 16, fontWeight: 'bold', marginTop: 8, backgroundColor: '#e2e8f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  friendsCount: { color: '#1c2e4a', fontWeight: 'bold', marginTop: 10 },
  logoutBtn: { marginTop: 15, padding: 10, backgroundColor: '#ffcccc', borderRadius: 8, width: 150, alignItems: 'center' },
  logoutBtnText: { color: '#cc0000', fontWeight: 'bold' },
  deleteAccountBtn: { marginTop: 20, padding: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cc0000', borderRadius: 8, width: 150, alignItems: 'center' },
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
