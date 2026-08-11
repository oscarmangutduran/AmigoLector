import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, TextInput, Image } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainTabParamList } from '../navigation/AppNavigator';
import { roomService, RoomData } from '../services/roomService';
import { useAuthStore } from '../hooks/useAuthStore';
import BookSearchInput from '../components/BookSearchInput';
import { GoogleBook } from '../services/googleBooksService';

// Necesitamos importar el RootStackParamList para navegar fuera de las tabs hacia el chat
// Lo definiremos en AppNavigator luego, por ahora usamos 'any' para simplificar o lo definimos
type RoomsScreenProp = any;

interface Props {
  navigation: RoomsScreenProp;
}

export default function RoomsScreen({ navigation }: Props) {
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState<string | null>(null);
  const [newBookCoverUrl, setNewBookCoverUrl] = useState<string | null>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = async () => {
    try {
      const data = await roomService.getPublicRooms();
      setRooms(data);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar las salas');
    }
  };

  const handleCreateRoom = async () => {
    if (!newRoomName || !newBookTitle) return;
    try {
      const room = await roomService.createRoom(newRoomName, newBookTitle, false, newBookAuthor, newBookCoverUrl);
      setModalVisible(false);
      setNewRoomName('');
      setNewBookTitle('');
      setNewBookAuthor(null);
      setNewBookCoverUrl(null);
      loadRooms();
      // Opcional: Navegar directo a la sala recién creada
      handleJoinRoom(room.id, room.name);
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear la sala');
    }
  };

  const handleJoinRoom = async (roomId: number, roomName: string) => {
    try {
      await roomService.joinRoom(roomId);
      navigation.navigate('ChatRoom', { roomId, roomName });
    } catch (error) {
      Alert.alert('Error', 'No se pudo unir a la sala');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Salas de Lectura</Text>
        <TouchableOpacity style={styles.createBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.createBtnText}>+ Crear</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={rooms}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.roomCard} onPress={() => handleJoinRoom(item.id, item.name)}>
            {item.bookCoverUrl ? (
              <Image source={{ uri: item.bookCoverUrl }} style={styles.bookCover} />
            ) : (
              <View style={[styles.bookCover, styles.placeholderCover]}>
                <Text style={styles.placeholderText}>?</Text>
              </View>
            )}
            <View style={styles.roomInfo}>
              <Text style={styles.roomName}>{item.name}</Text>
              <Text style={styles.bookTitle} numberOfLines={1}>📖 {item.bookTitle}</Text>
              {item.bookAuthor && (
                <Text style={styles.bookAuthor} numberOfLines={1}>Por {item.bookAuthor}</Text>
              )}
              <Text style={styles.creatorText}>
                Creada por: {item.creatorId === user?.id ? 'Ti' : `Usuario #${item.creatorId}`}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No hay salas públicas disponibles.</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nueva Sala</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Nombre de la sala"
              value={newRoomName}
              onChangeText={setNewRoomName}
            />
            
            <BookSearchInput 
              onSelectBook={(book: GoogleBook | null) => {
                if (book) {
                  setNewBookTitle(book.title);
                  setNewBookAuthor(book.authors ? book.authors.join(', ') : null);
                  setNewBookCoverUrl(book.thumbnail || null);
                } else {
                  setNewBookTitle('');
                  setNewBookAuthor(null);
                  setNewBookCoverUrl(null);
                }
              }}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleCreateRoom}>
                <Text style={styles.saveBtnText}>Crear</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f4',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2b2d42',
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: -1,
  },
  createBtn: { backgroundColor: '#1c2e4a', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8 },
  createBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
  list: { padding: 20 },
  roomCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookCover: { width: 50, height: 75, borderRadius: 4, marginRight: 15 },
  placeholderCover: { backgroundColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#8d99ae', fontWeight: 'bold' },
  roomInfo: { flex: 1, justifyContent: 'center' },
  roomName: { fontSize: 18, fontWeight: 'bold', color: '#2b2d42', marginBottom: 5 },
  bookTitle: { fontSize: 14, color: '#1c2e4a', marginBottom: 2, fontWeight: '500' },
  bookAuthor: { fontSize: 12, color: '#666', marginBottom: 10 },
  creatorText: { fontSize: 12, color: '#8d99ae', marginTop: 5 },
  emptyText: { textAlign: 'center', color: '#8d99ae', marginTop: 40 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 12 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#2b2d42' },
  input: { backgroundColor: 'transparent', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#edf2f4', marginBottom: 15 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  cancelBtn: { padding: 15, marginRight: 10 },
  cancelBtnText: { color: '#8d99ae', fontWeight: 'bold' },
  saveBtn: { backgroundColor: '#1c2e4a', padding: 15, borderRadius: 8, paddingHorizontal: 25 },
  saveBtnText: { color: '#ffffff', fontWeight: 'bold' },
});
