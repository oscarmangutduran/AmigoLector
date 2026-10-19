import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Platform, 
  Image, 
  Alert 
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenWrapper from '../components/ScreenWrapper';
import { colors, borderRadius, shadows } from '../theme/colors';

interface User {
  id: number;
  name: string;
  lastName: string;
  username?: string;
  email: string;
  profilePhoto?: string;
}

interface FriendshipRequest {
  id: number;
  status: string;
  user: User;
}

type RootStackParamList = {
  Chat: { friendId: number; friendName: string };
};

export default function FriendsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendshipRequest[]>([]);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const fetchFriendsAndRequests = async () => {
    setIsLoading(true);
    try {
      let storedToken = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
      setToken(storedToken);
      if (!storedToken) return;

      const [friendsRes, requestsRes] = await Promise.all([
        fetch('http://localhost:4000/api/friends', { headers: { 'Authorization': `Bearer ${storedToken}` } }),
        fetch('http://localhost:4000/api/friends/requests/pending', { headers: { 'Authorization': `Bearer ${storedToken}` } })
      ]);

      const friendsData = await friendsRes.json();
      const requestsData = await requestsRes.json();

      if (friendsRes.ok) setFriends(friendsData.data || []);
      if (requestsRes.ok) setRequests(requestsData.data || []);
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchFriendsAndRequests();
    }, [])
  );

  const handleSearch = async () => {
    if (!searchQuery.trim() || !token) return;
    setIsSearching(true);
    try {
      const res = await fetch(`http://localhost:4000/api/friends/search?q=${encodeURIComponent(searchQuery)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSearchResults(data.data || []);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (friendId: number) => {
    if (!token) return;
    try {
      const res = await fetch('http://localhost:4000/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ friendId })
      });
      const data = await res.json();
      if (res.ok) {
        Alert.alert('Éxito', 'Solicitud de amistad enviada');
        setSearchResults(searchResults.filter(u => u.id !== friendId));
      } else {
        Alert.alert('Aviso', data.error || 'No se pudo enviar la solicitud');
      }
    } catch (error) {
      Alert.alert('Error', 'Error de conexión');
    }
  };

  const handleAcceptRequest = async (requestId: number) => {
    if (!token) return;
    try {
      const res = await fetch(`http://localhost:4000/api/friends/request/${requestId}/accept`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchFriendsAndRequests();
      }
    } catch (error) {
      Alert.alert('Error', 'Error al aceptar solicitud');
    }
  };

  const handleRejectRequest = async (requestId: number) => {
    if (!token) return;
    try {
      const res = await fetch(`http://localhost:4000/api/friends/request/${requestId}/reject`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchFriendsAndRequests();
      }
    } catch (error) {
      Alert.alert('Error', 'Error al rechazar solicitud');
    }
  };

  const renderFriend = ({ item }: { item: User }) => (
    <TouchableOpacity 
      style={styles.userCard}
      onPress={() => navigation.navigate('Chat', { friendId: item.id, friendName: item.name || item.email })}
      activeOpacity={0.8}
    >
      {item.profilePhoto ? (
        <Image source={{ uri: item.profilePhoto }} style={styles.avatarImg} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{(item.name || item.email).charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name} {item.lastName}</Text>
        <Text style={styles.userHandle}>@{item.username || item.email.split('@')[0]}</Text>
      </View>

      <View style={styles.chatActionBtn}>
        <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );

  const renderRequest = ({ item }: { item: FriendshipRequest }) => (
    <View style={styles.requestCard}>
      {item.user.profilePhoto ? (
        <Image source={{ uri: item.user.profilePhoto }} style={styles.avatarImg} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{(item.user.name || item.user.email).charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.user.name} {item.user.lastName}</Text>
        <Text style={styles.userHandle}>@{item.user.username || item.user.email.split('@')[0]}</Text>
      </View>

      <View style={styles.requestActions}>
        <TouchableOpacity 
          style={styles.acceptButton} 
          onPress={() => handleAcceptRequest(item.id)}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark" size={16} color="#0B0E0B" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.rejectButton} 
          onPress={() => handleRejectRequest(item.id)}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={16} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchResult = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      {item.profilePhoto ? (
        <Image source={{ uri: item.profilePhoto }} style={styles.avatarImg} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{(item.name || item.email).charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name} {item.lastName}</Text>
        <Text style={styles.userHandle}>@{item.username || item.email.split('@')[0]}</Text>
      </View>

      <TouchableOpacity 
        style={styles.addFriendBtn} 
        onPress={() => handleSendRequest(item.id)}
        activeOpacity={0.85}
      >
        <Ionicons name="person-add-outline" size={16} color="#0B0E0B" />
        <Text style={styles.addFriendBtnText}>Conectar</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScreenWrapper>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Comunidad & Amigos</Text>
        <Text style={styles.headerSubtitle}>Descubre lectores afines y comparte lecturas</Text>
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
            placeholder="Buscar por @usuario o nombre..."
            placeholderTextColor={colors.darkMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={handleSearch} style={styles.searchSubmitBtn}>
              {isSearching ? (
                <ActivityIndicator size="small" color="#0B0E0B" />
              ) : (
                <Ionicons name="arrow-forward" size={16} color="#0B0E0B" />
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Main Content List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando conexiones...</Text>
        </View>
      ) : (
        <FlatList
          data={[{ key: 'content' }]}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          renderItem={() => (
            <View style={styles.sectionsWrapper}>
              
              {/* Search Results */}
              {searchResults.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Resultados de Búsqueda ({searchResults.length})</Text>
                    <TouchableOpacity onPress={() => { setSearchResults([]); setSearchQuery(''); }}>
                      <Text style={styles.clearText}>Limpiar</Text>
                    </TouchableOpacity>
                  </View>
                  {searchResults.map(user => (
                    <React.Fragment key={user.id}>{renderSearchResult({ item: user })}</React.Fragment>
                  ))}
                </View>
              )}

              {/* Pending Requests */}
              {requests.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Solicitudes Pendientes</Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{requests.length}</Text>
                    </View>
                  </View>
                  {requests.map(req => (
                    <React.Fragment key={req.id}>{renderRequest({ item: req })}</React.Fragment>
                  ))}
                </View>
              )}

              {/* My Friends List */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Mis Amigos ({friends.length})</Text>
                </View>

                {friends.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconCircle}>
                      <Ionicons name="people-outline" size={36} color={colors.primary} />
                    </View>
                    <Text style={styles.emptyTitle}>Aún no tienes amigos agregados</Text>
                    <Text style={styles.emptySubText}>
                      Usa el buscador de arriba para encontrar lectores o compañeros de sala.
                    </Text>
                  </View>
                ) : (
                  friends.map(friend => (
                    <React.Fragment key={friend.id}>{renderFriend({ item: friend })}</React.Fragment>
                  ))
                )}
              </View>

            </View>
          )}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.surface,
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
  searchSection: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 13,
  },
  searchSubmitBtn: {
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 36,
  },
  sectionsWrapper: {
    width: '100%',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.2,
  },
  clearText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  countBadge: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countBadgeText: {
    color: '#0B0E0B',
    fontSize: 11,
    fontWeight: '800',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.2)',
    ...shadows.sm,
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceHover,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  userInfo: {
    flex: 1,
    marginLeft: 14,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
  },
  userHandle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  chatActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
  },
  requestActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  acceptButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  rejectButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.dangerBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(217, 83, 79, 0.3)',
  },
  addFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
  },
  addFriendBtnText: {
    color: '#0B0E0B',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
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
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 6,
  },
  emptySubText: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
});
