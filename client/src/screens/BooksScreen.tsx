import React, { useState, useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  Platform, 
  Image,
  ScrollView
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import AddBookModal from '../components/AddBookModal';
import BookOptionsModal from '../components/BookOptionsModal';
import { colors, borderRadius, shadows, fonts } from '../theme/colors';

interface Book {
  id: number;
  title: string;
  author: string;
  coverUrl?: string;
  pages?: number;
}

interface UserBook {
  id: number;
  status: 'WANT_TO_READ' | 'READING' | 'COMPLETED';
  progress?: number;
  rating?: number;
  book: Book;
}

type FilterStatus = 'ALL' | 'READING' | 'WANT_TO_READ' | 'COMPLETED';

export default function BooksScreen() {
  const [books, setBooks] = useState<UserBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('ALL');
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

  const filteredBooks = useMemo(() => {
    if (activeFilter === 'ALL') return books;
    return books.filter(b => b.status === activeFilter);
  }, [books, activeFilter]);

  const counts = useMemo(() => {
    return {
      all: books.length,
      reading: books.filter(b => b.status === 'READING').length,
      wantToRead: books.filter(b => b.status === 'WANT_TO_READ').length,
      completed: books.filter(b => b.status === 'COMPLETED').length,
    };
  }, [books]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'READING':
        return {
          label: 'Leyendo',
          color: colors.status.reading,
          bg: colors.status.readingBg,
          icon: 'bookmark' as const,
        };
      case 'COMPLETED':
        return {
          label: 'Terminado',
          color: colors.primary,
          bg: colors.status.completedBg,
          icon: 'checkmark-circle' as const,
        };
      case 'WANT_TO_READ':
      default:
        return {
          label: 'Quiero Leer',
          color: colors.status.wantToRead,
          bg: colors.status.wantToReadBg,
          icon: 'time' as const,
        };
    }
  };

  const renderBookItem = ({ item }: { item: UserBook }) => {
    const badge = getStatusBadge(item.status);

    return (
      <TouchableOpacity 
        style={styles.bookCard} 
        onPress={() => setSelectedBookForOptions(item)}
        activeOpacity={0.85}
      >
        {/* Cover with realistic book shadow */}
        <View style={styles.coverWrapper}>
          {item.book.coverUrl ? (
            <Image source={{ uri: item.book.coverUrl }} style={styles.bookCover} />
          ) : (
            <View style={styles.bookCoverFallback}>
              <Ionicons name="book-outline" size={26} color={colors.primary} />
            </View>
          )}
        </View>

        {/* Book Details */}
        <View style={styles.bookDetails}>
          <View style={styles.titleRow}>
            <Text style={styles.bookTitle} numberOfLines={2}>{item.book.title}</Text>
            <TouchableOpacity 
              style={styles.optionsIconBtn} 
              onPress={() => setSelectedBookForOptions(item)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="ellipsis-vertical" size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.bookAuthor} numberOfLines={1}>{item.book.author}</Text>

          {/* Status & Rating */}
          <View style={styles.metaRow}>
            <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
              <Ionicons name={badge.icon} size={11} color={badge.color} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeText, { color: badge.color }]}>{badge.label}</Text>
            </View>

            {item.rating ? (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color={colors.primary} />
                <Text style={styles.ratingValue}>{item.rating}</Text>
              </View>
            ) : null}
          </View>

          {/* Progress Bar (if reading) */}
          {item.status === 'READING' && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBarBackground}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { width: `${Math.min(100, Math.max(10, item.progress || 25))}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {item.progress ? `${item.progress}%` : 'En progreso'}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mi Biblioteca</Text>
          <Text style={styles.headerSubtitle}>{books.length} {books.length === 1 ? 'libro registrado' : 'libros registrados'}</Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => setIsModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={20} color={colors.white} />
          <Text style={styles.addButtonText}>Añadir</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips Bar */}
      <View style={styles.filtersWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScroll}>
          <TouchableOpacity 
            style={[styles.filterChip, activeFilter === 'ALL' && styles.filterChipActive]}
            onPress={() => setActiveFilter('ALL')}
            activeOpacity={0.8}
          >
            <Text style={[styles.filterChipText, activeFilter === 'ALL' && styles.filterChipTextActive]}>
              Todos ({counts.all})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.filterChip, activeFilter === 'READING' && styles.filterChipActive]}
            onPress={() => setActiveFilter('READING')}
            activeOpacity={0.8}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.status.reading }]} />
            <Text style={[styles.filterChipText, activeFilter === 'READING' && styles.filterChipTextActive]}>
              Leyendo ({counts.reading})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.filterChip, activeFilter === 'WANT_TO_READ' && styles.filterChipActive]}
            onPress={() => setActiveFilter('WANT_TO_READ')}
            activeOpacity={0.8}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.status.wantToRead }]} />
            <Text style={[styles.filterChipText, activeFilter === 'WANT_TO_READ' && styles.filterChipTextActive]}>
              Por leer ({counts.wantToRead})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.filterChip, activeFilter === 'COMPLETED' && styles.filterChipActive]}
            onPress={() => setActiveFilter('COMPLETED')}
            activeOpacity={0.8}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.filterChipText, activeFilter === 'COMPLETED' && styles.filterChipTextActive]}>
              Leídos ({counts.completed})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Book List / States */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando tu estantería...</Text>
        </View>
      ) : filteredBooks.length === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="book-outline" size={38} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>
            {activeFilter === 'ALL' ? 'Tu estantería está vacía' : 'Sin libros en esta sección'}
          </Text>
          <Text style={styles.emptySubText}>
            {activeFilter === 'ALL' 
              ? 'Busca libros en nuestro catálogo o agrégalos manualmente para llevar el seguimiento de tu lectura.'
              : 'Cambia el estado de tus libros para verlos aquí.'}
          </Text>
          <TouchableOpacity 
            style={styles.addFirstButton} 
            onPress={() => setIsModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle-outline" size={18} color={colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.addFirstButtonText}>Añadir mi primer libro</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredBooks}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderBookItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modals */}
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
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 4,
  },
  filtersWrapper: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  filtersScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  filterChipActive: {
    backgroundColor: colors.surfaceHover,
    borderColor: colors.primary,
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  filterChipText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: colors.cream,
    fontWeight: '700',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  coverWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  bookCover: {
    width: 68,
    height: 100,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
  },
  bookCoverFallback: {
    width: 68,
    height: 100,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookDetails: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bookTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    lineHeight: 20,
    marginRight: 8,
  },
  optionsIconBtn: {
    padding: 2,
  },
  bookAuthor: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
    backgroundColor: 'rgba(229, 169, 59, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
  },
  ratingValue: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
    marginLeft: 3,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  progressBarBackground: {
    flex: 1,
    height: 5,
    backgroundColor: colors.surfaceHover,
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.status.reading,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
    minWidth: 32,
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
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 280,
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  addFirstButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
