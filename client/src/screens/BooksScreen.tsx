import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, SafeAreaView, Platform, Image } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from '@react-navigation/native';
import AddBookModal from '../components/AddBookModal';
import BookOptionsModal from '../components/BookOptionsModal';
import { Ionicons } from '@expo/vector-icons';

interface Book {
  id: number;
  title: string;
  author: string;
  coverUrl?: string;
}

interface UserBook {
  id: number;
  status: 'WANT_TO_READ' | 'READING' | 'COMPLETED';
  progress?: number;
  rating?: number;
  book: Book;
}

export default function BooksScreen() {
  const [books, setBooks] = useState<UserBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedBookForOptions, setSelectedBookForOptions] = useState<UserBook | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const fetchBooks = async () => {
    setIsLoading(true);
    try {
      let storedToken = null;
      if (Platform.OS === 'web') {
        storedToken = localStorage.getItem('userToken');
      } else {
        storedToken = await SecureStore.getItemAsync('userToken');
      }
      setToken(storedToken);
      
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      const res = await fetch('http://localhost:4000/api/books/my-books', {
        headers: {
          'Authorization': `Bearer ${storedToken}`
        }
      });
      
      const data = await res.json();
      if (res.ok) {
        setBooks(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching books:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBooks();
    }, [])
  );

  const getStatusText = (status: string) => {
    switch(status) {
      case 'WANT_TO_READ': return 'Quiero Leer';
      case 'READING': return 'Leyendo';
      case 'COMPLETED': return 'Terminado';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'WANT_TO_READ': return '#A0A0A0';
      case 'READING': return '#F5A623';
      case 'COMPLETED': return '#4A5043';
      default: return '#5C6053';
    }
  };

  const renderBookItem = ({ item }: { item: UserBook }) => (
    <TouchableOpacity style={styles.bookCard} onPress={() => setSelectedBookForOptions(item)}>
      {item.book.coverUrl ? (
        <Image source={{ uri: item.book.coverUrl }} style={styles.bookCover} />
      ) : (
        <View style={styles.bookCoverPlaceholder}>
          <Ionicons name="book" size={32} color="#A0A0A0" />
        </View>
      )}
      <View style={styles.bookInfo}>
        <Text style={styles.bookTitle}>{item.book.title}</Text>
        <Text style={styles.bookAuthor}>{item.book.author}</Text>
        <View style={styles.statusBadgeContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusBadgeText}>{getStatusText(item.status)}</Text>
          </View>
          {item.status === 'COMPLETED' && item.rating ? (
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color="#F5A623" />
              <Text style={styles.ratingText}>{item.rating}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mis Libros</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setIsModalVisible(true)}>
          <Ionicons name="add" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      ) : books.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="library-outline" size={64} color="#E6E3D6" />
          <Text style={styles.emptyText}>No tienes libros en tu colección.</Text>
          <Text style={styles.emptySubText}>¡Agrega tu primer libro para empezar a leer!</Text>
          <TouchableOpacity style={styles.addFirstButton} onPress={() => setIsModalVisible(true)}>
            <Text style={styles.addFirstButtonText}>Agregar Libro</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={books}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderBookItem}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {token && (
        <>
          <AddBookModal 
            visible={isModalVisible} 
            onClose={() => setIsModalVisible(false)} 
            onSuccess={fetchBooks}
            userToken={token}
          />
          <BookOptionsModal
            visible={!!selectedBookForOptions}
            onClose={() => setSelectedBookForOptions(null)}
            onSuccess={fetchBooks}
            userToken={token}
            userBook={selectedBookForOptions}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#161913',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    backgroundColor: '#4A5043',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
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
  addFirstButton: {
    backgroundColor: '#EAE3D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  addFirstButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContainer: {
    padding: 16,
  },
  bookCard: {
    flexDirection: 'row',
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
  bookCoverPlaceholder: {
    width: 70,
    height: 100,
    backgroundColor: '#1F241C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookCover: {
    width: 70,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#1F241C',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bookAuthor: {
    fontSize: 14,
    color: '#A0A59A',
    marginBottom: 12,
  },
  statusBadgeContainer: {
    flexDirection: 'row',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: '#FFECC2',
  },
  ratingText: {
    color: '#D48806',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
});
