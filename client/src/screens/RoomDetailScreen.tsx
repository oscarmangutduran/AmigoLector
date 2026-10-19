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
  Image, 
  TextInput 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import FeedbackModal from '../components/FeedbackModal';
import { colors, borderRadius, shadows } from '../theme/colors';
import { useSmartBack } from '../hooks/useSmartBack';

export default function RoomDetailScreen({ route, navigation }: any) {
  const { roomId } = route.params;
  const handleGoBack = useSmartBack(navigation, 'MainTabs', { screen: 'Salas' });
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Estado para el modal de invitación
  const [isInviteModalVisible, setInviteModalVisible] = useState(false);
  const [invitingId, setInvitingId] = useState<number | null>(null);
  const [friends, setFriends] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'search'>('friends');
  const [pendingInvitedIds, setPendingInvitedIds] = useState<number[]>([]);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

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
  };

  const fetchRoomDetails = useCallback(async () => {
    try {
      setLoading(true);
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRoom(data.data);
        if (data.data?.invitations) {
          const ids = data.data.invitations.map((inv: any) => inv.receiverId);
          setPendingInvitedIds(ids);
        }
      } else {
        showFeedback('error', data.error || 'No se pudo cargar la sala', 'Error', handleGoBack);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [roomId, handleGoBack]);

  useFocusEffect(
    useCallback(() => {
      fetchRoomDetails();
    }, [fetchRoomDetails])
  );

  const openInviteModal = async () => {
    setInviteModalVisible(true);
    setSearchQuery('');
    setNoticeMessage(null);
    try {
      setLoadingFriends(true);
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch('http://localhost:4000/api/friends', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setFriends(data.data || []);
      }
    } catch (e) {
      console.log('Error fetching friends', e);
    } finally {
      setLoadingFriends(false);
    }
  };

  // Buscar usuarios por nombre o @username
  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/friends/search?q=${encodeURIComponent(text.trim())}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSearchResults(data.data || []);
      }
    } catch (e) {
      console.log('Error buscando usuarios:', e);
    } finally {
      setSearching(false);
    }
  };

  // Enviar invitación directa a un usuario
  const handleInvite = async (receiverId: number, receiverName: string) => {
    setInvitingId(receiverId);
    setNoticeMessage(null);
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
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
        setPendingInvitedIds(prev => [...prev, receiverId]);
        setNoticeMessage(`¡Invitación enviada a ${receiverName}!`);
      } else {
        showFeedback('error', data.error || 'Error al enviar invitación', 'Aviso');
      }
    } catch (error) {
      showFeedback('error', 'Problema de conexión al invitar', 'Error');
    } finally {
      setInvitingId(null);
    }
  };

  const handleDeleteRoom = () => {
    showFeedback(
      'confirm',
      '¿Estás seguro de que deseas eliminar esta sala de lectura? Esta acción no se puede deshacer y se eliminarán todas las tertulias y actividades asociadas.',
      'Eliminar Sala',
      confirmDeleteRoom,
      () => setFeedbackConfig(prev => ({ ...prev, visible: false }))
    );
  };

  const handleLeaveRoom = () => {
    showFeedback(
      'confirm',
      '¿Deseas salir de esta sala de lectura? Dejarás de formar parte de este club.',
      'Salir de la Sala',
      confirmLeaveRoom,
      () => setFeedbackConfig(prev => ({ ...prev, visible: false }))
    );
  };

  const confirmDeleteRoom = async () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
    try {
      setLoading(true);
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (res.ok) {
        showFeedback('success', 'La sala ha sido eliminada exitosamente.', 'Completado', handleGoBack);
      } else {
        showFeedback('error', data.error || 'No se pudo eliminar la sala', 'Aviso');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al eliminar la sala', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const confirmLeaveRoom = async () => {
    setFeedbackConfig(prev => ({ ...prev, visible: false }));
    try {
      setLoading(true);
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}/leave`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (res.ok) {
        showFeedback('success', 'Has salido de la sala de lectura.', 'Hasta pronto', handleGoBack);
      } else {
        showFeedback('error', data.error || 'No se pudo salir de la sala', 'Aviso');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al salir de la sala', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const isMember = (userId: number) => {
    return room?.members?.some((m: any) => m.userId === userId || m.user?.id === userId);
  };

  const isInvited = (userId: number) => {
    return pendingInvitedIds.includes(userId);
  };

  const renderMember = ({ item }: { item: any }) => {
    const isCreator = item.userId === room.creatorId;

    return (
      <View style={styles.memberCard}>
        {item.user?.profilePhoto ? (
          <Image source={{ uri: item.user.profilePhoto }} style={styles.memberAvatarImg} />
        ) : (
          <View style={styles.memberAvatarPlaceholder}>
            <Text style={styles.memberAvatarText}>
              {(item.user?.name || item.user?.username || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{item.user?.name || item.user?.username}</Text>
          <Text style={styles.memberHandle}>@{item.user?.username || 'lector'}</Text>
        </View>

        <View style={[styles.roleBadge, isCreator ? styles.roleBadgeCreator : styles.roleBadgeMember]}>
          <Text style={[styles.roleBadgeText, isCreator ? styles.roleCreatorText : styles.roleMemberText]}>
            {isCreator ? 'Organizador' : 'Lector'}
          </Text>
        </View>
      </View>
    );
  };

  if (loading || !room) {
    return (
      <ScreenWrapper>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando tertulia literaria...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  const currentList = activeTab === 'friends' && !searchQuery.trim() ? friends : searchResults;

  return (
    <ScreenWrapper>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.headerIconBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color={colors.cream} />
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle} numberOfLines={1}>{room.name}</Text>
          <Text style={styles.headerSubtitle}>Sala de Lectura</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={openInviteModal} style={styles.headerInviteBtn} activeOpacity={0.85}>
            <Ionicons name="person-add" size={16} color="#0B0E0B" style={{ marginRight: 6 }} />
            <Text style={styles.headerInviteBtnText}>Invitar</Text>
          </TouchableOpacity>
          {room.isCreator ? (
            <TouchableOpacity onPress={handleDeleteRoom} style={[styles.headerIconBtn, { marginLeft: 8 }]} activeOpacity={0.8}>
              <Ionicons name="trash-outline" size={19} color={colors.danger} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleLeaveRoom} style={[styles.headerIconBtn, { marginLeft: 8 }]} activeOpacity={0.8}>
              <Ionicons name="exit-outline" size={19} color={colors.terracotta} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={room.members}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderMember}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Description Card */}
            <View style={styles.roomOverviewCard}>
              <View style={styles.roomIconLarge}>
                <Ionicons name="library" size={32} color={colors.primary} />
              </View>
              <Text style={styles.overviewTitle}>{room.name}</Text>
              <Text style={styles.overviewDesc}>
                {room.description || 'Espacio creado para compartir opiniones, reflexiones y debatir lecturas.'}
              </Text>

              <View style={styles.overviewMeta}>
                <View style={styles.metaPill}>
                  <Ionicons name="people" size={14} color={colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.metaPillText}>{room.members?.length || 1} Lectores unidos</Text>
                </View>
              </View>
            </View>

            {/* Banner destacado para invitar usuarios */}
            <TouchableOpacity 
              style={styles.inviteBannerCard}
              onPress={openInviteModal}
              activeOpacity={0.85}
            >
              <View style={styles.inviteBannerIconCircle}>
                <Ionicons name="person-add" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.inviteBannerTitle}>Invitar lectores a la sala</Text>
                <Text style={styles.inviteBannerSubtitle}>
                  Suma amigos o busca usuarios para debatir juntos esta lectura.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </TouchableOpacity>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Comunidad en esta sala</Text>
              <Text style={styles.sectionBadge}>{room.members?.length || 1}</Text>
            </View>
          </>
        }
        ListFooterComponent={
          <View style={styles.roomFooterActions}>
            {room.isCreator ? (
              <TouchableOpacity 
                style={styles.deleteRoomDangerBtn}
                onPress={handleDeleteRoom}
                activeOpacity={0.85}
              >
                <Ionicons name="trash-outline" size={17} color={colors.danger} style={{ marginRight: 8 }} />
                <Text style={styles.deleteRoomDangerBtnText}>Eliminar esta Sala de Lectura</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={styles.leaveRoomActionBtn}
                onPress={handleLeaveRoom}
                activeOpacity={0.85}
              >
                <Ionicons name="exit-outline" size={17} color={colors.terracotta} style={{ marginRight: 8 }} />
                <Text style={styles.leaveRoomActionBtnText}>Salir de esta Sala de Lectura</Text>
              </TouchableOpacity>
            )}
            <Text style={styles.roomFooterNote}>
              {room.isCreator 
                ? 'Como creador, eliminar la sala borrará permanentemente la tertulia y las actividades para todos los miembros.'
                : 'Puedes abandonar esta sala en cualquier momento sin afectar a los demás participantes.'}
            </Text>
          </View>
        }
      />

      {/* Modal Avanzado de Invitación */}
      <Modal 
        visible={isInviteModalVisible} 
        animationType="fade" 
        transparent
        onRequestClose={() => setInviteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Cabecera del Modal */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Invitar a la Sala</Text>
                <Text style={styles.modalSubtitleRoom}>{room.name}</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setInviteModalVisible(false)}
                style={styles.modalCloseIconBtn}
              >
                <Ionicons name="close" size={20} color={colors.cream} />
              </TouchableOpacity>
            </View>

            {/* Barra de Notificación de Éxito al Invitar */}
            {noticeMessage && (
              <View style={styles.noticeBanner}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.noticeBannerText}>{noticeMessage}</Text>
              </View>
            )}

            {/* Buscador de Usuarios */}
            <View style={styles.searchBarContainer}>
              <Ionicons name="search" size={18} color={colors.muted} style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                placeholder="Buscar por nombre o @usuario..."
                placeholderTextColor={colors.darkMuted}
                value={searchQuery}
                onChangeText={handleSearch}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => handleSearch('')}>
                  <Ionicons name="close-circle" size={16} color={colors.muted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Pestañas de Filtro (si no hay búsqueda activa) */}
            {!searchQuery.trim() && (
              <View style={styles.modalTabsRow}>
                <TouchableOpacity 
                  style={[styles.modalTabBtn, activeTab === 'friends' && styles.modalTabBtnActive]}
                  onPress={() => setActiveTab('friends')}
                >
                  <Text style={[styles.modalTabBtnText, activeTab === 'friends' && styles.modalTabBtnTextActive]}>
                    Mis Amigos ({friends.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalTabBtn, activeTab === 'search' && styles.modalTabBtnActive]}
                  onPress={() => setActiveTab('search')}
                >
                  <Text style={[styles.modalTabBtnText, activeTab === 'search' && styles.modalTabBtnTextActive]}>
                    Buscar Lectores
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Lista de Usuarios */}
            {loadingFriends || searching ? (
              <View style={styles.modalLoadingBox}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.modalLoadingText}>Buscando lectores...</Text>
              </View>
            ) : currentList.length === 0 ? (
              <View style={styles.emptyFriendsModal}>
                <Ionicons name="people-outline" size={36} color={colors.darkMuted} />
                <Text style={styles.emptyFriendsText}>
                  {searchQuery.trim() 
                    ? `No se encontraron usuarios con "${searchQuery}"`
                    : activeTab === 'friends' 
                      ? 'Aún no tienes amigos en tu lista.' 
                      : 'Usa el buscador para encontrar nuevos lectores.'}
                </Text>
              </View>
            ) : (
              <FlatList
                data={currentList}
                keyExtractor={(item) => item.id.toString()}
                style={styles.modalFriendsList}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const alreadyMember = isMember(item.id);
                  const alreadyInvited = isInvited(item.id);
                  const isProcessing = invitingId === item.id;

                  return (
                    <View style={styles.friendRow}>
                      {item.profilePhoto ? (
                        <Image source={{ uri: item.profilePhoto }} style={styles.modalFriendAvatarImg} />
                      ) : (
                        <View style={styles.modalFriendAvatar}>
                          <Text style={styles.modalFriendAvatarText}>
                            {(item.name || item.username || 'U').charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}

                      <View style={{ flex: 1, marginRight: 10 }}>
                        <Text style={styles.modalFriendName} numberOfLines={1}>{item.name}</Text>
                        <Text style={styles.modalFriendHandle} numberOfLines={1}>
                          @{item.username || item.email?.split('@')[0] || 'lector'}
                        </Text>
                      </View>

                      {/* Estado o Botón de Acción */}
                      {alreadyMember ? (
                        <View style={styles.badgeMemberStatus}>
                          <Ionicons name="checkmark-done" size={13} color={colors.sage} style={{ marginRight: 4 }} />
                          <Text style={styles.badgeMemberStatusText}>Miembro</Text>
                        </View>
                      ) : alreadyInvited ? (
                        <View style={styles.badgeInvitedStatus}>
                          <Ionicons name="time-outline" size={13} color={colors.primary} style={{ marginRight: 4 }} />
                          <Text style={styles.badgeInvitedStatusText}>Invitado</Text>
                        </View>
                      ) : (
                        <TouchableOpacity 
                          style={styles.inviteActionBtn}
                          onPress={() => handleInvite(item.id, item.name || item.username)}
                          disabled={isProcessing}
                          activeOpacity={0.8}
                        >
                          {isProcessing ? (
                            <ActivityIndicator size="small" color="#0B0E0B" />
                          ) : (
                            <>
                              <Ionicons name="send" size={12} color="#0B0E0B" style={{ marginRight: 4 }} />
                              <Text style={styles.inviteActionBtnText}>Invitar</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                }}
              />
            )}

            <TouchableOpacity 
              style={styles.modalCloseBtn} 
              onPress={() => setInviteModalVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalCloseText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  headerInviteBtnText: {
    color: '#0B0E0B',
    fontSize: 13,
    fontWeight: '700',
  },
  headerTitleBox: {
    flex: 1,
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.cream,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.muted,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  roomOverviewCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 22,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  roomIconLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    marginBottom: 14,
  },
  overviewTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.cream,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  overviewDesc: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
    maxWidth: 320,
  },
  overviewMeta: {
    marginTop: 16,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  metaPillText: {
    fontSize: 12,
    color: colors.creamSoft,
    fontWeight: '600',
  },

  /* Banner destacado para invitar */
  inviteBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
    ...shadows.sm,
  },
  inviteBannerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.35)',
  },
  inviteBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.cream,
  },
  inviteBannerSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    lineHeight: 17,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.2,
  },
  sectionBadge: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  memberAvatarImg: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceHover,
  },
  memberAvatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  memberAvatarText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.cream,
  },
  memberHandle: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
  },
  roleBadgeCreator: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
  },
  roleBadgeMember: {
    backgroundColor: 'rgba(138, 166, 133, 0.15)',
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  roleCreatorText: {
    color: colors.primary,
  },
  roleMemberText: {
    color: colors.sage,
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

  /* Modal de Invitación */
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
    maxHeight: '85%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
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
  modalCloseIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(229, 169, 59, 0.15)',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: borderRadius.sm,
    marginBottom: 12,
  },
  noticeBannerText: {
    color: colors.cream,
    fontSize: 12,
    fontWeight: '600',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E0A',
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 13,
  },
  modalTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  modalTabBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  modalTabBtnActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  modalTabBtnText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  modalTabBtnTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  modalLoadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLoadingText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 8,
  },
  modalFriendsList: {
    maxHeight: 280,
    marginBottom: 16,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F130F',
    borderRadius: borderRadius.md,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  modalFriendAvatarImg: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 10,
  },
  modalFriendAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  modalFriendAvatarText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  modalFriendName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.cream,
  },
  modalFriendHandle: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  inviteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    ...shadows.sm,
  },
  inviteActionBtnText: {
    color: '#0B0E0B',
    fontSize: 12,
    fontWeight: '700',
  },
  badgeMemberStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(138, 166, 133, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: 'rgba(138, 166, 133, 0.3)',
  },
  badgeMemberStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.sage,
  },
  badgeInvitedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
  },
  badgeInvitedStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  emptyFriendsModal: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyFriendsText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalCloseBtn: {
    backgroundColor: colors.surfaceHover,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  modalCloseText: {
    color: colors.cream,
    fontSize: 13,
    fontWeight: '700',
  },

  /* Acciones de Pie de Sala (Eliminar / Salir) */
  roomFooterActions: {
    marginTop: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  deleteRoomDangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(197, 85, 85, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(197, 85, 85, 0.35)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: borderRadius.md,
    width: '100%',
  },
  deleteRoomDangerBtnText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  leaveRoomActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212, 115, 85, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 115, 85, 0.35)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: borderRadius.md,
    width: '100%',
  },
  leaveRoomActionBtnText: {
    color: colors.terracotta,
    fontSize: 13,
    fontWeight: '700',
  },
  roomFooterNote: {
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: 10,
    paddingHorizontal: 12,
  },
});
