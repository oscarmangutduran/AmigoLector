import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Platform, 
  ActivityIndicator, 
  Modal, 
  TextInput 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import FeedbackModal from '../components/FeedbackModal';
import { colors, borderRadius, shadows } from '../theme/colors';

export default function RoomsScreen({ navigation }: any) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal de crear sala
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
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      
      if (!token) {
        setLoading(false);
        return;
      }

      const [invRes, roomsRes] = await Promise.all([
        fetch('http://localhost:4000/api/rooms/invitations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:4000/api/rooms', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      const invData = await invRes.json();
      if (invRes.ok) setInvitations(invData.data || []);

      const roomsData = await roomsRes.json();
      if (roomsRes.ok) setRooms(roomsData.data || []);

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
        showFeedback('success', data.message, 'Completado', () => fetchRoomsAndInvites());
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
      <View style={styles.inviteHeader}>
        <View style={styles.inviteIconBox}>
          <Ionicons name="mail-unread-outline" size={20} color={colors.primary} />
        </View>
        <View style={styles.inviteTextContent}>
          <Text style={styles.inviteSender}>Invitación de @{item.sender?.username || item.sender?.name}</Text>
          <Text style={styles.inviteRoomName}>{item.room?.name}</Text>
        </View>
      </View>
      
      <View style={styles.inviteActions}>
        <TouchableOpacity 
          style={styles.btnReject} 
          onPress={() => handleRespondInvite(item.id, false)}
          activeOpacity={0.8}
        >
          <Text style={styles.btnRejectText}>Rechazar</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.btnAccept} 
          onPress={() => handleRespondInvite(item.id, true)}
          activeOpacity={0.85}
        >
          <Text style={styles.btnAcceptText}>Unirme</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRoom = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.roomCard}
      onPress={() => navigation.navigate('RoomDetail', { roomId: item.id })}
      activeOpacity={0.85}
    >
      <View style={styles.roomIconBox}>
        <Ionicons name="library" size={24} color={colors.primary} />
      </View>

      <View style={styles.roomInfo}>
        <Text style={styles.roomName}>{item.name}</Text>
        <Text style={styles.roomDesc} numberOfLines={2}>
          {item.description || 'Espacio de tertulia y lectura compartida.'}
        </Text>
        <View style={styles.roomMetaRow}>
          <View style={styles.membersChip}>
            <Ionicons name="people-outline" size={12} color={colors.muted} style={{ marginRight: 4 }} />
            <Text style={styles.membersCount}>{item._count?.members || 1} lectores</Text>
          </View>
          {item.book && (
            <View style={styles.bookChip}>
              <Ionicons name="book-outline" size={12} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.bookChipText} numberOfLines={1}>{item.book.title}</Text>
            </View>
          )}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </TouchableOpacity>
  );

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Clubes & Salas</Text>
          <Text style={styles.headerSubtitle}>Debate y lee en compañía</Text>
        </View>
        <TouchableOpacity 
          style={styles.createButton} 
          onPress={() => setCreateModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#0B0E0B" />
          <Text style={styles.createButtonText}>Nueva Sala</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando salas de lectura...</Text>
        </View>
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={item => item.id.toString()}
          renderItem={renderRoom}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {invitations.length > 0 && (
                <View style={styles.invitationsSection}>
                  <Text style={styles.sectionTitle}>Invitaciones Pendientes ({invitations.length})</Text>
                  {invitations.map(invite => (
                    <React.Fragment key={invite.id}>{renderInvitation({ item: invite })}</React.Fragment>
                  ))}
                </View>
              )}
              <Text style={styles.sectionTitle}>Salas de Lectura Activas ({rooms.length})</Text>
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="chatbubbles-outline" size={40} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No te has unido a ninguna sala</Text>
              <Text style={styles.emptySubtitle}>
                Crea una sala para comentar tu libro favorito con tus amigos o espera una invitación.
              </Text>
              <TouchableOpacity 
                style={styles.createFirstBtn}
                onPress={() => setCreateModalVisible(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="add-circle-outline" size={18} color="#0B0E0B" style={{ marginRight: 6 }} />
                <Text style={styles.createFirstBtnText}>Crear una sala ahora</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Create Room Modal */}
      <Modal visible={isCreateModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Crear Sala de Lectura</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Crea un espacio para comentar lecturas en curso con tus amigos.
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Nombre de la sala *</Text>
              <TextInput 
                style={[styles.modalInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                placeholder="Ej. Club de Novela Histórica"
                placeholderTextColor={colors.darkMuted}
                value={newRoomName}
                onChangeText={setNewRoomName}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Descripción (opcional)</Text>
              <TextInput 
                style={[styles.modalInput, styles.textArea, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                placeholder="¿De qué tratará la sala o qué libro leerán?"
                placeholderTextColor={colors.darkMuted}
                multiline
                numberOfLines={3}
                value={newRoomDesc}
                onChangeText={setNewRoomDesc}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.modalCancelBtn} 
                onPress={() => setCreateModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalSubmitBtn, isCreating && { opacity: 0.7 }]} 
                onPress={handleCreateRoom}
                disabled={isCreating}
                activeOpacity={0.85}
              >
                {isCreating ? (
                  <ActivityIndicator size="small" color="#0B0E0B" />
                ) : (
                  <Text style={styles.modalSubmitText}>Crear Sala</Text>
                )}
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
        onClose={closeFeedback}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.cream,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  createButtonText: {
    color: '#0B0E0B',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 4,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  invitationsSection: {
    marginBottom: 20,
  },
  inviteCard: {
    backgroundColor: 'rgba(229, 169, 59, 0.08)',
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inviteIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  inviteTextContent: {
    flex: 1,
  },
  inviteSender: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  inviteRoomName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    marginTop: 2,
  },
  inviteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  btnReject: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceHover,
    marginRight: 8,
  },
  btnRejectText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  btnAccept: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primary,
  },
  btnAcceptText: {
    color: '#0B0E0B',
    fontSize: 12,
    fontWeight: '700',
  },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  roomIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  roomInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  roomName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
  },
  roomDesc: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 3,
    lineHeight: 17,
  },
  roomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  membersChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F130F',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    marginRight: 8,
  },
  membersCount: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
  },
  bookChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    maxWidth: 160,
  },
  bookChipText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconBox: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 280,
  },
  createFirstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  createFirstBtnText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 18,
  },
  modalInputGroup: {
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.cream,
    fontSize: 14,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    marginRight: 10,
  },
  modalCancelText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.glow,
  },
  modalSubmitText: {
    color: '#0B0E0B',
    fontSize: 13,
    fontWeight: '700',
  },
});
