import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform, ActivityIndicator, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import FeedbackModal from '../components/FeedbackModal';

export default function RoomsScreen({ navigation }: any) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estado para el modal de crear sala
  const [isCreateModalVisible, setCreateModalVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [feedbackConfig, setFeedbackConfig] = useState<{
    visible: boolean;
    type: 'success' | 'error' | 'confirm';
    title?: string;
    message: string;
    onConfirm?: () => void;
  }>({ visible: false, type: 'success', message: '' });

  const showFeedback = (type: 'success' | 'error' | 'confirm', message: string, title?: string, onConfirm?: () => void) => {
    setFeedbackConfig({ visible: true, type, message, title, onConfirm });
  };
  const closeFeedback = () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
    if (feedbackConfig.onConfirm) feedbackConfig.onConfirm();
  };

  const fetchRoomsAndInvites = useCallback(async () => {
    try {
      setLoading(true);
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      
      if (!token) {
        setLoading(false);
        return;
      }

      // Fetch Invitaciones
      const invRes = await fetch('http://localhost:4000/api/rooms/invitations', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const invData = await invRes.json();
      if (invRes.ok) setInvitations(invData.data);

      // Fetch Salas
      const roomsRes = await fetch('http://localhost:4000/api/rooms', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const roomsData = await roomsRes.json();
      if (roomsRes.ok) setRooms(roomsData.data);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchRoomsAndInvites();
    }, [fetchRoomsAndInvites])
  );

  const handleRespondInvite = async (inviteId: number, accept: boolean) => {
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/invitations/${inviteId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ accept })
      });
      const data = await res.json();
      if (res.ok) {
        showFeedback('success', data.message, 'Éxito', () => fetchRoomsAndInvites());
      } else {
        showFeedback('error', data.error || 'No se pudo procesar la invitación', 'Error');
      }
    } catch (error) {
      showFeedback('error', 'Problema de conexión', 'Error');
    }
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      showFeedback('error', 'El nombre de la sala es obligatorio', 'Atención');
      return;
    }
    
    setIsCreating(true);
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch('http://localhost:4000/api/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newRoomName, description: newRoomDesc })
      });
      const data = await res.json();
      
      if (res.ok) {
        setCreateModalVisible(false);
        setNewRoomName('');
        setNewRoomDesc('');
        fetchRoomsAndInvites();
      } else {
        showFeedback('error', data.error || 'Error al crear la sala', 'Error');
      }
    } catch (error) {
      showFeedback('error', 'Problema de conexión al crear sala', 'Error');
    } finally {
      setIsCreating(false);
    }
  };

  const renderInvitation = ({ item }: { item: any }) => (
    <View style={styles.inviteCard}>
      <View style={styles.inviteInfo}>
        <Ionicons name="mail-unread" size={24} color="#F48342" />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={styles.inviteTitle}>Invitación de @{item.sender?.username}</Text>
          <Text style={styles.inviteSubtitle}>Para unirte a: {item.room?.name}</Text>
        </View>
      </View>
      <View style={styles.inviteActions}>
        <TouchableOpacity style={styles.btnReject} onPress={() => handleRespondInvite(item.id, false)}>
          <Text style={styles.btnRejectText}>Rechazar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnAccept} onPress={() => handleRespondInvite(item.id, true)}>
          <Text style={styles.btnAcceptText}>Aceptar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRoom = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.roomCard}
      onPress={() => navigation.navigate('RoomDetail', { roomId: item.id })}
    >
      <View style={styles.roomIcon}>
        <Ionicons name="chatbubbles" size={28} color="#95AF9A" />
      </View>
      <View style={styles.roomInfo}>
        <Text style={styles.roomName}>{item.name}</Text>
        <Text style={styles.roomDesc} numberOfLines={1}>{item.description || 'Sin descripción'}</Text>
        <Text style={styles.roomMembers}>{item._count?.members || 1} miembros</Text>
      </View>
      <Ionicons name="chevron-forward" size={24} color="#CCC" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Salas de Lectura</Text>
      </View>

      <FlatList
        data={rooms}
        keyExtractor={item => item.id.toString()}
        renderItem={renderRoom}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No estás en ninguna sala aún.</Text>}
        ListHeaderComponent={
          <>
            {invitations.length > 0 && (
              <View style={styles.invitationsSection}>
                <Text style={styles.sectionTitle}>Invitaciones Pendientes ({invitations.length})</Text>
                <FlatList
                  data={invitations}
                  keyExtractor={item => item.id.toString()}
                  renderItem={renderInvitation}
                  scrollEnabled={false} // Está dentro de un header de otro list
                />
              </View>
            )}
            <Text style={styles.sectionTitle}>Mis Salas</Text>
          </>
        }
      />

      {/* Botón flotante para crear sala */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => setCreateModalVisible(true)}
      >
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>

      {/* Modal Crear Sala */}
      <Modal visible={isCreateModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Crear Nueva Sala</Text>
            
            <TextInput 
              style={styles.input}
              placeholder="Nombre de la sala"
              value={newRoomName}
              onChangeText={setNewRoomName}
            />
            
            <TextInput 
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              placeholder="Descripción (opcional)"
              multiline
              value={newRoomDesc}
              onChangeText={setNewRoomDesc}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.btnCancelModal} onPress={() => setCreateModalVisible(false)}>
                <Text style={styles.btnCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.btnSaveModal, isCreating && { opacity: 0.7 }]}
                onPress={handleCreateRoom}
                disabled={isCreating}
              >
                <Text style={styles.btnSaveText}>{isCreating ? 'Creando...' : 'Crear'}</Text>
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
        onConfirm={closeFeedback}
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#161913' },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#161913',
    borderBottomWidth: 1,
    borderBottomColor: '#EBE9E1',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  listContainer: { padding: 20, paddingBottom: 100 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12, marginTop: 10 },
  emptyText: { color: '#A0A59A', fontStyle: 'italic', textAlign: 'center', marginTop: 20 },
  
  // Invitations
  invitationsSection: { marginBottom: 20 },
  inviteCard: {
    backgroundColor: '#262C21',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F48342',
  },
  inviteInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  inviteTitle: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF' },
  inviteSubtitle: { fontSize: 13, color: '#A0A59A' },
  inviteActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  btnReject: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#F5F5F5' },
  btnRejectText: { color: '#F44336', fontWeight: 'bold' },
  btnAccept: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#EAE3D2' },
  btnAcceptText: { color: '#1A1A1A', fontWeight: 'bold' },

  // Rooms
  roomCard: {
    flexDirection: 'row',
    backgroundColor: '#262C21',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roomIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#1F241C', justifyContent: 'center', alignItems: 'center' },
  roomInfo: { flex: 1, marginLeft: 16 },
  roomName: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 4 },
  roomDesc: { fontSize: 13, color: '#A0A59A', marginBottom: 4 },
  roomMembers: { fontSize: 12, color: '#95AF9A', fontWeight: '600' },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#4A5043',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#262C21', borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20 },
  input: { backgroundColor: '#1F241C', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 10 },
  btnCancelModal: { padding: 12 },
  btnCancelText: { color: '#A0A59A', fontWeight: 'bold' },
  btnSaveModal: { backgroundColor: '#4A5043', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12 },
  btnSaveText: { color: '#FFF', fontWeight: 'bold' }
});
