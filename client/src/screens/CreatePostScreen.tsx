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
  ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import ScreenWrapper from '../components/ScreenWrapper';
import { colors, borderRadius, shadows } from '../theme/colors';

export default function CreatePostScreen({ navigation }: any) {
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    let permissionResult;
    if (Platform.OS !== 'web') {
      permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.status !== 'granted') {
        Alert.alert('Permiso denegado', 'Se necesita acceso a la galería para subir una foto.');
        return;
      }
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      const base64Image = `data:image/jpeg;base64,${asset.base64}`;
      setImageUri(base64Image);
    }
  };

  const removeImage = () => {
    setImageUri(null);
  };

  const handlePost = async () => {
    if (!content.trim() && !imageUri) {
      Alert.alert('Aviso', 'Debes incluir texto o una imagen para publicar.');
      return;
    }

    setLoading(true);
    try {
      const token = Platform.OS === 'web'
        ? localStorage.getItem('userToken')
        : await SecureStore.getItemAsync('userToken');

      if (!token) return;

      const response = await fetch('http://localhost:4000/api/feed/post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUri
        })
      });

      const json = await response.json();
      if (json.success) {
        setContent('');
        setImageUri(null);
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

  const isPublishDisabled = (!content.trim() && !imageUri) || loading;

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('Muro')} 
          style={styles.cancelBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={22} color={colors.muted} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Crear Publicación</Text>

        <TouchableOpacity 
          style={[styles.publishButton, isPublishDisabled && styles.publishButtonDisabled]} 
          onPress={handlePost}
          disabled={isPublishDisabled}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#0B0E0B" />
          ) : (
            <Text style={styles.publishButtonText}>Publicar</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Input Card */}
        <View style={styles.editorCard}>
          <TextInput
            style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
            placeholder="¿Qué estás leyendo, sintiendo o reflexionando hoy?..."
            placeholderTextColor={colors.darkMuted}
            multiline
            value={content}
            onChangeText={setContent}
            autoFocus
          />

          {imageUri ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} />
              <TouchableOpacity 
                style={styles.removeImageBtn} 
                onPress={removeImage}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.addImageBtn} 
              onPress={pickImage}
              activeOpacity={0.85}
            >
              <View style={styles.addIconCircle}>
                <Ionicons name="image-outline" size={22} color={colors.primary} />
              </View>
              <Text style={styles.addImageText}>Añadir imagen a tu publicación</Text>
              <Text style={styles.addImageHint}>Fotografía de libro, fragmento o cita</Text>
            </TouchableOpacity>
          )}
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
    paddingVertical: 14,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.cream,
  },
  publishButton: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    ...shadows.glow,
  },
  publishButtonDisabled: {
    opacity: 0.45,
  },
  publishButtonText: {
    color: '#0B0E0B',
    fontWeight: '700',
    fontSize: 13,
  },
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  editorCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.sm,
  },
  input: {
    color: colors.cream,
    fontSize: 15,
    minHeight: 140,
    textAlignVertical: 'top',
    lineHeight: 22,
    marginBottom: 16,
  },
  addImageBtn: {
    backgroundColor: '#0E130E',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.3)',
    borderStyle: 'dashed',
    borderRadius: borderRadius.lg,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  addImageText: {
    color: colors.creamSoft,
    fontSize: 14,
    fontWeight: '600',
  },
  addImageHint: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  imagePreviewContainer: {
    position: 'relative',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: 8,
  },
  imagePreview: {
    width: '100%',
    height: 280,
    resizeMode: 'cover',
    borderRadius: borderRadius.lg,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
});
