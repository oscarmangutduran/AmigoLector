import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, ActivityIndicator, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import FeedbackModal from '../components/FeedbackModal';

export default function RoomDetailScreen({ route, navigation }: any) {
  const { roomId } = route.params;
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [isInviteModalVisible, setInviteModalVisible] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  const [feedbackConfig, setFeedbackConfig] = useState<{
    visible: boolean;
    type: 'success' | 'error' | 'confirm';
    title?: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({ visible: false, type: 'success', message: '' });

  const showFeedback = (type: 'success' | 'error' | 'confirm', message: string, title?: string, onConfirm?: () => void, onCancel?: () => void) => {
    setFeedbackConfig({ visible: true, type, message, title, onConfirm, onCancel });
  };
  
  const closeFeedback = () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
    if (feedbackConfig.onConfirm && feedbackConfig.type !== 'confirm') {
      feedbackConfig.onConfirm();
    }
  };

  const handleConfirmAction = () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
    if (feedbackConfig.onConfirm) {
      feedbackConfig.onConfirm();
    }
  };

  const fetchRoomDetails = useCallback(async () => {
    try {
      setLoading(true);
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRoom(data.data);
      } else {
        showFeedback('error', data.error || 'No se pudo cargar la sala', 'Error', () => navigation.goBack());
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [roomId, navigation]);

  const openInviteModal = async () => {
    setInviteModalVisible(true);
    try {
      setLoadingFriends(true);
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch('http://localhost:4000/api/friends', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setFriends(data.data);
      }
    } catch (e) {
      console.log('Error fetching friends', e);
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleInvite = async (receiverId: number) => {
    setIsInviting(true);
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ receiverId })
      });
      const data = await res.json();
      
      if (res.ok) {
        showFeedback('success', 'Invitación enviada correctamente', 'Éxito');
        setInviteModalVisible(false);
      } else {
        showFeedback('error', data.error || 'Error al invitar', 'Error');
      }
    } catch (error) {
      showFeedback('error', 'Problema de conexión al invitar', 'Error');
    } finally {
      setIsInviting(false);
    }
  };

  const handleDeleteRoom = () => {
    showFeedback(
      'confirm',
      '¿Estás seguro de que deseas eliminar esta sala? Esta acción es irreversible.',
      'Eliminar Sala',
      confirmDeleteRoom,
      () => setFeedbackConfig(prev => ({ ...prev, visible: false }))
    );
  };

  const confirmDeleteRoom = async () => {
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        showFeedback('success', 'Sala eliminada exitosamente', 'Éxito', () => navigation.goBack());
      } else {
        const data = await res.json();
        showFeedback('error', data.error || 'No se pudo eliminar la sala', 'Error');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al eliminar', 'Error');
    }
  };

  const renderMember = ({ item }: { item: any }) => (
    <View style={styles.memberCard}>
      <View style={styles.memberAvatar}>
        <Text style={styles.memberAvatarText}>{(item.user?.name || item.user?.username || 'U').charAt(0).toUpperCase()}</Text>
      </View>
      <View>
        <Text style={styles.memberName}>{item.user?.name || item.user?.username}</Text>
        <Text style={styles.memberRole}>{item.userId === room.creatorId ? 'Creador' : 'Miembro'}</Text>
      </View>
    </View>
  );

  if (loading || !room) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{room.name}</Text>
        
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={openInviteModal} style={styles.headerButton}>
            <Ionicons name="person-add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          {room.isCreator && (
            <TouchableOpacity onPress={handleDeleteRoom} style={styles.headerButton}>
              <Ionicons name="trash" size={22} color="#F44336" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.infoDesc}>{room.description || 'Sin descripción.'}</Text>
        </View>

        <Text style={styles.sectionTitle}>Miembros ({room.members?.length})</Text>
        <FlatList
          data={room.members}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMember}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>

      {/* Modal Invitar */}
      <Modal visible={isInviteModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Invitar Amigos</Text>
            <Text style={styles.modalSubtitle}>Selecciona un amigo para enviarle una invitación.</Text>
            
            {loadingFriends ? (
              <ActivityIndicator size="small" color="#FFFFFF" style={{ marginVertical: 20 }} />
            ) : friends.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#A0A59A', marginVertical: 20 }}>No tienes amigos agregados.</Text>
            ) : (
              <FlatList
                data={friends}
                keyExtractor={(item) => item.id.toString()}
                style={{ width: '100%', marginBottom: 16 }}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.friendItem} onPress={() => handleInvite(item.id)} disabled={isInviting}>
                    <View style={[styles.memberAvatar, { width: 32, height: 32, marginRight: 10 }]}>
                      <Text style={[styles.memberAvatarText, { fontSize: 14 }]}>{(item.name || item.username || 'U').charAt(0).toUpperCase()}</Text>
                    </View>
                    <Text style={[styles.memberName, { flex: 1 }]}>{item.name || item.username}</Text>
                    <Ionicons name="send" size={20} color={isInviting ? '#CCC' : '#95AF9A'} />
                  </TouchableOpacity>
                )}
              />
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.btnCancelModal} onPress={() => setInviteModalVisible(false)}>
                <Text style={styles.btnCancelText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <FeedbackModal
        visible={feedbackConfig.visible}
        type={feedbackConfig.type}
        title={feedbackConfig.title}
        message={feedbackConfig.message}
        onConfirm={feedbackConfig.type === 'confirm' ? handleConfirmAction : closeFeedback}
        onCancel={feedbackConfig.onCancel}
        confirmText={feedbackConfig.type === 'confirm' ? 'Eliminar' : 'Aceptar'}
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#161913' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#161913',
    borderBottomWidth: 1,
    borderBottomColor: '#EBE9E1',
  },
  headerButton: { padding: 8, marginHorizontal: -4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginHorizontal: 12 },
  
  content: { padding: 20, flex: 1 },
  infoCard: { backgroundColor: '#262C21', padding: 16, borderRadius: 12, marginBottom: 24, borderWidth: 1, borderColor: '#EBE9E1' },
  infoDesc: { color: '#A0A59A', fontSize: 14, lineHeight: 20 },
  
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  
  memberCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#262C21', padding: 12, borderRadius: 12, marginBottom: 8 },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EAE3D2', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  memberAvatarText: { color: '#1A1A1A', fontWeight: 'bold', fontSize: 16 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  memberRole: { fontSize: 12, color: '#A0A59A' },
  
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F0E6'
  },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#262C21', borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: '#A0A59A', marginBottom: 20 },
  input: { backgroundColor: '#1F241C', borderRadius: 12, padding: 16, marginBottom: 20, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  btnCancelModal: { padding: 12 },
  btnCancelText: { color: '#A0A59A', fontWeight: 'bold' },
  btnSaveModal: { backgroundColor: '#4A5043', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12 },
  btnSaveText: { color: '#FFF', fontWeight: 'bold' }
});
