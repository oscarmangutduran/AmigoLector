import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, Alert, ActivityIndicator, Modal, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { friendService, FriendsListResponse } from '../services/friendService';
import { UserData } from '../services/authService';

export default function SocialScreen() {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<'friends' | 'search'>('friends');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserData[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [friendsData, setFriendsData] = useState<FriendsListResponse>({ friends: [], pendingRequests: [] });
  const [isLoading, setIsLoading] = useState(false);

  const [isRecModalVisible, setRecModalVisible] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<UserData | null>(null);
  const [recBookTitle, setRecBookTitle] = useState('');
  const [recMessage, setRecMessage] = useState('');
  const [isChatModalVisible, setChatModalVisible] = useState(false);

  useEffect(() => {
    if (activeTab === 'friends') {
      loadFriends();
    }
  }, [activeTab]);

  const loadFriends = async () => {
    try {
      setIsLoading(true);
      const data = await friendService.getList();
      setFriendsData(data);
    } catch (error) {
      Alert.alert('Error', 'No se pudo cargar la lista de amigos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      setIsSearching(true);
      const results = await friendService.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'No se pudo realizar la búsqueda');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (userId: number) => {
    try {
      await friendService.sendRequest(userId);
      Alert.alert('Éxito', 'Solicitud enviada');
      setSearchResults(prev => prev.filter(u => u.id !== userId));
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Error al enviar solicitud';
      Alert.alert('Error', msg);
    }
  };

  const handleAcceptRequest = async (senderId: number) => {
    try {
      await friendService.acceptRequest(senderId);
      Alert.alert('Éxito', 'Solicitud aceptada');
      loadFriends(); // recargar listas
    } catch (error) {
      Alert.alert('Error', 'No se pudo aceptar la solicitud');
    }
  };

  const renderSearchTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre, email o PIN (#...)"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={isSearching}>
          {isSearching ? <ActivityIndicator color="#fff" /> : <Text style={styles.searchBtnText}>Buscar</Text>}
        </TouchableOpacity>
      </View>

      <FlatList
        data={searchResults}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            <View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.name}</Text>
                {item.pin ? <Text style={styles.userPin}>{item.pin}</Text> : null}
              </View>
            </View>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleSendRequest(item.id)}>
              <Text style={styles.actionBtnText}>Agregar</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No hay resultados</Text>}
      />
    </View>
  );

  const renderFriendsTab = () => (
    <View style={styles.tabContent}>
      {isLoading ? (
        <ActivityIndicator size="large" color="#1c2e4a" style={{ marginTop: 20 }} />
      ) : (
        <>
          {friendsData.pendingRequests.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Solicitudes Pendientes ({friendsData.pendingRequests.length})</Text>
              {friendsData.pendingRequests.map(req => (
                <View key={req.friendshipId} style={styles.userCard}>
                  <View>
                    <Text style={styles.userName}>{req.sender.name}</Text>
                    <Text style={styles.userEmail}>{req.sender.email}</Text>
                  </View>
                  <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAcceptRequest(req.sender.id)}>
                    <Text style={styles.acceptBtnText}>Aceptar</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mis Amigos ({friendsData.friends.length})</Text>
            <FlatList
              data={friendsData.friends}
              keyExtractor={item => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.userCard}
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('DirectChat', { friendId: item.id, friendName: item.name })}
                >
                  <View>
                    <Text style={styles.userName}>{item.name}</Text>
                    <Text style={styles.userEmail}>{item.email}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.actionBtn}
                    onPress={() => {
                      setSelectedFriend(item);
                      setRecModalVisible(true);
                    }}
                  >
                    <Text style={styles.actionBtnText}>Recomendar</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>Aún no tienes amigos en tu lista.</Text>}
            />
          </View>
        </>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Red Social</Text>
      </View>
      
      <View style={styles.tabSwitcher}>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'friends' && styles.activeTabBtn]} 
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, activeTab === 'friends' && styles.activeTabText]}>Mis Amigos</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'search' && styles.activeTabBtn]} 
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>Buscar</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'friends' ? renderFriendsTab() : renderSearchTab()}

      <Modal visible={isRecModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Recomendar Libro a {selectedFriend?.name}</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Título del libro"
              value={recBookTitle}
              onChangeText={setRecBookTitle}
            />
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Mensaje (opcional)"
              value={recMessage}
              onChangeText={setRecMessage}
              multiline
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setRecModalVisible(false)} style={styles.cancelBtn}>
                <Text>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveBtn}
                onPress={async () => {
                  if(!recBookTitle) return;
                  try {
                    await friendService.sendRecommendation(selectedFriend!.id, recBookTitle, recMessage);
                    Alert.alert('Éxito', 'Recomendación enviada');
                    setRecModalVisible(false);
                    setRecBookTitle('');
                    setRecMessage('');
                  } catch(e) {
                    Alert.alert('Error', 'No se pudo enviar');
                  }
                }}
              >
                <Text style={{color: '#fff'}}>Enviar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Nuevo Chat */}
      <Modal visible={isChatModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecciona un amigo</Text>
            <FlatList
              data={friendsData.friends}
              keyExtractor={item => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={[styles.userCard, { marginBottom: 5, padding: 10 }]}
                  onPress={() => {
                    setChatModalVisible(false);
                    navigation.navigate('DirectChat', { friendId: item.id, friendName: item.name });
                  }}
                >
                  <Text style={styles.userName}>{item.name}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>No tienes amigos disponibles.</Text>}
              style={{ maxHeight: 300 }}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setChatModalVisible(false)} style={styles.cancelBtn}>
                <Text>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Floating Button for New Chat */}
      {activeTab === 'friends' && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => setChatModalVisible(true)}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f4',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1c2e4a',
    textAlign: 'center',
  },
  tabSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f4',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  activeTabBtn: {
    borderBottomColor: '#1c2e4a',
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 16,
    color: '#8d99ae',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#1c2e4a',
    fontWeight: 'bold',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  searchRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#edf2f4',
    marginRight: 10,
  },
  searchBtn: {
    backgroundColor: '#2b2d42',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  searchBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2b2d42',
    marginBottom: 15,
  },
  userCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2b2d42',
  },
  userPin: {
    fontSize: 12,
    color: '#1c2e4a',
    marginTop: 2,
    fontWeight: 'bold',
  },
  userInfo: {
    fontSize: 14,
    color: '#8d99ae',
    marginTop: 2,
  },
  userEmail: {
    fontSize: 14,
    color: '#8d99ae',
    marginTop: 2,
  },
  actionBtn: {
    backgroundColor: '#1c2e4a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  acceptBtn: {
    backgroundColor: '#2a9d8f',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  acceptBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  friendBadge: {
    backgroundColor: '#edf2f4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  friendBadgeText: {
    color: '#8d99ae',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 15, width: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  input: { borderBottomWidth: 1, borderBottomColor: '#ccc', marginBottom: 20, fontSize: 16, paddingVertical: 5 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  cancelBtn: { padding: 10, marginRight: 10 },
  saveBtn: { padding: 10, backgroundColor: '#1c2e4a', borderRadius: 8 },
  emptyText: {
    textAlign: 'center',
    color: '#8d99ae',
    marginTop: 20,
  },
  fab: {
    position: 'absolute',
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    right: 20,
    bottom: 20,
    backgroundColor: '#1c2e4a',
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  fabIcon: {
    fontSize: 30,
    color: 'white',
    marginTop: -2,
  }
});
