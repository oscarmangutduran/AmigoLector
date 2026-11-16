import React, { useState, useCallback, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Platform, 
  ActivityIndicator, 
  Modal, 
  TextInput,
  ScrollView,
  Image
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
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal de crear sala
  const [isCreateModalVisible, setCreateModalVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [selectedFriendIds, setSelectedFriendIds] = useState<number[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // Modal rápido de invitación desde tarjeta de sala
  const [quickInviteRoom, setQuickInviteRoom] = useState<any | null>(null);
  const [quickInvitedIds, setQuickInvitedIds] = useState<number[]>([]);
  const [isQuickInviting, setIsQuickInviting] = useState(false);

  const [feedbackConfig, setFeedbackConfig] = useState<{
    visible: boolean;
    type: 'success' | 'error' | 'confirm';
    title?: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({ visible: false, type: 'success', message: '' });

  const showFeedback = (
    type: 'success' | 'error' | 'confirm', 
    message: string, 
    title?: string, 
    onConfirm?: () => void, 
    onCancel?: () => void
  ) => {
    setFeedbackConfig({ visible: true, type, message, title, onConfirm, onCancel });
  };
  const closeFeedback = () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
  };

  const handleDeleteRoomFromList = (roomId: number, roomName: string) => {
    showFeedback(
      'confirm',
      `¿Estás seguro de que deseas eliminar la sala "${roomName}"? Esta acción no se puede deshacer.`,
      'Eliminar Sala',
      () => confirmDeleteRoomFromList(roomId),
      () => closeFeedback()
    );
  };

  const confirmDeleteRoomFromList = async (roomId: number) => {
    closeFeedback();
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showFeedback('success', 'La sala ha sido eliminada con éxito.', 'Completado');
        fetchRoomsAndInvites();
      } else {
        showFeedback('error', data.error || 'No se pudo eliminar la sala', 'Aviso');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al eliminar la sala', 'Error');
    }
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

      const [invRes, roomsRes, friendsRes] = await Promise.all([
        fetch('http://localhost:4000/api/rooms/invitations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:4000/api/rooms', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:4000/api/friends', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      const invData = await invRes.json();
      if (invRes.ok) setInvitations(invData.data || []);

      const roomsData = await roomsRes.json();
      if (roomsRes.ok) setRooms(roomsData.data || []);

      const friendsData = await friendsRes.json();
      if (friendsRes.ok) setFriends(friendsData.data || []);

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

  const toggleFriendSelection = (friendId: number) => {
    if (selectedFriendIds.includes(friendId)) {
      setSelectedFriendIds(prev => prev.filter(id => id !== friendId));
    } else {
      setSelectedFriendIds(prev => [...prev, friendId]);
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
        body: JSON.stringify({ 
          name: newRoomName.trim(), 
          description: newRoomDesc.trim(),
          invitedUserIds: selectedFriendIds
        })
      });
      const data = await res.json();
      
      if (res.ok) {
        setCreateModalVisible(false);
        setNewRoomName('');
        setNewRoomDesc('');
        setSelectedFriendIds([]);
        fetchRoomsAndInvites();
        showFeedback('success', 'Sala de lectura creada con éxito.', '¡Excelente!');
      } else {
        showFeedback('error', data.error || 'Error al crear la sala', 'Error');
      }
    } catch (error) {
      showFeedback('error', 'Problema de conexión al crear sala', 'Error');
    } finally {
      setIsCreating(false);
    }
  };

  // Enviar invitación rápida desde modal de tarjeta
  const handleQuickInvite = async (receiverId: number) => {
    if (!quickInviteRoom) return;
    setIsQuickInviting(true);
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${quickInviteRoom.id}/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ receiverId })
      });
      const data = await res.json();
      if (res.ok) {
        setQuickInvitedIds(prev => [...prev, receiverId]);
      } else {
        showFeedback('error', data.error || 'Error al enviar invitación', 'Aviso');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al invitar', 'Error');
    } finally {
      setIsQuickInviting(false);
    }
  };

  const renderInvitation = ({ item }: { item: any }) => (
    <View style={styles.inviteCard}>
      <View style={styles.inviteHeader}>
        <View style={styles.inviteIconBox}>
          <Ionicons name="mail-unread" size={20} color={colors.primary} />
        </View>
        <View style={styles.inviteTextContent}>
          <Text style={styles.inviteSender}>Invitación de @{item.sender?.username || item.sender?.name}</Text>
          <Text style={styles.inviteRoomName}>{item.room?.name}</Text>
          {item.room?.book && (
            <Text style={styles.inviteBookName}>Libro: {item.room.book.title}</Text>
          )}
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
          <Ionicons name="checkmark" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
          <Text style={styles.btnAcceptText}>Unirme</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRoom = ({ item }: { item: any }) => (
    <View style={styles.roomCardWrapper}>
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

      {/* Botones en el pie de Tarjeta de Sala */}
      <View style={styles.roomCardFooter}>
        <TouchableOpacity 
          style={styles.cardInviteBtn}
          onPress={() => {
            setQuickInviteRoom(item);
            setQuickInvitedIds([]);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="person-add-outline" size={14} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.cardInviteBtnText}>Invitar amigos</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.cardDeleteBtn}
          onPress={() => handleDeleteRoomFromList(item.id, item.name)}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={14} color={colors.danger} style={{ marginRight: 4 }} />
          <Text style={styles.cardDeleteBtnText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Clubes & Salas</Text>
          <Text style={styles.headerSubtitle}>Tertulias literarias y debates</Text>
        </View>
        <TouchableOpacity 
          style={styles.createButton} 
          onPress={() => {
            setSelectedFriendIds([]);
            setCreateModalVisible(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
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
                  <View style={styles.invitationHeaderRow}>
                    <Text style={styles.sectionTitle}>Invitaciones Pendientes</Text>
                    <View style={styles.invitationBadge}>
                      <Text style={styles.invitationBadgeText}>{invitations.length}</Text>
                    </View>
                  </View>
                  {invitations.map(invite => (
                    <React.Fragment key={invite.id}>{renderInvitation({ item: invite })}</React.Fragment>
                  ))}
                </View>
              )}

              <View style={styles.myRoomsHeaderRow}>
                <Text style={styles.sectionTitle}>Mis Salas de Lectura</Text>
                <Text style={styles.sectionBadgeCount}>{rooms.length}</Text>
              </View>
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="chatbubbles-outline" size={36} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin salas activas</Text>
              <Text style={styles.emptyText}>
                Crea una sala para compartir con amigos o acepta una invitación para empezar a dialogar sobre tus libros favoritos.
              </Text>
              <TouchableOpacity 
                style={styles.emptyCreateBtn}
                onPress={() => setCreateModalVisible(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.emptyCreateBtnText}>Crear tu primera sala</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Modal Crear Sala con Selección de Amigos para Invitar */}
      <Modal 
        visible={isCreateModalVisible} 
        animationType="fade" 
        transparent
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Crear Sala de Lectura</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Reúne a tu comunidad de lectores para comentar capítulos y compartir reflexiones.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nombre de la Tertulia *</Text>
              <TextInput 
                style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                placeholder="Ej. Tertulia Novela Histórica, Club Sanderson..."
                placeholderTextColor={colors.darkMuted}
                value={newRoomName}
                onChangeText={setNewRoomName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Descripción o Enfoque (Opcional)</Text>
              <TextInput 
                style={[styles.inputArea, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                placeholder="¿De qué tratará la sala? ¿Qué libro están leyendo?..."
                placeholderTextColor={colors.darkMuted}
                multiline
                numberOfLines={3}
                value={newRoomDesc}
                onChangeText={setNewRoomDesc}
              />
            </View>

            {/* Selector de amigos para invitar en la creación */}
            {friends.length > 0 && (
              <View style={styles.friendsInviteSection}>
                <View style={styles.friendsInviteHeader}>
                  <Text style={styles.inputLabel}>Invitar Amigos Iniciales (Opcional)</Text>
                  {selectedFriendIds.length > 0 && (
                    <Text style={styles.selectedCountBadge}>{selectedFriendIds.length} seleccionados</Text>
                  )}
                </View>
                <ScrollView style={styles.friendsCheckList} nestedScrollEnabled>
                  {friends.map((friend) => {
                    const isSelected = selectedFriendIds.includes(friend.id);
                    return (
                      <TouchableOpacity
                        key={friend.id}
                        style={[styles.friendCheckRow, isSelected && styles.friendCheckRowActive]}
                        onPress={() => toggleFriendSelection(friend.id)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.friendCheckInfo}>
                          <Text style={styles.friendCheckName}>{friend.name}</Text>
                          <Text style={styles.friendCheckHandle}>@{friend.username || 'lector'}</Text>
                        </View>
                        <View style={[styles.checkboxCircle, isSelected && styles.checkboxCircleActive]}>
                          {isSelected && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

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
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSubmitText}>
                    Crear {selectedFriendIds.length > 0 ? `e Invitar (${selectedFriendIds.length})` : 'Sala'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Rápido de Invitación a Sala */}
      {quickInviteRoom && (
        <Modal 
          visible={!!quickInviteRoom} 
          animationType="fade" 
          transparent
          onRequestClose={() => setQuickInviteRoom(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Invitar Amigos</Text>
                  <Text style={styles.modalSubtitleRoom}>{quickInviteRoom.name}</Text>
                </View>
                <TouchableOpacity onPress={() => setQuickInviteRoom(null)}>
                  <Ionicons name="close" size={22} color={colors.cream} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalSubtitle}>
                Envía una invitación directa para que se sumen a esta sala de lectura.
              </Text>

              {friends.length === 0 ? (
                <View style={styles.emptyFriendsBox}>
                  <Ionicons name="people-outline" size={32} color={colors.darkMuted} />
                  <Text style={styles.emptyFriendsText}>Aún no tienes amigos agregados para invitar.</Text>
                </View>
              ) : (
                <ScrollView style={styles.quickInviteList}>
                  {friends.map((friend) => {
                    const alreadyInvited = quickInvitedIds.includes(friend.id);

                    return (
                      <View key={friend.id} style={styles.quickInviteRow}>
                        <View style={styles.quickInviteInfo}>
                          <Text style={styles.quickInviteName}>{friend.name}</Text>
                          <Text style={styles.quickInviteHandle}>@{friend.username || 'lector'}</Text>
                        </View>

                        {alreadyInvited ? (
                          <View style={styles.quickInvitedBadge}>
                            <Ionicons name="checkmark" size={13} color={colors.primary} style={{ marginRight: 4 }} />
                            <Text style={styles.quickInvitedBadgeText}>Enviada</Text>
                          </View>
                        ) : (
                          <TouchableOpacity 
                            style={styles.quickInviteActionBtn}
                            onPress={() => handleQuickInvite(friend.id)}
                            disabled={isQuickInviting}
                            activeOpacity={0.8}
                          >
                            <Ionicons name="send" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                            <Text style={styles.quickInviteActionText}>Invitar</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>
              )}

              <TouchableOpacity 
                style={styles.modalCloseBtn}
                onPress={() => setQuickInviteRoom(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCloseBtnText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      <FeedbackModal 
        visible={feedbackConfig.visible}
        type={feedbackConfig.type}
        title={feedbackConfig.title}
        message={feedbackConfig.message}
        onConfirm={feedbackConfig.onConfirm}
        onCancel={feedbackConfig.onCancel}
        onClose={closeFeedback}
        confirmText={feedbackConfig.type === 'confirm' ? 'Sí, continuar' : 'Aceptar'}
        cancelText="Cancelar"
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
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 4,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  invitationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  invitationBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginLeft: 8,
  },
  invitationBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  myRoomsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.2,
  },
  sectionBadgeCount: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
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
  inviteBookName: {
    fontSize: 11,
    color: colors.muted,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primary,
  },
  btnAcceptText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Tarjeta de Sala */
  roomCardWrapper: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
  },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  roomIconBox: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  roomInfo: {
    flex: 1,
    marginRight: 8,
  },
  roomName: {
    fontSize: 15,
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
    gap: 8,
  },
  membersChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
  },
  membersCount: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '500',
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
  roomCardFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surfaceHover,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardInviteBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  cardDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: borderRadius.xs,
    backgroundColor: 'rgba(197, 85, 85, 0.1)',
  },
  cardDeleteBtnText: {
    color: colors.danger,
    fontSize: 11,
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
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 8,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  emptyCreateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.cream,
  },
  modalSubtitleRoom: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.cream,
    fontSize: 13,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  inputArea: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.cream,
    fontSize: 13,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    minHeight: 70,
    textAlignVertical: 'top',
  },

  /* Checklist de amigos */
  friendsInviteSection: {
    marginBottom: 16,
  },
  friendsInviteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  selectedCountBadge: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  friendsCheckList: {
    maxHeight: 130,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  friendCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: borderRadius.xs,
    marginBottom: 4,
  },
  friendCheckRowActive: {
    backgroundColor: colors.primaryMuted,
  },
  friendCheckInfo: {
    flex: 1,
  },
  friendCheckName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.cream,
  },
  friendCheckHandle: {
    fontSize: 10,
    color: colors.muted,
  },
  checkboxCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
  },
  modalCancelText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    ...shadows.glow,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Modal Rápido de Invitación */
  emptyFriendsBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyFriendsText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 8,
  },
  quickInviteList: {
    maxHeight: 220,
    marginBottom: 16,
  },
  quickInviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  quickInviteInfo: {
    flex: 1,
    marginRight: 10,
  },
  quickInviteName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.cream,
  },
  quickInviteHandle: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  quickInviteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  quickInviteActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  quickInvitedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
  },
  quickInvitedBadgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  modalCloseBtn: {
    backgroundColor: colors.surfaceHover,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: colors.cream,
    fontSize: 13,
    fontWeight: '600',
  },
});
