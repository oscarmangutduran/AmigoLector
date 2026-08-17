import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity>
            <Ionicons name="book-outline" size={24} color="#4A5043" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Amigo Lector</Text>
          <TouchableOpacity>
            <Ionicons name="notifications-outline" size={24} color="#4A5043" />
          </TouchableOpacity>
        </View>

        {/* Perfil Header */}
        <View style={styles.profileHeader}>
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1544717302-de2939b7ef71?q=80&w=200&auto=format&fit=crop' }} 
            style={styles.avatar} 
          />
          <Text style={styles.name}>Elena Torres</Text>
          <Text style={styles.username}>@elenareads</Text>
          <Text style={styles.bio}>"Perdida entre páginas y tazas de té. Buscando la próxima gran historia."</Text>
          
          <TouchableOpacity style={styles.editButton}>
            <Text style={styles.editButtonText}>Editar Perfil</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="book-outline" size={28} color="#4A5043" style={styles.statIcon} />
            <Text style={styles.statNumber}>42</Text>
            <Text style={styles.statLabel}>LIBROS{"\n"}ESTE AÑO</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="library-outline" size={28} color="#4A5043" style={styles.statIcon} />
            <Text style={styles.statNumber}>12k</Text>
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
            <Text style={styles.challengeProgressText}>42 / 50</Text>
          </View>
          
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarFill} />
          </View>
          <Text style={styles.challengeSubtitle}>
            ¡Vas por buen camino! 8 libros más para alcanzar tu meta.
          </Text>
        </View>

        {/* Géneros Favoritos */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Géneros Favoritos</Text>
          <View style={styles.tagsContainer}>
            {['Ficción Histórica', 'Fantasía', 'Misterio', 'Poesía', 'Clásicos'].map((genre, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{genre}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Estantería Virtual */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Estantería Virtual</Text>
          <View style={styles.booksGrid}>
            <Image source={{ uri: 'https://covers.openlibrary.org/b/id/8225261-L.jpg' }} style={styles.bookCover} />
            <Image source={{ uri: 'https://covers.openlibrary.org/b/id/10521270-L.jpg' }} style={styles.bookCover} />
            <Image source={{ uri: 'https://covers.openlibrary.org/b/id/12848261-L.jpg' }} style={styles.bookCover} />
            <Image source={{ uri: 'https://covers.openlibrary.org/b/id/12691448-L.jpg' }} style={styles.bookCover} />
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9F8F3', // Crema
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
    color: '#4A5043',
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
    color: '#1C1C1C',
    marginBottom: 4,
  },
  username: {
    fontSize: 14,
    color: '#8A8A8A',
    marginBottom: 12,
  },
  bio: {
    fontSize: 14,
    fontStyle: 'italic',
    color: '#4A5043',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
    lineHeight: 20,
  },
  editButton: {
    backgroundColor: '#95AF9A', // Verde pálido (pill)
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  editButtonText: {
    color: '#4A5043',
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
    backgroundColor: '#FCFBFA',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: '#EFEFEF',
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
    color: '#1C1C1C',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8A8A8A',
    textAlign: 'center',
    letterSpacing: 1,
  },
  challengeCard: {
    backgroundColor: '#FCFBFA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#EFEFEF',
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
    color: '#4A5043',
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  challengeProgressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5043',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#EBE9E1',
    borderRadius: 4,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '84%', // 42/50
    height: '100%',
    backgroundColor: '#95AF9A',
    borderRadius: 4,
  },
  challengeSubtitle: {
    fontSize: 12,
    color: '#8A8A8A',
  },
  sectionContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#1C1C1C',
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#EBE9E1',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  tagText: {
    color: '#4A5043',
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
    backgroundColor: '#EBE9E1',
  },
});
