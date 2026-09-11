import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, SafeAreaView, Platform, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import FeedbackModal from '../components/FeedbackModal';

export default function ProfileScreen({ navigation }: any) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');

      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch('http://localhost:4000/api/users/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data.data);
      } else {
        Alert.alert('Error', data.error || 'No se pudo cargar el perfil');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Problema de conexión al cargar el perfil');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    if (Platform.OS === 'web') {
      localStorage.removeItem('userToken');
    } else {
      await SecureStore.deleteItemAsync('userToken');
    }
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ marginBottom: 20 }}>No se pudo cargar la información del usuario.</Text>
        <TouchableOpacity 
          onPress={handleLogout}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#E53935', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 }}
        >
          <Ionicons name="log-out-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>Cerrar Sesión</Text>
        </TouchableOpacity>
        
        <FeedbackModal 
          visible={showLogoutModal}
          type="confirm"
          title="Cerrar sesión"
          message="¿Estás seguro de que quieres salir?"
          confirmText="Salir"
          cancelText="Cancelar"
          onConfirm={confirmLogout}
          onCancel={() => setShowLogoutModal(false)}
        />
      </SafeAreaView>
    );
  }

  const booksRead = profile.booksRead || 0;
  const pagesRead = profile.pagesRead || 0;
  const challengeGoal = profile.readingChallengeGoal || 0;
  
  // Calcular porcentaje para la barra
  let progressPercentage = 0;
  if (challengeGoal > 0) {
    progressPercentage = Math.min((booksRead / challengeGoal) * 100, 100);
  }

  // Parsear géneros (si es string separada por comas)
  let genres: string[] = [];
  if (profile.favoriteGenres) {
    genres = profile.favoriteGenres.split(',').map((g: string) => g.trim()).filter((g: string) => g);
  }

  const userBooks = profile.userBooks || [];
  const readingBooks = userBooks.filter((ub: any) => ub.status === 'READING');
  const toReadBooks = userBooks.filter((ub: any) => ub.status === 'WANT_TO_READ');
  const finishedBooks = userBooks.filter((ub: any) => ub.status === 'COMPLETED');

  const renderShelf = (title: string, books: any[], color: string) => {
    if (books.length === 0) return null;
    return (
      <View style={styles.shelfSection}>
        <View style={styles.shelfSectionHeader}>
          <View style={[styles.shelfDot, { backgroundColor: color }]} />
          <Text style={styles.shelfSectionTitle}>{title}</Text>
          <View style={styles.shelfSectionCountContainer}>
             <Text style={styles.shelfSectionCount}>{books.length}</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color="#8A8A8E" style={{marginLeft: 4}}/>
        </View>
        <View style={styles.shelfWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfList}>
            {books.map((ub, idx) => (
              <View key={ub.id || idx} style={styles.standingBook}>
                <Image 
                  source={{ uri: ub.book?.coverUrl || 'https://via.placeholder.com/60x90?text=Libro' }} 
                  style={styles.standingBookCover} 
                />
              </View>
            ))}
          </ScrollView>
          <View style={styles.woodPlank} />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity>
            <Ionicons name="book-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Amigo Lector</Text>
          <TouchableOpacity 
            onPress={handleLogout}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#E53935', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}
          >
            <Ionicons name="log-out-outline" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 12 }}>Salir</Text>
          </TouchableOpacity>
        </View>

        {/* Perfil Header */}
        <View style={styles.profileHeader}>
          <Image 
            source={{ uri: profile.profilePhoto || 'https://ui-avatars.com/api/?name=' + (profile.name || profile.username || 'User') + '&background=141418&color=FFFFFF' }} 
            style={styles.avatar} 
          />
          <Text style={styles.name}>{profile.name || profile.username}</Text>
          {profile.username && <Text style={styles.username}>@{profile.username}</Text>}
          <Text style={styles.bio}>{profile.bio ? `"${profile.bio}"` : "Añade una biografía para que otros te conozcan."}</Text>
          
          <TouchableOpacity style={styles.editButton} onPress={() => navigation.navigate('EditProfile', { profile })}>
            <Text style={styles.editButtonText}>Editar Perfil</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="book-outline" size={28} color="#FFFFFF" style={styles.statIcon} />
            <Text style={styles.statNumber}>{booksRead}</Text>
            <Text style={styles.statLabel}>LIBROS{"\n"}LEÍDOS</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="library-outline" size={28} color="#FFFFFF" style={styles.statIcon} />
            <Text style={styles.statNumber}>{pagesRead}</Text>
            <Text style={styles.statLabel}>PÁGINAS{"\n"}LEÍDAS</Text>
          </View>
        </View>

        {/* Reto de Lectura */}
        <View style={styles.challengeCard}>
          <View style={styles.challengeHeader}>
            <View style={styles.challengeTitleRow}>
              <Ionicons name="trophy-outline" size={20} color="#789A7A" />
              <Text style={styles.challengeTitle}>Reto de Lectura 2024</Text>
            </View>
            <Text style={styles.challengeProgressText}>{booksRead} / {challengeGoal > 0 ? challengeGoal : '?'}</Text>
          </View>
          
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: `${progressPercentage}%` }]} />
          </View>
          <Text style={styles.challengeSubtitle}>
            {challengeGoal > 0 
              ? (booksRead >= challengeGoal 
                ? "¡Felicidades! Has completado tu reto." 
                : `¡Vas por buen camino! ${challengeGoal - booksRead} libros más para alcanzar tu meta.`)
              : "Configura tu reto de lectura editando tu perfil."}
          </Text>
        </View>

        {/* Géneros Favoritos */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Géneros Favoritos</Text>
          {genres.length > 0 ? (
            <View style={styles.tagsContainer}>
              {genres.map((genre, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{genre}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{color: '#A0A59A', fontStyle: 'italic'}}>Aún no has añadido géneros favoritos.</Text>
          )}
        </View>

        {/* Estantería Virtual (Bookshelf) */}
        <View style={styles.bookshelfContainer}>
          <View style={styles.bookshelfTitleRow}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="library" size={24} color="#F48342" />
              <Text style={styles.bookshelfTitle}> Amigo Lector</Text>
            </View>
            <Ionicons name="ellipsis-vertical" size={20} color="#8A8A8E" />
          </View>
          
          {userBooks.length === 0 && (
            <Text style={{color: '#A0A59A', fontStyle: 'italic', paddingBottom: 20}}>Tu estantería está vacía.</Text>
          )}

          {renderShelf('Leyendo', readingBooks, '#4CAF50')}
          {renderShelf('Quiero Leer', toReadBooks, '#2196F3')}
          {renderShelf('Terminados', finishedBooks, '#8BC34A')}
        </View>

      </ScrollView>

      <FeedbackModal 
        visible={showLogoutModal}
        type="confirm"
        title="Cerrar sesión"
        message="¿Estás seguro de que quieres salir?"
        confirmText="Salir"
        cancelText="Cancelar"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#161913', // Crema
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  username: {
    fontSize: 14,
    color: '#A0A59A',
    marginBottom: 12,
  },
  bio: {
    fontSize: 14,
    fontStyle: 'italic',
    color: '#FFFFFF',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
    lineHeight: 20,
  },
  editButton: {
    backgroundColor: '#EAE3D2',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  editButtonText: {
    color: '#1A1A1A',
    fontWeight: '600',
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#262C21',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: '#353A2F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A0A59A',
    textAlign: 'center',
    letterSpacing: 1,
  },
  challengeCard: {
    backgroundColor: '#262C21',
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#353A2F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  challengeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  challengeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  challengeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  challengeProgressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#1F241C',
    borderRadius: 4,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#EAE3D2',
    borderRadius: 4,
  },
  challengeSubtitle: {
    fontSize: 12,
    color: '#A0A59A',
  },
  sectionContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#1F241C',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },
  booksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  bookCover: {
    width: '48%',
    aspectRatio: 2 / 3,
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#1F241C',
  },
  bookshelfContainer: {
    backgroundColor: '#262C21', // Dark background for the shelf
    borderRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 8,
    marginBottom: 40,
  },
  bookshelfTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  bookshelfTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F48342', // Orange title
    marginLeft: 8,
  },
  shelfSection: {
    marginBottom: 30,
  },
  shelfSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  shelfDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 4,
  },
  shelfSectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  shelfSectionCountContainer: {
    backgroundColor: '#333333',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  shelfSectionCount: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: 'bold',
  },
  shelfWrapper: {
    position: 'relative',
    height: 100, // Total height for books and plank
  },
  shelfList: {
    alignItems: 'flex-end', // Align books to the bottom
    paddingHorizontal: 10,
    gap: 4,
    paddingBottom: 16, // Space for the plank
  },
  woodPlank: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: '#353A2F', // Brown wood color
    borderRadius: 4,
    borderBottomWidth: 4,
    borderBottomColor: '#1F241C', // Shadow on wood
  },
  standingBook: {
    width: 45, // Book width
    height: 75, // Book height
    backgroundColor: '#262C21',
    marginRight: 2,
    borderRadius: 2,
    overflow: 'hidden',
    borderLeftWidth: 1.5,
    borderLeftColor: 'rgba(255,255,255,0.2)', // 3D highlight edge
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 2,
    elevation: 4,
    zIndex: 2, // Stay above plank
  },
  standingBookCover: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
});
