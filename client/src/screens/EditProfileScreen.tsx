import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, Alert, ScrollView, Image } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

export default function EditProfileScreen({ navigation, route }: any) {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [readingChallengeGoal, setReadingChallengeGoal] = useState('');
  const [favoriteGenres, setFavoriteGenres] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Optionally pre-fill from route params if passed
    if (route.params?.profile) {
      const p = route.params.profile;
      setName(p.name || '');
      setBio(p.bio || '');
      setReadingChallengeGoal(p.readingChallengeGoal ? p.readingChallengeGoal.toString() : '');
      setFavoriteGenres(p.favoriteGenres || '');
      if (p.profilePhoto) {
        setProfilePhoto(p.profilePhoto);
      }
    }
  }, [route.params]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setProfilePhoto(`data:image/jpeg;base64,${asset.base64}`);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('userToken') 
        : await SecureStore.getItemAsync('userToken');
        
      if (!token) {
        Alert.alert('Error', 'No estás autenticado');
        return;
      }

      const res = await fetch('http://localhost:4000/api/users/profile', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          name, 
          bio, 
          readingChallengeGoal: readingChallengeGoal ? parseInt(readingChallengeGoal) : 0, 
          favoriteGenres,
          profilePhoto
        }),
      });

      const responseData = await res.json();
      if (res.ok) {
        Alert.alert('Éxito', 'Perfil actualizado correctamente');
        navigation.goBack();
      } else {
        Alert.alert('Error', responseData.error || responseData.message || 'No se pudo actualizar el perfil');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#4A5043" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Editar Perfil</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.formContainer}>
            <View style={styles.photoContainer}>
              <TouchableOpacity onPress={pickImage} style={{ alignItems: 'center' }}>
                {profilePhoto ? (
                  <Image source={{ uri: profilePhoto }} style={styles.photo} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera-outline" size={40} color="#888" />
                  </View>
                )}
                <Text style={styles.changePhotoText}>Cambiar foto</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre completo</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Tu nombre"
                placeholderTextColor="#888"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Biografía corta</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                placeholder="Escribe algo sobre ti..."
                placeholderTextColor="#888"
                multiline
                numberOfLines={3}
                value={bio}
                onChangeText={setBio}
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Reto de Lectura (Libros al año)</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Ej. 50"
                placeholderTextColor="#888"
                keyboardType="numeric"
                value={readingChallengeGoal}
                onChangeText={setReadingChallengeGoal}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Géneros Favoritos (separados por coma)</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Fantasía, Misterio, Ciencia Ficción"
                placeholderTextColor="#888"
                value={favoriteGenres}
                onChangeText={setFavoriteGenres}
              />
            </View>

            <TouchableOpacity 
              style={[styles.saveButton, isLoading && { opacity: 0.7 }]} 
              onPress={handleSave}
              disabled={isLoading}
            >
              <Text style={styles.saveButtonText}>{isLoading ? 'Guardando...' : 'Guardar Cambios'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9F8F3', // Crema
  },
  keyboardView: {
    flex: 1,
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
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: 'bold',
    color: '#4A5043',
  },
  formContainer: {
    width: '100%',
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EBE9E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoText: {
    color: '#4A5043',
    fontWeight: '600',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#4A5043',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#F2F0E6',
    borderWidth: 1,
    borderColor: '#E6E3D6',
    borderRadius: 12,
    padding: 16,
    color: '#4A5043',
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#4A5043',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
