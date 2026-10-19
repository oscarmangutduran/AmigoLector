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
  Image 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import FeedbackModal from '../components/FeedbackModal';
import { colors, borderRadius, shadows } from '../theme/colors';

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
      } else {
        showFeedback('error', data.error || 'No se pudo cargar la sala', 'Error', () => navigation.goBack());
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [roomId, navigation]);

  useFocusEffect(
    useCallback(() => {
      fetchRoomDetails();
    }, [fetchRoomDetails])
  );

  const openInviteModal = async () => {
    setInviteModalVisible(true);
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

  const handleInvite = async (receiverId: number) => {
    setIsInviting(true);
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
        showFeedback('success', 'Invitación enviada con éxito', 'Éxito');
        setInviteModalVisible(false);
      } else {
        showFeedback('error', data.error || 'Error al enviar invitación', 'Error');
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
      '¿Estás seguro de que deseas eliminar esta sala de lectura? Esta acción no se puede deshacer.',
      'Eliminar Sala',
      confirmDeleteRoom,
      () => setFeedbackConfig(prev => ({ ...prev, visible: false }))
    );
  };

  const confirmDeleteRoom = async () => {
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      const res = await fetch(`http://localhost:4000/api/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        showFeedback('success', 'Sala eliminada con éxito', 'Completado', () => navigation.goBack());
      } else {
        const data = await res.json();
        showFeedback('error', data.error || 'No se pudo eliminar la sala', 'Error');
      }
    } catch (e) {
      showFeedback('error', 'Problema de conexión al eliminar', 'Error');
    }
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
          <Text style={styles.loadingText}>Cargando sala...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color={colors.cream} />
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle} numberOfLines={1}>{room.name}</Text>
          <Text style={styles.headerSubtitle}>Sala de Lectura</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={openInviteModal} style={styles.headerIconBtn} activeOpacity={0.8}>
            <Ionicons name="person-add-outline" size={19} color={colors.primary} />
          </TouchableOpacity>
          {room.isCreator && (
            <TouchableOpacity onPress={handleDeleteRoom} style={[styles.headerIconBtn, { marginLeft: 8 }]} activeOpacity={0.8}>
              <Ionicons name="trash-outline" size={19} color={colors.danger} />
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

            <Text style={styles.sectionTitle}>Comunidad en esta sala</Text>
          </>
        }
      />

      {/* Invite Modal */}
      <Modal visible={isInviteModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invitar a la Sala</Text>
              <TouchableOpacity onPress={() => setInviteModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Envía una invitación directa para que tus amigos se unan a esta tertulia literaria.
            </Text>

            {loadingFriends ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 24 }} />
            ) : friends.length === 0 ? (
              <View style={styles.emptyFriendsModal}>
                <Ionicons name="people-outline" size={32} color={colors.muted} />
                <Text style={styles.emptyFriendsText}>Aún no tienes amigos en tu lista para invitar.</Text>
              </View>
            ) : (
              <FlatList
                data={friends}
                keyExtractor={(item) => item.id.toString()}
                style={styles.modalFriendsList}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.friendRow} 
                    onPress={() => handleInvite(item.id)} 
                    disabled={isInviting}
                    activeOpacity={0.8}
                  >
                    <View style={styles.modalFriendAvatar}>
                      <Text style={styles.modalFriendAvatarText}>
                        {(item.name || item.username || 'U').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalFriendName}>{item.name}</Text>
                      <Text style={styles.modalFriendHandle}>@{item.username || item.email.split('@')[0]}</Text>
                    </View>
                    <View style={styles.sendInviteBadge}>
                      <Ionicons name="send" size={14} color="#0B0E0B" />
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}

            <TouchableOpacity 
              style={styles.modalCloseBtn} 
              onPress={() => setInviteModalVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalCloseText}>Cerrar</Text>
            </TouchableOpacity>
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
    marginBottom: 24,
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 12,
    letterSpacing: 0.2,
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
    marginBottom: 16,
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
  modalFriendAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  modalFriendAvatarText: {
    color: colors.primary,
    fontSize: 13,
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
  },
  sendInviteBadge: {
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyFriendsModal: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyFriendsText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 8,
  },
  modalCloseBtn: {
    backgroundColor: colors.surfaceHover,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  modalCloseText: {
    color: colors.cream,
    fontSize: 13,
    fontWeight: '600',
  },
});
