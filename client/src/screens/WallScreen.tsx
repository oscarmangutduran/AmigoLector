import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  ActivityIndicator, 
  Image, 
  Platform, 
  RefreshControl, 
  TouchableOpacity 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import ScreenWrapper from '../components/ScreenWrapper';
import FeedbackModal from '../components/FeedbackModal';
import { colors, borderRadius, shadows, fonts } from '../theme/colors';
import { useAuth } from '../context/AuthContext';

interface Activity {
  id: number;
  userId: number;
  type: 'FRIEND_ADDED' | 'ROOM_JOINED' | 'BOOK_STARTED' | 'BOOK_COMPLETED' | 'BOOK_RATED' | 'USER_POST';
  content?: string;
  imageUrl?: string;
  friendId?: number;
  roomId?: number;
  bookId?: number;
  rating?: number;
  createdAt: string;
  user: { id: number; name: string; username: string; profilePhoto: string | null };
  friend?: { id: number; name: string; username: string; profilePhoto: string | null };
  room?: { id: number; name: string };
  book?: { id: number; title: string; author: string; coverUrl: string | null };
}

export default function WallScreen({ navigation }: any) {
  const { logout } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    try {
      const parent = navigation.getParent();
      if (parent) {
        parent.reset({ index: 0, routes: [{ name: 'Login' }] });
      } else {
        navigation.navigate('Login');
      }
    } catch (e) {
      // Fallback
    }
  };

  const fetchFeed = async () => {
    try {
      const token = Platform.OS === 'web'
        ? localStorage.getItem('userToken')
        : await SecureStore.getItemAsync('userToken');

      if (!token) return;

      const [feedRes, notifRes] = await Promise.all([
        fetch('http://localhost:4000/api/feed', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:4000/api/users/notifications/count', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      const feedJson = await feedRes.json();
      if (feedJson.success) {
        setActivities(feedJson.data || []);
      }

      const notifJson = await notifRes.json();
      if (notifJson.success && notifJson.data) {
        setNotificationCount(notifJson.data.total || 0);
      }
    } catch (error) {
      console.error('Error fetching feed:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchFeed();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchFeed();
  };

  const renderActivityContent = (item: Activity) => {
    switch (item.type) {
      case 'FRIEND_ADDED':
        return (
          <View style={styles.activityContentBox}>
            <View style={styles.activityBadgeRow}>
              <View style={[styles.badgeIcon, { backgroundColor: 'rgba(138, 166, 133, 0.15)' }]}>
                <Ionicons name="people" size={16} color={colors.sage} />
              </View>
              <Text style={styles.activityMainText}>
                <Text style={styles.boldWhite}>{item.user.name}</Text> y{' '}
                <Text style={styles.boldWhite}>{item.friend?.name}</Text> ahora son amigos.
              </Text>
            </View>
          </View>
        );

      case 'ROOM_JOINED':
        return (
          <View style={styles.activityContentBox}>
            <View style={styles.activityBadgeRow}>
              <View style={[styles.badgeIcon, { backgroundColor: 'rgba(212, 115, 85, 0.15)' }]}>
                <Ionicons name="chatbubbles" size={16} color={colors.terracotta} />
              </View>
              <Text style={styles.activityMainText}>
                <Text style={styles.boldWhite}>{item.user.name}</Text> se ha unido a la sala{' '}
                <Text style={styles.boldAmber}>{item.room?.name}</Text>
              </Text>
            </View>
          </View>
        );

      case 'BOOK_STARTED':
        return (
          <View style={styles.activityContentBox}>
            <View style={styles.activityBadgeRow}>
              <View style={[styles.badgeIcon, { backgroundColor: 'rgba(91, 146, 121, 0.15)' }]}>
                <Ionicons name="bookmark" size={16} color={colors.status.reading} />
              </View>
              <Text style={styles.activityMainText}>
                <Text style={styles.boldWhite}>{item.user.name}</Text> comenzó a leer:
              </Text>
            </View>

            {item.book && (
              <View style={styles.bookCardPreview}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookCover} />
                ) : (
                  <View style={styles.bookCoverFallback}>
                    <Ionicons name="book-outline" size={24} color={colors.muted} />
                  </View>
                )}
                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle} numberOfLines={2}>{item.book.title}</Text>
                  <Text style={styles.bookAuthor}>{item.book.author}</Text>
                  <View style={[styles.statusTag, { backgroundColor: colors.status.readingBg }]}>
                    <Text style={[styles.statusTagText, { color: colors.status.reading }]}>En progreso</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        );

      case 'BOOK_COMPLETED':
        return (
          <View style={styles.activityContentBox}>
            <View style={styles.activityBadgeRow}>
              <View style={[styles.badgeIcon, { backgroundColor: 'rgba(229, 169, 59, 0.15)' }]}>
                <Ionicons name="checkmark-done" size={16} color={colors.primary} />
              </View>
              <Text style={styles.activityMainText}>
                <Text style={styles.boldWhite}>{item.user.name}</Text> completó la lectura de:
              </Text>
            </View>

            {item.book && (
              <View style={styles.bookCardPreview}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookCover} />
                ) : (
                  <View style={styles.bookCoverFallback}>
                    <Ionicons name="book-outline" size={24} color={colors.muted} />
                  </View>
                )}
                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle} numberOfLines={2}>{item.book.title}</Text>
                  <Text style={styles.bookAuthor}>{item.book.author}</Text>
                  <View style={[styles.statusTag, { backgroundColor: colors.status.completedBg }]}>
                    <Text style={[styles.statusTagText, { color: colors.primary }]}>¡Libro leído!</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        );

      case 'BOOK_RATED':
        return (
          <View style={styles.activityContentBox}>
            <View style={styles.activityBadgeRow}>
              <View style={[styles.badgeIcon, { backgroundColor: 'rgba(229, 169, 59, 0.15)' }]}>
                <Ionicons name="star" size={16} color={colors.primary} />
              </View>
              <Text style={styles.activityMainText}>
                <Text style={styles.boldWhite}>{item.user.name}</Text> valoró con{' '}
                <Text style={styles.boldAmber}>{item.rating} {item.rating === 1 ? 'estrella' : 'estrellas'}</Text>
              </Text>
            </View>

            {item.book && (
              <View style={styles.bookCardPreview}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookCover} />
                ) : (
                  <View style={styles.bookCoverFallback}>
                    <Ionicons name="book-outline" size={24} color={colors.muted} />
                  </View>
                )}
                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle} numberOfLines={2}>{item.book.title}</Text>
                  <Text style={styles.bookAuthor}>{item.book.author}</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons 
                        key={star} 
                        name={star <= (item.rating || 0) ? 'star' : 'star-outline'} 
                        size={14} 
                        color={colors.primary} 
                        style={{ marginRight: 2 }}
                      />
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        );

      case 'USER_POST':
        let images: string[] = [];
        if (item.imageUrl) {
          try {
            if (item.imageUrl.startsWith('[')) {
              images = JSON.parse(item.imageUrl);
            } else {
              images = [item.imageUrl];
            }
          } catch {
            images = [item.imageUrl];
          }
        }

        return (
          <View style={styles.postBody}>
            {item.content ? (
              <Text style={styles.postText}>{item.content}</Text>
            ) : null}

            {images.length === 1 && (
              <View style={styles.postImageContainer}>
                <Image source={{ uri: images[0] }} style={styles.postImage} />
              </View>
            )}

            {images.length > 1 && (
              <View style={styles.postMultiGrid}>
                {images.slice(0, 4).map((img, i) => (
                  <View 
                    key={i} 
                    style={[
                      styles.multiGridTile,
                      images.length === 2 && { width: '49%', height: 200 },
                      images.length === 3 && (i === 0 ? { width: '100%', height: 210, marginBottom: 4 } : { width: '49%', height: 150 }),
                      images.length >= 4 && { width: '49%', height: 160 },
                    ]}
                  >
                    <Image source={{ uri: img }} style={styles.multiGridImg} />
                  </View>
                ))}
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  const renderItem = ({ item }: { item: Activity }) => {
    let timeAgo = '';
    try {
      timeAgo = formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: es });
    } catch(e) {}

    return (
      <View style={styles.feedCard}>
        {/* User Card Header */}
        <View style={styles.cardHeader}>
          <Image 
            source={{ 
              uri: item.user.profilePhoto || 
              `https://ui-avatars.com/api/?name=${encodeURIComponent(item.user.name)}&background=1A201A&color=F4EFE6` 
            }} 
            style={styles.authorAvatar} 
          />
          <View style={styles.authorMeta}>
            <Text style={styles.authorName}>{item.user.name}</Text>
            <Text style={styles.timeAgo}>{timeAgo}</Text>
          </View>
        </View>

        {/* Content Body */}
        {renderActivityContent(item)}
      </View>
    );
  };

  return (
    <ScreenWrapper>
      {/* Top Editorial Navigation Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBrand}>
          <Text style={styles.brandTitle}>AmigoLector</Text>
          <Text style={styles.brandSubtitle}>Comunidad Literaria</Text>
        </View>

        <View style={styles.topRightActions}>
          <TouchableOpacity 
            style={styles.notifButton} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Amigos')}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.cream} />
            {notificationCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.notifButton, { marginLeft: 8 }]} 
            activeOpacity={0.8}
            onPress={() => setShowLogoutModal(true)}
          >
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Feed Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando publicaciones...</Text>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="compass-outline" size={40} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Tu muro está en calma</Text>
              <Text style={styles.emptyText}>
                Conecta con otros lectores para descubrir sus lecturas en curso, opiniones y recomendaciones.
              </Text>
              <TouchableOpacity 
                style={styles.emptyActionButton}
                onPress={() => navigation.navigate('Amigos')}
                activeOpacity={0.85}
              >
                <Ionicons name="person-add-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
                <Text style={styles.emptyActionButtonText}>Descubrir lectores</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <FeedbackModal 
        visible={showLogoutModal}
        type="confirm"
        title="Cerrar sesión"
        message="¿Estás seguro de que deseas cerrar tu sesión en AmigoLector?"
        confirmText="Salir"
        cancelText="Cancelar"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
    backgroundColor: colors.surface,
  },
  topBrand: {
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.cream,
    letterSpacing: 0.4,
  },
  brandSubtitle: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '500',
    letterSpacing: 0.2,
    marginTop: 1,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notifButton: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: colors.primary,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 12,
  },
  feedCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  authorAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  authorMeta: {
    marginLeft: 12,
    flex: 1,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
  },
  timeAgo: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  activityContentBox: {
    marginTop: 4,
  },
  activityBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgeIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  activityMainText: {
    fontSize: 14,
    color: colors.creamSoft,
    flex: 1,
    lineHeight: 20,
  },
  boldWhite: {
    color: colors.cream,
    fontWeight: '700',
  },
  boldAmber: {
    color: colors.primary,
    fontWeight: '700',
  },
  bookCardPreview: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
  },
  bookCover: {
    width: 50,
    height: 74,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
  },
  bookCoverFallback: {
    width: 50,
    height: 74,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 14,
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    lineHeight: 20,
  },
  bookAuthor: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 3,
  },
  statusTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    marginTop: 6,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  starsRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  postBody: {
    marginTop: 4,
  },
  postText: {
    fontSize: 14,
    color: colors.creamSoft,
    lineHeight: 22,
    marginBottom: 10,
  },
  postImageContainer: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  postImage: {
    width: '100%',
    height: 320,
    resizeMode: 'cover',
    backgroundColor: colors.surfaceHover,
  },
  postMultiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  multiGridTile: {
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  multiGridImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 28,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  emptyActionButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
