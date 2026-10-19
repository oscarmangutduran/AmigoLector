import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  Alert, 
  FlatList, 
  Image, 
  ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, shadows } from '../theme/colors';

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
  const [status, setStatus] = useState<'WANT_TO_READ' | 'READING' | 'COMPLETED'>('WANT_TO_READ');
  const [rating, setRating] = useState(0);
  const [pagesInput, setPagesInput] = useState('0');
  const [isSaving, setIsSaving] = useState(false);

  const searchBooks = async () => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    try {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=10`);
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
      Alert.alert('Error de búsqueda', error.message || 'No se pudo conectar con el catálogo.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveBook = async () => {
    if (!selectedBook) return;

    if (status === 'COMPLETED' && rating === 0) {
      Alert.alert('Calificación requerida', 'Por favor, asigna una calificación en estrellas al libro terminado.');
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
        Alert.alert('Éxito', 'Libro añadido a tu estantería');
        onSuccess();
        handleClose();
      } else {
        Alert.alert('Error', data.error || data.message || 'No se pudo registrar el libro');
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

  const renderSearchResult = ({ item }: { item: BookResult }) => (
    <TouchableOpacity 
      style={styles.resultItem}
      onPress={() => {
        setSelectedBook(item);
        setPagesInput(item.pages ? item.pages.toString() : '0');
      }}
      activeOpacity={0.8}
    >
      {item.coverUrl ? (
        <Image source={{ uri: item.coverUrl }} style={styles.resultCover} />
      ) : (
        <View style={styles.resultCoverPlaceholder}>
          <Ionicons name="book-outline" size={20} color={colors.primary} />
        </View>
      )}
      <View style={styles.resultMeta}>
        <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.resultAuthor} numberOfLines={1}>
          {item.authors?.join(', ') || 'Autor desconocido'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            {selectedBook ? (
              <TouchableOpacity onPress={() => setSelectedBook(null)} style={styles.headerBtn} activeOpacity={0.8}>
                <Ionicons name="arrow-back" size={20} color={colors.cream} />
              </TouchableOpacity>
            ) : <View style={{ width: 36 }} />}

            <Text style={styles.modalTitle}>
              {selectedBook ? 'Añadir a mi Biblioteca' : 'Buscar en el Catálogo'}
            </Text>

            <TouchableOpacity onPress={handleClose} style={styles.headerBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>
          
          {!selectedBook ? (
            <View style={styles.searchSection}>
              {/* Search Bar */}
              <View style={styles.searchRow}>
                <View style={styles.searchBar}>
                  <Ionicons name="search" size={18} color={colors.muted} style={{ marginRight: 8 }} />
                  <TextInput 
                    style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                    value={query} 
                    onChangeText={setQuery} 
                    placeholder="Título, autor o ISBN..." 
                    placeholderTextColor={colors.darkMuted}
                    onSubmitEditing={searchBooks}
                    returnKeyType="search"
                    autoFocus
                  />
                  {query.length > 0 && (
                    <TouchableOpacity onPress={() => setQuery('')}>
                      <Ionicons name="close-circle" size={16} color={colors.muted} />
                    </TouchableOpacity>
                  )}
                </View>

                <TouchableOpacity 
                  style={styles.searchSubmitBtn} 
                  onPress={searchBooks} 
                  disabled={isSearching}
                  activeOpacity={0.85}
                >
                  {isSearching ? (
                    <ActivityIndicator size="small" color="#0B0E0B" />
                  ) : (
                    <Text style={styles.searchSubmitText}>Buscar</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Results List */}
              {isSearching ? (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Consultando catálogo...</Text>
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
                      <View style={styles.emptySearch}>
                        <Text style={styles.emptySearchText}>No se encontraron libros para "{query}".</Text>
                      </View>
                    ) : (
                      <View style={styles.initialSearchHint}>
                        <Ionicons name="library-outline" size={36} color={colors.primary} />
                        <Text style={styles.initialHintText}>
                          Escribe el título de tu próxima lectura y presiona Buscar.
                        </Text>
                      </View>
                    )
                  }
                />
              )}
            </View>
          ) : (
            <View style={styles.confirmSection}>
              <View style={styles.selectedBookCard}>
                {selectedBook.coverUrl ? (
                  <Image source={{ uri: selectedBook.coverUrl }} style={styles.selectedCover} />
                ) : (
                  <View style={styles.selectedCoverFallback}>
                    <Ionicons name="book" size={32} color={colors.primary} />
                  </View>
                )}

                <View style={styles.selectedDetails}>
                  <Text style={styles.selectedTitle} numberOfLines={2}>{selectedBook.title}</Text>
                  <Text style={styles.selectedAuthor} numberOfLines={1}>
                    {selectedBook.authors?.join(', ') || 'Autor desconocido'}
                  </Text>
                  {selectedBook.description ? (
                    <Text style={styles.selectedDesc} numberOfLines={3}>
                      {selectedBook.description}
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Pages Input */}
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Total de páginas</Text>
                <View style={styles.pagesInputBox}>
                  <TextInput
                    style={[styles.pagesInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                    keyboardType="numeric"
                    value={pagesInput}
                    onChangeText={setPagesInput}
                  />
                  <Text style={styles.pagesUnit}>págs.</Text>
                </View>
              </View>

              {/* Status Chips */}
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Estado de Lectura</Text>
                <View style={styles.statusChipsRow}>
                  <TouchableOpacity 
                    style={[styles.statusChip, status === 'WANT_TO_READ' && styles.statusChipActive]}
                    onPress={() => setStatus('WANT_TO_READ')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.statusChipText, status === 'WANT_TO_READ' && styles.statusChipTextActive]}>
                      Quiero Leer
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.statusChip, status === 'READING' && styles.statusChipActive]}
                    onPress={() => setStatus('READING')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.statusChipText, status === 'READING' && styles.statusChipTextActive]}>
                      Leyendo
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.statusChip, status === 'COMPLETED' && styles.statusChipActive]}
                    onPress={() => setStatus('COMPLETED')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.statusChipText, status === 'COMPLETED' && styles.statusChipTextActive]}>
                      Terminado
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Stars (If Completed) */}
              {status === 'COMPLETED' && (
                <View style={styles.ratingSection}>
                  <Text style={styles.fieldLabel}>Calificación de tu lectura</Text>
                  <View style={styles.starsWrapper}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TouchableOpacity 
                        key={star} 
                        onPress={() => setRating(star)}
                        style={{ padding: 4 }}
                        activeOpacity={0.8}
                      >
                        <Ionicons 
                          name={star <= rating ? 'star' : 'star-outline'} 
                          size={28} 
                          color={colors.primary} 
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity 
                style={[styles.submitBtn, isSaving && { opacity: 0.65 }]} 
                onPress={handleSaveBook}
                disabled={isSaving}
                activeOpacity={0.85}
              >
                {isSaving ? (
                  <ActivityIndicator color="#0B0E0B" />
                ) : (
                  <Text style={styles.submitBtnText}>Añadir a mi Colección</Text>
                )}
              </TouchableOpacity>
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContainer: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 560 : '100%',
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: 20,
    height: '88%',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
  },
  searchSection: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 13,
  },
  searchSubmitBtn: {
    backgroundColor: colors.primary,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    ...shadows.glow,
  },
  searchSubmitText: {
    color: '#0B0E0B',
    fontSize: 13,
    fontWeight: '700',
  },
  resultsList: {
    paddingBottom: 24,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F130F',
    borderRadius: borderRadius.md,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  resultCover: {
    width: 44,
    height: 64,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
  },
  resultCoverPlaceholder: {
    width: 44,
    height: 64,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultMeta: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.cream,
  },
  resultAuthor: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 10,
  },
  emptySearch: {
    alignItems: 'center',
    marginTop: 32,
  },
  emptySearchText: {
    color: colors.muted,
    fontSize: 13,
  },
  initialSearchHint: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 48,
    paddingHorizontal: 20,
  },
  initialHintText: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  confirmSection: {
    flex: 1,
  },
  selectedBookCard: {
    flexDirection: 'row',
    backgroundColor: '#0E130E',
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  selectedCover: {
    width: 64,
    height: 96,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
  },
  selectedCoverFallback: {
    width: 64,
    height: 96,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedDetails: {
    flex: 1,
    marginLeft: 14,
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.cream,
  },
  selectedAuthor: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 2,
    fontWeight: '600',
  },
  selectedDesc: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 6,
    lineHeight: 15,
  },
  fieldRow: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 8,
  },
  pagesInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    height: 42,
    maxWidth: 140,
  },
  pagesInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
    fontWeight: '700',
  },
  pagesUnit: {
    color: colors.muted,
    fontSize: 12,
  },
  statusChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  statusChipActive: {
    backgroundColor: colors.surfaceHover,
    borderColor: colors.primary,
  },
  statusChipText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  statusChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  ratingSection: {
    marginBottom: 20,
    alignItems: 'center',
  },
  starsWrapper: {
    flexDirection: 'row',
    marginTop: 6,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
    ...shadows.glow,
  },
  submitBtnText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
  },
});
