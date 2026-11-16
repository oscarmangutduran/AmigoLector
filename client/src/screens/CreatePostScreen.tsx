import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Platform, 
  ScrollView, 
  Alert, 
  ActivityIndicator,
  FlatList,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import { colors, borderRadius, shadows, fonts } from '../theme/colors';
import { useSmartBack } from '../hooks/useSmartBack';

// Galería predeterminada de imágenes literarias y estéticas de alta resolución
const INITIAL_GALLERY_IMAGES = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1532012164546-f432f2e3777a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1535905557558-afc4877a26fc?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1491841573634-28140fc7ced7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1526721940322-10fb6e3ae94a?auto=format&fit=crop&w=800&q=80',
];

const SUGGESTED_TAGS = ['#LecturaActual', '#Recomendado', '#Reseña', '#CitaFavorita', '#ClubDeLectura'];

export default function CreatePostScreen({ navigation }: any) {
  const handleGoBack = useSmartBack(navigation, 'MainTabs', { screen: 'Muro' });
  const [content, setContent] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>(INITIAL_GALLERY_IMAGES);
  const [selectedImages, setSelectedImages] = useState<string[]>([INITIAL_GALLERY_IMAGES[0]]);
  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState<boolean>(false);
  const [resizeModeCover, setResizeModeCover] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);

  // Seleccionar o alternar imagen en la cuadrícula estilo Instagram
  const handleSelectImage = (uri: string) => {
    if (isMultiSelectMode) {
      if (selectedImages.includes(uri)) {
        if (selectedImages.length === 1) {
          // Mantener al menos una o deseleccionar
          setSelectedImages([]);
          setActivePreviewIndex(0);
        } else {
          const updated = selectedImages.filter(img => img !== uri);
          setSelectedImages(updated);
          setActivePreviewIndex(0);
        }
      } else {
        if (selectedImages.length >= 4) {
          Alert.alert('Límite alcanzado', 'Puedes seleccionar un máximo de 4 imágenes por publicación.');
          return;
        }
        const updated = [...selectedImages, uri];
        setSelectedImages(updated);
        setActivePreviewIndex(updated.length - 1);
      }
    } else {
      // Modo individual: cambia la imagen seleccionada y actualiza el visor principal
      setSelectedImages([uri]);
      setActivePreviewIndex(0);
    }
  };

  // Abrir selector del dispositivo para agregar imágenes a la cuadrícula
  const handleUploadFromDevice = async () => {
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
        allowsEditing: !isMultiSelectMode,
        allowsMultipleSelection: isMultiSelectMode,
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUris: string[] = [];
        result.assets.forEach(asset => {
          const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
          newUris.push(uri);
        });

        // Insertar al inicio de la cuadrícula
        setGalleryImages(prev => [...newUris, ...prev.filter(img => !newUris.includes(img))]);
        
        if (isMultiSelectMode) {
          setSelectedImages(prev => [...newUris, ...prev].slice(0, 4));
        } else {
          setSelectedImages([newUris[0]]);
        }
        setActivePreviewIndex(0);
      }
    } catch (error) {
      console.error('Error al seleccionar imagen:', error);
      Alert.alert('Error', 'No se pudo cargar la imagen desde el dispositivo.');
    }
  };

  const handleAddTag = (tag: string) => {
    if (!content.includes(tag)) {
      setContent(prev => (prev.trim() ? `${prev.trim()} ${tag}` : tag));
    }
  };

  const handlePost = async () => {
    if (!content.trim() && selectedImages.length === 0) {
      Alert.alert('Aviso', 'Debes incluir texto o al menos una imagen para publicar.');
      return;
    }

    setLoading(true);
    try {
      const token = Platform.OS === 'web'
        ? localStorage.getItem('userToken')
        : await SecureStore.getItemAsync('userToken');

      if (!token) {
        Alert.alert('Error', 'No se encontró la sesión activa.');
        return;
      }

      // Si hay varias imágenes, las guardamos como JSON array
      const imageUrlPayload = selectedImages.length > 1
        ? JSON.stringify(selectedImages)
        : (selectedImages[0] || null);

      const response = await fetch('http://localhost:4000/api/feed/post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUrlPayload
        })
      });

      const json = await response.json();
      if (json.success) {
        setContent('');
        setSelectedImages([INITIAL_GALLERY_IMAGES[0]]);
        navigation.navigate('Muro');
      } else {
        Alert.alert('Error', json.error || 'Error al publicar');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de red', 'No se pudo publicar. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const currentPreviewImage = selectedImages[activePreviewIndex] || selectedImages[0];
  const isPublishDisabled = (!content.trim() && selectedImages.length === 0) || loading;

  return (
    <ScreenWrapper>
      {/* Barra Superior Estilo Instagram */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={handleGoBack} 
          style={styles.cancelBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={24} color={colors.cream} />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Nueva Publicación</Text>
          <Text style={styles.headerSubtitle}>Estilo Galería Instagram</Text>
        </View>

        <TouchableOpacity 
          style={[styles.publishButton, isPublishDisabled && styles.publishButtonDisabled]} 
          onPress={handlePost}
          disabled={isPublishDisabled}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.publishButtonText}>Publicar</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* 1. VISOR PRINCIPAL (Preview grande de la foto seleccionada) */}
        <View style={styles.mainPreviewContainer}>
          {currentPreviewImage ? (
            <Image 
              source={{ uri: currentPreviewImage }} 
              style={[
                styles.mainPreviewImage, 
                { resizeMode: resizeModeCover ? 'cover' : 'contain' }
              ]} 
            />
          ) : (
            <View style={styles.noPreviewBox}>
              <Ionicons name="images-outline" size={48} color={colors.darkMuted} />
              <Text style={styles.noPreviewText}>Selecciona una imagen de la cuadrícula inferior</Text>
            </View>
          )}

          {/* Botones Flotantes en el Visor Principal */}
          {currentPreviewImage && (
            <View style={styles.previewControlsOverlay}>
              {/* Botón de ajuste de proporción (Cover / Contain) */}
              <TouchableOpacity 
                style={styles.previewFloatingBtn}
                onPress={() => setResizeModeCover(!resizeModeCover)}
                activeOpacity={0.8}
              >
                <Ionicons 
                  name={resizeModeCover ? "contract-outline" : "expand-outline"} 
                  size={18} 
                  color={colors.cream} 
                />
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* Botón de Selección Múltiple */}
                <TouchableOpacity 
                  style={[
                    styles.previewFloatingBtn, 
                    isMultiSelectMode && styles.previewFloatingBtnActive
                  ]}
                  onPress={() => setIsMultiSelectMode(!isMultiSelectMode)}
                  activeOpacity={0.8}
                >
                  <Ionicons 
                    name="layers-outline" 
                    size={18} 
                    color={isMultiSelectMode ? colors.white : colors.cream} 
                  />
                  <Text style={[
                    styles.multiSelectLabel,
                    isMultiSelectMode && { color: colors.white }
                  ]}>
                    {isMultiSelectMode ? 'Múltiple' : 'Seleccionar varias'}
                  </Text>
                </TouchableOpacity>

                {/* Deseleccionar foto */}
                <TouchableOpacity 
                  style={styles.previewFloatingBtn}
                  onPress={() => setSelectedImages([])}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={17} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Carrusel de Miniaturas si hay múltiples seleccionadas */}
          {selectedImages.length > 1 && (
            <View style={styles.multiThumbStrip}>
              {selectedImages.map((uri, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  onPress={() => setActivePreviewIndex(idx)}
                  style={[
                    styles.miniThumbItem,
                    activePreviewIndex === idx && styles.miniThumbItemActive
                  ]}
                >
                  <Image source={{ uri }} style={styles.miniThumbImage} />
                  <View style={styles.miniThumbBadge}>
                    <Text style={styles.miniThumbBadgeText}>{idx + 1}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* 2. BARRA DE GALERÍA DE IMÁGENES */}
        <View style={styles.galleryBar}>
          <View style={styles.galleryBarLeft}>
            <Text style={styles.galleryTitle}>Galería de Fotos</Text>
            <Ionicons name="chevron-down" size={16} color={colors.primary} style={{ marginLeft: 4 }} />
          </View>

          <TouchableOpacity 
            style={styles.uploadBtn}
            onPress={handleUploadFromDevice}
            activeOpacity={0.85}
          >
            <Ionicons name="cloud-upload-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.uploadBtnText}>Subir archivo</Text>
          </TouchableOpacity>
        </View>

        {/* 3. LA CUADRÍCULA ESTILO INSTAGRAM (3 Columnas de miniaturas cuadradas) */}
        <View style={styles.gridContainer}>
          {/* Tile 0: Acceso Rápido a Subir desde la Cámara / Dispositivo */}
          <TouchableOpacity 
            style={styles.addTile}
            onPress={handleUploadFromDevice}
            activeOpacity={0.85}
          >
            <View style={styles.addTileInner}>
              <Ionicons name="camera" size={26} color={colors.primary} />
              <Text style={styles.addTileText}>Subir foto</Text>
            </View>
          </TouchableOpacity>

          {/* Tiles de la Galería */}
          {galleryImages.map((uri, index) => {
            const isSelected = selectedImages.includes(uri);
            const selectedOrder = selectedImages.indexOf(uri) + 1;

            return (
              <TouchableOpacity
                key={`${uri}-${index}`}
                style={[
                  styles.gridTile,
                  isSelected && styles.gridTileSelected
                ]}
                onPress={() => handleSelectImage(uri)}
                activeOpacity={0.85}
              >
                <Image source={{ uri }} style={styles.tileImage} />

                {/* Overlay de Selección Estilo Instagram */}
                {isSelected && (
                  <View style={styles.tileSelectedOverlay}>
                    <View style={styles.selectionBadge}>
                      {isMultiSelectMode ? (
                        <Text style={styles.selectionOrderText}>{selectedOrder}</Text>
                      ) : (
                        <Ionicons name="checkmark" size={14} color={colors.white} />
                      )}
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 4. SECCIÓN EDITORIAL: PIE DE FOTO / REFLEXIÓN */}
        <View style={styles.captionSection}>
          <Text style={styles.captionHeaderTitle}>Pie de Foto & Pensamiento</Text>
          <View style={styles.captionInputCard}>
            <TextInput
              style={[styles.captionInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
              placeholder="¿Qué estás leyendo hoy? Comparte tus reflexiones, fragmentos o citas literarias..."
              placeholderTextColor={colors.darkMuted}
              multiline
              value={content}
              onChangeText={setContent}
            />

            {/* Sugerencias de Etiquetas Literarias */}
            <View style={styles.tagsContainer}>
              <Text style={styles.tagsLabel}>Etiquetas:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsScroll}>
                {SUGGESTED_TAGS.map((tag) => (
                  <TouchableOpacity 
                    key={tag} 
                    style={styles.tagChip}
                    onPress={() => handleAddTag(tag)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.tagChipText}>{tag}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  cancelBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.cream,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '500',
    marginTop: 1,
  },
  publishButton: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  publishButtonDisabled: {
    opacity: 0.4,
  },
  publishButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContainer: {
    paddingBottom: 50,
  },

  /* Visor Principal Estilo Instagram */
  mainPreviewContainer: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 420,
    backgroundColor: colors.surfaceHover,
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
    overflow: 'hidden',
  },
  mainPreviewImage: {
    width: '100%',
    height: '100%',
  },
  noPreviewBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  noPreviewText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  previewControlsOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewFloatingBtn: {
    backgroundColor: 'rgba(11, 14, 11, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    ...shadows.sm,
  },
  previewFloatingBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  multiSelectLabel: {
    color: colors.cream,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  multiThumbStrip: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    gap: 8,
  },
  miniThumbItem: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.sm,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
    position: 'relative',
  },
  miniThumbItemActive: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  miniThumbImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  miniThumbBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniThumbBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
  },

  /* Barra de Galería */
  galleryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  galleryBarLeft: {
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

  /* Cuadrícula Estilo Instagram (3 Columnas) */
  gridContainer: {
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
    borderColor: 'rgba(229, 169, 59, 0.35)',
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
  gridTile: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 1.5,
    position: 'relative',
  },
  gridTileSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  tileImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  tileSelectedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: 6,
  },
  selectionBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  selectionOrderText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },

  /* Sección de Pie de Foto */
  captionSection: {
    padding: 16,
  },
  captionHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.cream,
    marginBottom: 8,
  },
  captionInputCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  captionInput: {
    color: colors.cream,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    lineHeight: 20,
    marginBottom: 12,
  },
  tagsContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagsLabel: {
    fontSize: 11,
    color: colors.muted,
    marginRight: 8,
    fontWeight: '600',
  },
  tagsScroll: {
    gap: 8,
  },
  tagChip: {
    backgroundColor: colors.surfaceHover,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  tagChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
});
