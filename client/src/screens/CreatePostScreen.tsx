import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, Platform, ScrollView, Alert, SafeAreaView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';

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
      base64: true, // We need base64 to send it easily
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
      if (Platform.OS === 'web') {
        window.alert('Debes incluir texto o una imagen.');
      } else {
        Alert.alert('Error', 'Debes incluir texto o una imagen.');
      }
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
        // Reset form
        setContent('');
        setImageUri(null);
        // Navigate to Muro
        navigation.navigate('Muro');
      } else {
        if (Platform.OS === 'web') {
          window.alert(json.error || 'Error al publicar');
        } else {
          Alert.alert('Error', json.error || 'Error al publicar');
        }
      }
    } catch (error) {
      console.error(error);
      if (Platform.OS === 'web') {
        window.alert('Error de red al intentar publicar.');
      } else {
        Alert.alert('Error', 'Error de red al intentar publicar.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Nueva Publicación</Text>
        <TouchableOpacity 
          style={[styles.publishButton, (!content.trim() && !imageUri) && styles.publishButtonDisabled]} 
          onPress={handlePost}
          disabled={(!content.trim() && !imageUri) || loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#1A1A1A" />
          ) : (
            <Text style={styles.publishButtonText}>Publicar</Text>
          )}
        </TouchableOpacity>
      </View>
      
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="¿Qué estás leyendo o pensando?..."
            placeholderTextColor="#A0A59A"
            multiline
            value={content}
            onChangeText={setContent}
            autoFocus
          />
        </View>

        {imageUri ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImageBtn} onPress={removeImage}>
              <Ionicons name="close-circle" size={28} color="#FFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
            <Ionicons name="image-outline" size={32} color="#A0A59A" />
            <Text style={styles.addImageText}>Añadir foto</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#161913',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 16,
    backgroundColor: '#161913',
    borderBottomWidth: 1,
    borderBottomColor: '#353A2F',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  publishButton: {
    backgroundColor: '#EAE3D2',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  publishButtonDisabled: {
    opacity: 0.5,
  },
  publishButtonText: {
    color: '#1A1A1A',
    fontWeight: 'bold',
    fontSize: 15,
  },
  container: {
    padding: 16,
  },
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    color: '#FFFFFF',
    fontSize: 18,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  addImageBtn: {
    backgroundColor: '#262C21',
    borderWidth: 1,
    borderColor: '#353A2F',
    borderStyle: 'dashed',
    borderRadius: 12,
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    color: '#A0A59A',
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  imagePreviewContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 14,
  }
});
