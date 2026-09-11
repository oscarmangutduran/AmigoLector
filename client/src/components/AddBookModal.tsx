import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, FlatList, Image, ActivityIndicator, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AddBookModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userToken: string;
}

interface BookResult {
  id: string;
  title: string;
  authors?: string[];
  description?: string;
  coverUrl?: string;
  pages?: number;
}

export default function AddBookModal({ visible, onClose, onSuccess, userToken }: AddBookModalProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BookResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [selectedBook, setSelectedBook] = useState<BookResult | null>(null);
  const [status, setStatus] = useState('WANT_TO_READ');
  const [rating, setRating] = useState(0);
  const [pagesInput, setPagesInput] = useState('0');
  const [isSaving, setIsSaving] = useState(false);

  // Se eliminó la búsqueda en vivo (useEffect) para evitar agotar 
  // el límite de peticiones gratuitas.

  const searchBooks = async (customQuery?: string | any) => {
    const q = typeof customQuery === 'string' ? customQuery : query;
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    
    try {
      // Usamos Open Library API porque no tiene bloqueos tan estrictos como Google Books
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10`);
      
      if (!res.ok) {
        throw new Error(`Open Library API falló con estado: ${res.status}`);
      }

      const data = await res.json();
      
      if (data.docs) {
        const mappedResults: BookResult[] = data.docs.map((doc: any) => ({
          id: doc.key,
          title: doc.title,
          authors: doc.author_name,
          description: doc.first_sentence ? doc.first_sentence[0] : '',
          coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : undefined,
          pages: doc.number_of_pages_median || 0,
        }));
        setSearchResults(mappedResults);
      } else {
        setSearchResults([]);
      }
    } catch (error: any) {
      console.error('Search error:', error);
      Alert.alert('Error de búsqueda', error.message || 'No se pudo conectar con el servidor.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveBook = async () => {
    if (!selectedBook) return;

    if (status === 'COMPLETED' && rating === 0) {
      Alert.alert('Valoración requerida', 'Por favor, asigna una valoración al libro terminado.');
      return;
    }

    setIsSaving(true);
    try {
      const { title, authors, description, coverUrl } = selectedBook;
      const authorName = authors && authors.length > 0 ? authors.join(', ') : 'Desconocido';
      const finalPages = parseInt(pagesInput) || 0;

      const payload: any = {
        title,
        author: authorName,
        description: description || '',
        coverUrl: coverUrl || '',
        pages: finalPages,
        status,
      };

      if (status === 'COMPLETED' && rating > 0) {
        payload.rating = rating;
      }

      const res = await fetch('http://localhost:4000/api/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        Alert.alert('Éxito', 'Libro agregado a tu colección');
        onSuccess();
        handleClose();
      } else {
        Alert.alert('Error', data.error || data.message || 'No se pudo agregar el libro');
      }
    } catch (error) {
      Alert.alert('Error de Red', 'No se pudo conectar al servidor');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setQuery('');
    setSearchResults([]);
    setSelectedBook(null);
    setStatus('WANT_TO_READ');
    setRating(0);
    setPagesInput('0');
    onClose();
  };

  const renderSearchResult = ({ item }: { item: BookResult }) => {
    return (
      <TouchableOpacity 
        style={styles.searchResultItem}
        onPress={() => {
          setSelectedBook(item);
          setPagesInput(item.pages ? item.pages.toString() : '0');
        }}
      >
        {item.coverUrl ? (
          <Image source={{ uri: item.coverUrl }} style={styles.resultCover} />
        ) : (
          <View style={styles.resultCoverPlaceholder}>
            <Ionicons name="book" size={24} color="#A0A0A0" />
          </View>
        )}
        <View style={styles.resultInfo}>
          <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.resultAuthor} numberOfLines={1}>
            {item.authors?.join(', ') || 'Desconocido'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#E6E3D6" />
      </TouchableOpacity>
    );
  };

  const renderStars = () => {
    return (
      <View style={styles.ratingContainer}>
        <Text style={styles.ratingLabel}>Valora tu lectura:</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => {
            let iconName: 'star' | 'star-half-outline' | 'star-outline' = 'star-outline';
            if (rating >= star) iconName = 'star';
            else if (rating >= star - 0.5) iconName = 'star-half-outline';

            return (
              <View key={star} style={styles.starWrapper}>
                <Ionicons 
                  name={iconName} 
                  size={36} 
                  color={rating >= star - 0.5 ? '#F5A623' : '#E6E3D6'} 
                  style={styles.starIcon}
                />
                <TouchableOpacity 
                  style={styles.starHalfLeft} 
                  onPress={() => setRating(star - 0.5)} 
                />
                <TouchableOpacity 
                  style={styles.starHalfRight} 
                  onPress={() => setRating(star)} 
                />
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            {selectedBook && (
              <TouchableOpacity onPress={() => setSelectedBook(null)} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <Text style={styles.modalTitle}>
              {selectedBook ? 'Confirmar Libro' : 'Buscar Libro'}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          {!selectedBook ? (
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={20} color="#8A8A8E" style={styles.searchIcon} />
                <TextInput 
                  style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                  value={query} 
                  onChangeText={setQuery} 
                  placeholder="Título, autor o ISBN..." 
                  onSubmitEditing={searchBooks}
                  returnKeyType="search"
                  autoFocus
                />
                {query.length > 0 && (
                  <TouchableOpacity onPress={() => setQuery('')}>
                    <Ionicons name="close-circle" size={20} color="#8A8A8E" />
                  </TouchableOpacity>
                )}
              </View>
              
              <TouchableOpacity style={styles.searchButton} onPress={searchBooks} disabled={isSearching}>
                <Text style={styles.searchButtonText}>{isSearching ? 'Buscando...' : 'Buscar'}</Text>
              </TouchableOpacity>

              {isSearching ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                </View>
              ) : (
                <FlatList
                  data={searchResults}
                  keyExtractor={(item) => item.id}
                  renderItem={renderSearchResult}
                  contentContainerStyle={styles.resultsList}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  ListEmptyComponent={
                    query.trim().length > 0 && !isSearching && searchResults.length === 0 ? (
                      <Text style={styles.emptyText}>Presiona buscar para ver los resultados.</Text>
                    ) : null
                  }
                />
              )}
            </View>
          ) : (
            <View style={styles.confirmContainer}>
              <View style={styles.selectedBookInfo}>
                {selectedBook.coverUrl ? (
                  <Image 
                    source={{ uri: selectedBook.coverUrl }} 
                    style={styles.selectedCover} 
                  />
                ) : (
                  <View style={[styles.selectedCover, styles.selectedCoverPlaceholder]}>
                    <Ionicons name="book" size={40} color="#A0A0A0" />
                  </View>
                )}
                <View style={styles.selectedTextInfo}>
                  <Text style={styles.selectedTitle}>{selectedBook.title}</Text>
                  <Text style={styles.selectedAuthor}>{selectedBook.authors?.join(', ') || 'Desconocido'}</Text>
                  {selectedBook.description && (
                     <Text style={styles.selectedDescription} numberOfLines={4}>
                       {selectedBook.description}
                     </Text>
                  )}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Páginas del libro</Text>
                <TextInput
                  style={[styles.searchInput, { backgroundColor: '#262C21', paddingHorizontal: 12 }]}
                  keyboardType="numeric"
                  value={pagesInput}
                  onChangeText={setPagesInput}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>¿En qué estado lo quieres guardar?</Text>
                <View style={styles.statusContainer}>
                  <TouchableOpacity 
                    style={[styles.statusButton, status === 'WANT_TO_READ' && styles.statusButtonActive]}
                    onPress={() => setStatus('WANT_TO_READ')}
                  >
                    <Text style={[styles.statusText, status === 'WANT_TO_READ' && styles.statusTextActive]}>Quiero Leer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.statusButton, status === 'READING' && styles.statusButtonActive]}
                    onPress={() => setStatus('READING')}
                  >
                    <Text style={[styles.statusText, status === 'READING' && styles.statusTextActive]}>Leyendo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.statusButton, status === 'COMPLETED' && styles.statusButtonActive]}
                    onPress={() => setStatus('COMPLETED')}
                  >
                    <Text style={[styles.statusText, status === 'COMPLETED' && styles.statusTextActive]}>Terminado</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {status === 'COMPLETED' && renderStars()}

              <View style={styles.footer}>
                <TouchableOpacity 
                  style={[styles.submitButton, isSaving && { opacity: 0.7 }]} 
                  onPress={handleSaveBook}
                  disabled={isSaving}
                >
                  <Text style={styles.submitButtonText}>{isSaving ? 'Guardando...' : 'Agregar a mi Colección'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#161913',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    height: '90%', // Mayor altura para acomodar la lista
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    marginRight: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  closeButton: {
    fontSize: 24,
    color: '#A0A59A',
    padding: 8,
  },
  searchContainer: {
    flex: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262C21',
    borderWidth: 1,
    borderColor: '#353A2F',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  searchButton: {
    backgroundColor: '#EAE3D2',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  searchButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultsList: {
    paddingBottom: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262C21',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#353A2F',
  },
  resultCover: {
    width: 50,
    height: 75,
    borderRadius: 4,
    backgroundColor: '#1F241C',
  },
  resultCoverPlaceholder: {
    width: 50,
    height: 75,
    borderRadius: 4,
    backgroundColor: '#1F241C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  resultAuthor: {
    fontSize: 14,
    color: '#A0A59A',
  },
  emptyText: {
    textAlign: 'center',
    color: '#A0A59A',
    marginTop: 20,
  },
  confirmContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  selectedBookInfo: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: '#262C21',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#353A2F',
  },
  selectedCover: {
    width: 80,
    height: 120,
    borderRadius: 6,
  },
  selectedCoverPlaceholder: {
    backgroundColor: '#1F241C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedTextInfo: {
    flex: 1,
    marginLeft: 16,
  },
  selectedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  selectedAuthor: {
    fontSize: 14,
    color: '#A0A59A',
    marginBottom: 8,
  },
  selectedDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#353A2F',
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#262C21',
  },
  statusButtonActive: {
    backgroundColor: '#EAE3D2',
    borderColor: '#5C6053',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statusTextActive: {
    color: '#FFFFFF',
  },
  ratingContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  starIcon: {
    marginHorizontal: 0,
  },
  starWrapper: {
    position: 'relative',
    width: 36,
    height: 36,
    marginHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  starHalfLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    zIndex: 1,
  },
  starHalfRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    zIndex: 1,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#353A2F',
  },
  submitButton: {
    backgroundColor: '#4A5043',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
