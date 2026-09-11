import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image, SafeAreaView, Platform, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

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
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);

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
        setActivities(feedJson.data);
      }

      const notifJson = await notifRes.json();
      if (notifJson.success && notifJson.data) {
        setNotificationCount(notifJson.data.total || 0);
      }
    } catch (error) {
      console.error(error);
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
          <View style={styles.activityContentRow}>
            <View style={styles.iconContainer}>
              <Ionicons name="people" size={20} color="#95AF9A" />
            </View>
            <Text style={styles.activityText}>
              <Text style={styles.boldText}>{item.user.name}</Text> y <Text style={styles.boldText}>{item.friend?.name}</Text> ahora son amigos.
            </Text>
          </View>
        );
      case 'ROOM_JOINED':
        return (
          <View style={styles.activityContentRow}>
            <View style={styles.iconContainer}>
              <Ionicons name="chatbubbles" size={20} color="#F48342" />
            </View>
            <Text style={styles.activityText}>
              <Text style={styles.boldText}>{item.user.name}</Text> se ha unido a la sala <Text style={styles.boldText}>{item.room?.name}</Text>.
            </Text>
          </View>
        );
      case 'BOOK_STARTED':
        return (
          <View style={styles.activityCard}>
            <View style={styles.activityContentRow}>
              <View style={styles.iconContainer}>
                <Ionicons name="book" size={20} color="#2196F3" />
              </View>
              <Text style={styles.activityText}>
                <Text style={styles.boldText}>{item.user.name}</Text> ha empezado a leer:
              </Text>
            </View>
            {item.book && (
              <View style={styles.bookSnippet}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookSnippetCover} />
                ) : (
                  <View style={styles.bookSnippetCoverPlaceholder}>
                    <Ionicons name="book-outline" size={24} color="#8A8A8E" />
                  </View>
                )}
                <View style={styles.bookSnippetInfo}>
                  <Text style={styles.bookSnippetTitle}>{item.book.title}</Text>
                  <Text style={styles.bookSnippetAuthor}>{item.book.author}</Text>
                </View>
              </View>
            )}
          </View>
        );
      case 'BOOK_COMPLETED':
        return (
          <View style={styles.activityCard}>
            <View style={styles.activityContentRow}>
              <View style={styles.iconContainer}>
                <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              </View>
              <Text style={styles.activityText}>
                <Text style={styles.boldText}>{item.user.name}</Text> ha terminado de leer:
              </Text>
            </View>
            {item.book && (
              <View style={styles.bookSnippet}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookSnippetCover} />
                ) : (
                  <View style={styles.bookSnippetCoverPlaceholder}>
                    <Ionicons name="book-outline" size={24} color="#8A8A8E" />
                  </View>
                )}
                <View style={styles.bookSnippetInfo}>
                  <Text style={styles.bookSnippetTitle}>{item.book.title}</Text>
                  <Text style={styles.bookSnippetAuthor}>{item.book.author}</Text>
                </View>
              </View>
            )}
          </View>
        );
      case 'BOOK_RATED':
        return (
          <View style={styles.activityCard}>
            <View style={styles.activityContentRow}>
              <View style={styles.iconContainer}>
                <Ionicons name="star" size={20} color="#FFC107" />
              </View>
              <Text style={styles.activityText}>
                <Text style={styles.boldText}>{item.user.name}</Text> ha valorado un libro con {item.rating} {item.rating === 1 ? 'estrella' : 'estrellas'}:
              </Text>
            </View>
            {item.book && (
              <View style={styles.bookSnippet}>
                {item.book.coverUrl ? (
                  <Image source={{ uri: item.book.coverUrl }} style={styles.bookSnippetCover} />
                ) : (
                  <View style={styles.bookSnippetCoverPlaceholder}>
                    <Ionicons name="book-outline" size={24} color="#8A8A8E" />
                  </View>
                )}
                <View style={styles.bookSnippetInfo}>
                  <Text style={styles.bookSnippetTitle}>{item.book.title}</Text>
                  <Text style={styles.bookSnippetAuthor}>{item.book.author}</Text>
                </View>
              </View>
            )}
          </View>
        );
      case 'USER_POST':
        return (
          <View style={styles.activityCard}>
            {item.imageUrl && (
              <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
            )}
            {item.content ? (
              <Text style={styles.postContent}>{item.content}</Text>
            ) : null}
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
      <View style={styles.feedItem}>
        <View style={styles.feedHeader}>
          <Image 
            source={{ uri: item.user.profilePhoto || 'https://ui-avatars.com/api/?name=' + item.user.name + '&background=141418&color=FFFFFF' }} 
            style={styles.avatar} 
          />
          <View style={styles.feedHeaderInfo}>
            <Text style={styles.timeAgo}>{timeAgo}</Text>
          </View>
        </View>
        
        {renderActivityContent(item)}
      </View>
    );
  };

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
        <Text style={styles.headerTitle}>Amigo Lector</Text>
        <TouchableOpacity style={{ position: 'relative' }}>
          <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
          {notificationCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {notificationCount > 9 ? '9+' : notificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      
      {activities.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="compass-outline" size={64} color="#C4C4C4" />
          <Text style={styles.emptyTitle}>Tu muro está vacío</Text>
          <Text style={styles.emptyText}>Agrega amigos en la sección "Amigos" para ver su actividad aquí.</Text>
          <TouchableOpacity 
            style={styles.addFriendsButton}
            onPress={() => navigation.navigate('Amigos')}
          >
            <Text style={styles.addFriendsButtonText}>Buscar amigos</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4A5043" />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#161913', // Crema
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#161913',
    borderBottomWidth: 1,
    borderBottomColor: '#EBE9E1',
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#E53935',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#F9F8F3',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  feedItem: {
    backgroundColor: '#262C21',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#353A2F',
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  feedHeaderInfo: {
    flex: 1,
  },
  timeAgo: {
    fontSize: 12,
    color: '#A0A59A',
  },
  activityContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  iconContainer: {
    width: 24,
    marginRight: 8,
    alignItems: 'center',
  },
  activityText: {
    flex: 1,
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  boldText: {
    fontWeight: 'bold',
  },
  activityCard: {
    marginTop: 4,
  },
  bookSnippet: {
    flexDirection: 'row',
    backgroundColor: '#161913',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    marginLeft: 32, // Indent to align with text
  },
  bookSnippetCover: {
    width: 40,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#1F241C',
  },
  bookSnippetCoverPlaceholder: {
    width: 40,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#1F241C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookSnippetInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  bookSnippetTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bookSnippetAuthor: {
    fontSize: 13,
    color: '#A0A59A',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#A0A59A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  addFriendsButton: {
    backgroundColor: '#EAE3D2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  addFriendsButtonText: {
    color: '#1A1A1A',
    fontWeight: 'bold',
    fontSize: 15,
  },
  postImage: {
    width: '100%',
    height: 350,
    resizeMode: 'cover',
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#1F241C',
  },
  postContent: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
    marginTop: 4,
  }
});
