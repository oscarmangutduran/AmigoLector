import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, SafeAreaView, Platform, Image, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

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
      let storedToken = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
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
        setSearchResults(searchResults.filter(u => u.id !== friendId)); // Remove from results
      } else {
        Alert.alert('Error', data.error || 'No se pudo enviar la solicitud');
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
    >
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>{(item.name || item.email).charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name} {item.lastName}</Text>
        <Text style={styles.userUsername}>{item.username || item.email}</Text>
      </View>
      <Ionicons name="chatbubble-outline" size={24} color="#FFFFFF" />
    </TouchableOpacity>
  );

  const renderRequest = ({ item }: { item: FriendshipRequest }) => (
    <View style={styles.userCard}>
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>{(item.user.name || item.user.email).charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.user.name} {item.user.lastName}</Text>
        <Text style={styles.userUsername}>{item.user.username || item.user.email}</Text>
      </View>
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.acceptButton} onPress={() => handleAcceptRequest(item.id)}>
          <Ionicons name="checkmark" size={20} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.rejectButton} onPress={() => handleRejectRequest(item.id)}>
          <Ionicons name="close" size={20} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchResult = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>{(item.name || item.email).charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name} {item.lastName}</Text>
        <Text style={styles.userUsername}>{item.username || item.email}</Text>
      </View>
      <TouchableOpacity style={styles.addButton} onPress={() => handleSendRequest(item.id)}>
        <Ionicons name="person-add" size={20} color="#FFF" />
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Amigos</Text>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#8A8A8E" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por @usuario o nombre..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {isSearching && <ActivityIndicator size="small" color="#FFFFFF" style={{ marginLeft: 8 }} />}
      </View>

      <FlatList
        data={[{ key: 'content' }]}
        keyExtractor={(item) => item.key}
        renderItem={() => (
          <View style={styles.content}>
            
            {searchResults.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Resultados de Búsqueda</Text>
                  <TouchableOpacity onPress={() => { setSearchResults([]); setSearchQuery(''); }}>
                    <Text style={styles.clearText}>Limpiar</Text>
                  </TouchableOpacity>
                </View>
                {searchResults.map(user => <React.Fragment key={user.id}>{renderSearchResult({ item: user })}</React.Fragment>)}
              </View>
            )}

            {requests.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Solicitudes Pendientes</Text>
                {requests.map(req => <React.Fragment key={req.id}>{renderRequest({ item: req })}</React.Fragment>)}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mis Amigos ({friends.length})</Text>
              {friends.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="people-outline" size={48} color="#E6E3D6" />
                  <Text style={styles.emptyText}>Aún no tienes amigos agregados.</Text>
                  <Text style={styles.emptySubText}>Usa el buscador de arriba para encontrar gente.</Text>
                </View>
              ) : (
                friends.map(friend => <React.Fragment key={friend.id}>{renderFriend({ item: friend })}</React.Fragment>)
              )}
            </View>

          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#161913',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#161913',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#262C21',
    borderBottomWidth: 1,
    borderBottomColor: '#353A2F',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262C21',
    margin: 16,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#353A2F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    ...(Platform.OS === 'web' && { outlineStyle: 'none' })
  },
  content: {
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  clearText: {
    color: '#A0A59A',
    fontSize: 14,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262C21',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#353A2F',
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EAE3D2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: 16,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  userUsername: {
    fontSize: 14,
    fontWeight: '500',
    color: '#789A7A', // Verde pálido para el @usuario
    marginTop: 2,
  },
  userEmail: {
    fontSize: 13,
    color: '#A0A59A',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: '#4A5043',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    backgroundColor: '#4A5043',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectButton: {
    backgroundColor: '#FFF0F0',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD6D6',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#262C21',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#353A2F',
    borderStyle: 'dashed',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: '#A0A59A',
    marginTop: 8,
    textAlign: 'center',
  },
});
