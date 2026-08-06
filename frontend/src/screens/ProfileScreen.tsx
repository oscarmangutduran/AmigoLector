import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, TextInput, Image } from 'react-native';
import { profileService, ProfileData, UserBook } from '../services/profileService';
import { useAuthStore } from '../hooks/useAuthStore';
import BookSearchInput from '../components/BookSearchInput';
import { GoogleBook } from '../services/googleBooksService';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState<string | null>(null);
  const [newBookCoverUrl, setNewBookCoverUrl] = useState<string | null>(null);
  const [newBookStatus, setNewBookStatus] = useState<'reading' | 'favorite' | 'read'>('reading');

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await profileService.getProfile();
      setProfileData(data);
    } catch (e) {
      Alert.alert('Error', 'No se pudo cargar el perfil');
    }
  };

  const handleAddBook = async () => {
    if (!newBookTitle.trim()) return;
    try {
      await profileService.addBook(newBookTitle, newBookStatus, newBookAuthor, newBookCoverUrl);
      setModalVisible(false);
      setNewBookTitle('');
      setNewBookAuthor(null);
      setNewBookCoverUrl(null);
      loadProfile();
    } catch (e) {
      Alert.alert('Error', 'No se pudo añadir el libro');
    }
  };

  const handleRemoveBook = async (id: number) => {
    try {
      await profileService.removeBook(id);
      loadProfile();
    } catch (e) {
      Alert.alert('Error', 'No se pudo eliminar el libro');
    }
  };

  if (!profileData) {
    return <View style={styles.container}><Text>Cargando...</Text></View>;
  }

  // Filter books by title or author locally
  const filteredBooks = profileData.books.filter(book => {
    const q = searchQuery.toLowerCase();
    const titleMatch = book.bookTitle.toLowerCase().includes(q);
    const authorMatch = book.bookAuthor ? book.bookAuthor.toLowerCase().includes(q) : false;
    return titleMatch || authorMatch;
  });

  const statusMap: Record<string, string> = {
    reading: 'Leyendo',
    favorite: 'Favorito',
    read: 'Leído'
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.name}>{profileData.user.name}</Text>
        <Text style={styles.email}>{profileData.user.email}</Text>
        {profileData.user.pin && (
          <Text style={styles.pinText}>PIN: {profileData.user.pin}</Text>
        )}
        <Text style={styles.friendsCount}>{profileData.friendsCount} Amigos</Text>
        
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Mis Libros</Text>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Añadir</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.localSearchInput}
        placeholder="Buscar en mis libros (título o autor)..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <FlatList
        data={filteredBooks}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.bookCard}>
            {item.bookCoverUrl ? (
              <Image source={{ uri: item.bookCoverUrl }} style={styles.bookCover} />
            ) : (
              <View style={[styles.bookCover, styles.placeholderCover]}>
                <Text style={styles.placeholderText}>?</Text>
              </View>
            )}
            <View style={styles.bookInfo}>
              <Text style={styles.bookTitle} numberOfLines={2}>{item.bookTitle}</Text>
              {item.bookAuthor && (
                <Text style={styles.bookAuthor} numberOfLines={1}>{item.bookAuthor}</Text>
              )}
              <Text style={styles.bookStatus}>Estado: {statusMap[item.status] || item.status}</Text>
            </View>
            <TouchableOpacity onPress={() => handleRemoveBook(item.id)}>
              <Text style={styles.deleteText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No tienes libros registrados.</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Añadir Libro</Text>
            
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

            <View style={styles.statusRow}>
              <TouchableOpacity 
                style={[styles.statusBtn, newBookStatus === 'reading' ? styles.statusActive : null]}
                onPress={() => setNewBookStatus('reading')}
              >
                <Text style={[styles.statusText, newBookStatus === 'reading' ? styles.statusTextActive : null]}>Leyendo</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusBtn, newBookStatus === 'favorite' ? styles.statusActive : null]}
                onPress={() => setNewBookStatus('favorite')}
              >
                <Text style={[styles.statusText, newBookStatus === 'favorite' ? styles.statusTextActive : null]}>Favorito</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusBtn, newBookStatus === 'read' ? styles.statusActive : null]}
                onPress={() => setNewBookStatus('read')}
              >
                <Text style={[styles.statusText, newBookStatus === 'read' ? styles.statusTextActive : null]}>Leído</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                <Text>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddBook} style={styles.saveBtn}>
                <Text style={{color: 'white'}}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 20, paddingTop: 50 },
  header: { alignItems: 'center', marginBottom: 30 },
  name: { fontSize: 24, fontWeight: 'bold' },
  email: { color: '#666', marginTop: 5 },
  pinText: { color: '#1c2e4a', fontSize: 16, fontWeight: 'bold', marginTop: 8, backgroundColor: '#e2e8f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  friendsCount: { color: '#1c2e4a', fontWeight: 'bold', marginTop: 10 },
  logoutBtn: { marginTop: 15, padding: 10, backgroundColor: '#ffcccc', borderRadius: 8 },
  logoutBtnText: { color: '#cc0000', fontWeight: 'bold' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold' },
  addBtnText: { color: '#1c2e4a', fontWeight: 'bold', fontSize: 16 },
  localSearchInput: { backgroundColor: '#fff', padding: 10, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#edf2f4', fontSize: 14 },
  bookCard: { backgroundColor: '#fff', padding: 15, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  bookCover: { width: 50, height: 75, borderRadius: 4, marginRight: 15 },
  placeholderCover: { backgroundColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#8d99ae', fontWeight: 'bold' },
  bookInfo: { flex: 1, justifyContent: 'center' },
  bookTitle: { fontSize: 16, fontWeight: 'bold' },
  bookAuthor: { fontSize: 14, color: '#666', marginTop: 2 },
  bookStatus: { color: '#666', marginTop: 5, fontSize: 12 },
  deleteText: { color: 'red', marginLeft: 10 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 15, width: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  input: { borderBottomWidth: 1, borderBottomColor: '#ccc', marginBottom: 20, fontSize: 16, paddingVertical: 5 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statusBtn: { padding: 10, borderRadius: 20, backgroundColor: '#eee' },
  statusActive: { backgroundColor: '#1c2e4a' },
  statusText: { fontWeight: 'bold', color: '#333' },
  statusTextActive: { color: '#ffffff' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  cancelBtn: { padding: 10, marginRight: 10 },
  saveBtn: { padding: 10, backgroundColor: '#1c2e4a', borderRadius: 8 }
});
