import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Platform, 
  ActivityIndicator, 
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import FeedbackModal from '../components/FeedbackModal';
import { colors, borderRadius, shadows, fonts } from '../theme/colors';
import { useAuth } from '../context/AuthContext';

interface UploadedImage {
  id: string;
  imageUrl: string;
  content?: string | null;
  createdAt: string;
}

function parsePostImages(rawImageUrl?: string | null): string[] {
  if (!rawImageUrl) return [];
  try {
    if (rawImageUrl.trim().startsWith('[')) {
      const parsed = JSON.parse(rawImageUrl);
      if (Array.isArray(parsed)) {
        return parsed.filter((uri): uri is string => typeof uri === 'string' && uri.trim().length > 0);
      }
    }
  } catch {
    // Fallback to single URL string
  }
  return rawImageUrl.trim().length > 0 ? [rawImageUrl] : [];
}

export default function ProfileScreen({ navigation }: any) {
  const { logout } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [selectedPostImage, setSelectedPostImage] = useState<UploadedImage | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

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

  const handleUploadPhoto = async () => {
    if (uploadingPhoto) return;
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (permission.status !== 'granted') {
          Alert.alert('Permiso requerido', 'Se necesita permiso para acceder a tus fotos.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const imageUri = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;

      const token = Platform.OS === 'web'
        ? localStorage.getItem('userToken')
        : await SecureStore.getItemAsync('userToken');

      if (!token) {
        Alert.alert('Error', 'No se encontró la sesión activa.');
        return;
      }

      setUploadingPhoto(true);
      const response = await fetch('http://localhost:4000/api/feed/post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: '',
          imageUrl: imageUri,
        }),
      });

      const json = await response.json();
      if (response.ok && json.success) {
        await fetchProfile();
      } else {
        Alert.alert('Error', json.error || 'No se pudo subir la imagen.');
      }
    } catch (error) {
      console.error('Error al subir imagen desde perfil:', error);
      Alert.alert('Error', 'No se pudo subir la imagen.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    try {
      const parent = navigation.getParent();
      if (parent) {
        parent.reset({ index: 0, routes: [{ name: 'Login' }] });
      } else {
        navigation.navigate('Login');
      }
    } catch (e) {
      // Fallback
    }
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando tu biblioteca...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  if (!profile) {
    return (
      <ScreenWrapper>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No se pudo cargar la información de perfil.</Text>
          <TouchableOpacity onPress={confirmLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>
      </ScreenWrapper>
    );
  }

  const booksRead = profile.booksRead || 0;
  const pagesRead = profile.pagesRead || 0;
  const challengeGoal = profile.readingChallengeGoal || 0;
  
  let progressPercentage = 0;
  if (challengeGoal > 0) {
    progressPercentage = Math.min((booksRead / challengeGoal) * 100, 100);
  }

  let genres: string[] = [];
  if (profile.favoriteGenres) {
    genres = profile.favoriteGenres.split(',').map((g: string) => g.trim()).filter((g: string) => g);
  }

  const userBooks = profile.userBooks || [];
  const readingBooks = userBooks.filter((ub: any) => ub.status === 'READING');
  const toReadBooks = userBooks.filter((ub: any) => ub.status === 'WANT_TO_READ');
  const finishedBooks = userBooks.filter((ub: any) => ub.status === 'COMPLETED');
  const uploadedImages: UploadedImage[] = (profile.uploadedImages || []).flatMap(
    (item: { id: number; imageUrl?: string | null; content?: string | null; createdAt: string }) =>
      parsePostImages(item?.imageUrl).map((uri, idx) => ({
        id: `${item.id}-${idx}`,
        imageUrl: uri,
        content: item.content,
        createdAt: item.createdAt,
      }))
  );

  const renderShelf = (title: string, books: any[], color: string) => {
    if (books.length === 0) return null;
    return (
      <View style={styles.shelfSection}>
        <View style={styles.shelfHeaderRow}>
          <View style={[styles.shelfDot, { backgroundColor: color }]} />
          <Text style={styles.shelfTitle}>{title}</Text>
          <View style={styles.shelfCountBadge}>
            <Text style={styles.shelfCountText}>{books.length}</Text>
          </View>
        </View>

        <View style={styles.shelfWoodContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfScrollContent}>
            {books.map((ub, idx) => (
              <View key={ub.id || idx} style={styles.bookSpineItem}>
                <Image 
                  source={{ uri: ub.book?.coverUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=120&q=80' }} 
                  style={styles.bookSpineCover} 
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
    <ScreenWrapper>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.topBarTitle}>Mi Perfil</Text>
          <Text style={styles.topBarSubtitle}>Espacio Personal</Text>
        </View>
        <TouchableOpacity 
          onPress={handleLogout}
          style={styles.logoutHeaderBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Identity Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrapper}>
            <Image 
              source={{ 
                uri: profile.profilePhoto || 
                `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || profile.username || 'User')}&background=1A201A&color=F4EFE6` 
              }} 
              style={styles.avatarImage} 
            />
          </View>

          <Text style={styles.profileName}>{profile.name} {profile.lastName || ''}</Text>
          <Text style={styles.profileHandle}>@{profile.username || profile.email.split('@')[0]}</Text>

          {profile.location ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color={colors.muted} style={{ marginRight: 4 }} />
              <Text style={styles.locationText}>{profile.location}</Text>
            </View>
          ) : null}

          {profile.bio ? (
            <View style={styles.bioBox}>
              <Text style={styles.bioText}>"{profile.bio}"</Text>
            </View>
          ) : null}

          <TouchableOpacity 
            style={styles.editProfileBtn} 
            onPress={() => navigation.navigate('EditProfile', { profile })}
            activeOpacity={0.85}
          >
            <Ionicons name="create-outline" size={15} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.editProfileBtnText}>Editar Perfil</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <View style={[styles.statIconBox, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="book" size={20} color={colors.primary} />
            </View>
            <Text style={styles.statNum}>{booksRead}</Text>
            <Text style={styles.statLabel}>Libros Leídos</Text>
          </View>

          <View style={styles.statBox}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(138, 166, 133, 0.15)' }]}>
              <Ionicons name="document-text" size={20} color={colors.sage} />
            </View>
            <Text style={styles.statNum}>{pagesRead}</Text>
            <Text style={styles.statLabel}>Páginas Leídas</Text>
          </View>
        </View>

        {/* Uploaded Images Grid Section */}
        <View style={styles.galleryContainer}>
          <View style={styles.galleryBar}>
            <View style={styles.galleryTitleRow}>
              <Text style={styles.galleryTitle}>Galería de Fotos</Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} style={{ marginLeft: 4 }} />
              <View style={styles.shelfCountBadge}>
                <Text style={styles.shelfCountText}>{uploadedImages.length}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={handleUploadPhoto}
              activeOpacity={0.85}
              disabled={uploadingPhoto}
            >
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 6 }} />
              ) : (
                <Ionicons name="cloud-upload-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              )}
              <Text style={styles.uploadBtnText}>
                {uploadingPhoto ? 'Subiendo...' : 'Subir archivo'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.imageGrid}>
            <TouchableOpacity
              style={styles.addTile}
              onPress={handleUploadPhoto}
              activeOpacity={0.85}
              disabled={uploadingPhoto}
            >
              <View style={styles.addTileInner}>
                {uploadingPhoto ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="camera" size={26} color={colors.primary} />
                )}
                <Text style={styles.addTileText}>
                  {uploadingPhoto ? 'Subiendo...' : 'Subir foto'}
                </Text>
              </View>
            </TouchableOpacity>

            {uploadedImages.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.gridItem}
                activeOpacity={0.85}
                onPress={() => setSelectedPostImage(item)}
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.gridImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            ))}
          </View>

          {uploadedImages.length === 0 ? (
            <View style={styles.emptyShelfCard}>
              <Text style={styles.emptyShelfText}>Aún no has subido imágenes. Pulsa "Subir foto" para añadir una.</Text>
            </View>
          ) : null}
        </View>

        {/* Reading Challenge Card */}
        <View style={styles.challengeBox}>
          <View style={styles.challengeHeader}>
            <View style={styles.challengeIconRow}>
              <View style={styles.trophyIconBox}>
                <Ionicons name="trophy" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.challengeTitle}>Reto de Lectura</Text>
                <Text style={styles.challengeSubtitleText}>
                  {challengeGoal > 0 ? `Meta: ${challengeGoal} libros` : 'Configura tu objetivo'}
                </Text>
              </View>
            </View>
            <Text style={styles.challengeNumbers}>
              <Text style={{ color: colors.primary, fontWeight: '800' }}>{booksRead}</Text> / {challengeGoal > 0 ? challengeGoal : '—'}
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
          </View>

          <Text style={styles.challengeMessage}>
            {challengeGoal > 0 
              ? (booksRead >= challengeGoal 
                ? "🎉 ¡Felicidades! Has alcanzado tu meta literaria." 
                : `Faltan ${challengeGoal - booksRead} libros para completar tu meta.`)
              : "Establece tu meta anual de libros en Editar Perfil."}
          </Text>
        </View>

        {/* Favorite Genres */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionHeading}>Géneros Favoritos</Text>
          {genres.length > 0 ? (
            <View style={styles.genresWrapper}>
              {genres.map((genre, index) => (
                <View key={index} style={styles.genrePill}>
                  <Text style={styles.genrePillText}>{genre}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyGenresText}>No has añadido géneros favoritos aún.</Text>
          )}
        </View>

        {/* Bookshelf Section */}
        <View style={styles.bookshelfContainer}>
          <View style={styles.bookshelfHeader}>
            <Ionicons name="library" size={20} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.bookshelfHeading}>Estantería Personal</Text>
          </View>

          {userBooks.length === 0 ? (
            <View style={styles.emptyShelfCard}>
              <Text style={styles.emptyShelfText}>Aún no tienes libros en tu estantería.</Text>
            </View>
          ) : null}

          {renderShelf('Leyendo Actualmente', readingBooks, colors.status.reading)}
          {renderShelf('Por Leer', toReadBooks, colors.status.wantToRead)}
          {renderShelf('Lecturas Finalizadas', finishedBooks, colors.primary)}
        </View>

        <TouchableOpacity
          style={styles.logoutSectionBtn}
          onPress={handleLogout}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} style={{ marginRight: 8 }} />
          <Text style={styles.logoutSectionBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={Boolean(selectedPostImage)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPostImage(null)}
      >
        <View style={styles.imageModalBackdrop}>
          <TouchableOpacity
            style={styles.imageModalCloseBtn}
            onPress={() => setSelectedPostImage(null)}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={24} color={colors.cream} />
          </TouchableOpacity>

          {selectedPostImage ? (
            <View style={styles.imageModalContent}>
              <Image
                source={{ uri: selectedPostImage.imageUrl }}
                style={styles.imageModalFull}
                resizeMode="contain"
              />
              {selectedPostImage.content ? (
                <View style={styles.imageModalCaptionBox}>
                  <Text style={styles.imageModalCaption}>{selectedPostImage.content}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Modal>

      <FeedbackModal 
        visible={showLogoutModal}
        type="confirm"
        title="Cerrar sesión"
        message="¿Estás seguro de que deseas salir de tu cuenta?"
        confirmText="Salir"
        cancelText="Cancelar"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  topBarTitle: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.cream,
    letterSpacing: 0.3,
  },
  topBarSubtitle: {
    fontSize: 12,
    color: colors.muted,
  },
  logoutHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: 16,
    ...shadows.sm,
  },
  avatarWrapper: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 3,
    marginBottom: 12,
    ...shadows.glow,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    backgroundColor: colors.surfaceHover,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.cream,
  },
  profileHandle: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  locationText: {
    fontSize: 12,
    color: colors.muted,
  },
  bioBox: {
    backgroundColor: colors.surfaceHover,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  bioText: {
    fontSize: 13,
    color: colors.creamSoft,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 18,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceHover,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
  },
  editProfileBtnText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  statIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNum: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.cream,
  },
  statLabel: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
    marginTop: 2,
  },
  challengeBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: 16,
    ...shadows.sm,
  },
  challengeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  challengeIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trophyIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  challengeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
  },
  challengeSubtitleText: {
    fontSize: 11,
    color: colors.muted,
  },
  challengeNumbers: {
    fontSize: 14,
    color: colors.cream,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surfaceHover,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  challengeMessage: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 16,
  },
  sectionContainer: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: 16,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 12,
  },
  genresWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genrePill: {
    backgroundColor: colors.surfaceHover,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  genrePillText: {
    fontSize: 12,
    color: colors.creamSoft,
    fontWeight: '600',
  },
  emptyGenresText: {
    fontSize: 12,
    color: colors.muted,
    fontStyle: 'italic',
  },
  bookshelfContainer: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  bookshelfHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  bookshelfHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.cream,
  },
  emptyShelfCard: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  emptyShelfText: {
    fontSize: 13,
    color: colors.muted,
    fontStyle: 'italic',
  },
  shelfSection: {
    marginBottom: 20,
  },
  shelfHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  shelfDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  shelfTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.cream,
  },
  shelfCountBadge: {
    backgroundColor: colors.surfaceHover,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    marginLeft: 8,
  },
  shelfCountText: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: '700',
  },
  shelfWoodContainer: {
    position: 'relative',
    paddingBottom: 10,
  },
  shelfScrollContent: {
    paddingHorizontal: 8,
    gap: 12,
    paddingBottom: 4,
  },
  bookSpineItem: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 3,
  },
  bookSpineCover: {
    width: 58,
    height: 86,
    borderRadius: 3,
    backgroundColor: colors.surfaceHover,
  },
  woodPlank: {
    height: 8,
    backgroundColor: '#2A1F17',
    borderRadius: 4,
    borderTopWidth: 2,
    borderTopColor: '#3D2D21',
    marginTop: 2,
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
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    marginBottom: 16,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.danger,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: borderRadius.md,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  logoutSectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(201, 74, 74, 0.35)',
  },
  logoutSectionBtnText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  galleryContainer: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: 16,
  },
  galleryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  galleryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  galleryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.cream,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
  },
  uploadBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.background,
  },
  addTile: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 1.5,
  },
  addTileInner: {
    flex: 1,
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: 'rgba(200, 90, 50, 0.45)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addTileText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  gridItem: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 1.5,
    backgroundColor: colors.background,
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surfaceHover,
  },
  imageModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imageModalCloseBtn: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  imageModalContent: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
  },
  imageModalFull: {
    width: '100%',
    height: 420,
    borderRadius: borderRadius.md,
  },
  imageModalCaptionBox: {
    marginTop: 14,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    width: '100%',
  },
  imageModalCaption: {
    color: colors.creamSoft,
    fontSize: 14,
    lineHeight: 20,
  },
});
