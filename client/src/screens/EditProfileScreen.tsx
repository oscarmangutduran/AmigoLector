import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, Alert, ScrollView, Image, Modal } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import WebImageCropper from '../components/WebImageCropper';

export default function EditProfileScreen({ navigation, route }: any) {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [readingChallengeGoal, setReadingChallengeGoal] = useState('');
  const [favoriteGenres, setFavoriteGenres] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingWebImage, setPendingWebImage] = useState<string | null>(null);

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
      allowsEditing: Platform.OS !== 'web',
      aspect: [1, 1],
      quality: 0.5,
      base64: Platform.OS !== 'web',
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      if (Platform.OS === 'web') {
        setPendingWebImage(asset.uri);
      } else {
        setProfilePhoto(`data:image/jpeg;base64,${asset.base64}`);
      }
    }
  };

    const handleSave = async () => {
      setIsLoading(true);
      try {
        const token = Platform.OS === 'web' 
          ? localStorage.getItem('userToken') 
          : await SecureStore.getItemAsync('userToken');
          
        if (!token) {
          setErrorMessage('No estás autenticado');
          setShowErrorModal(true);
          return;
        }

        console.log('Enviando solicitud PUT a /api/users/profile...');
        const payload = { 
          name, 
          bio, 
          readingChallengeGoal: readingChallengeGoal ? parseInt(readingChallengeGoal) : 0, 
          favoriteGenres,
          profilePhoto
        };

        const res = await fetch('http://localhost:4000/api/users/profile', {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload),
        });

        console.log('Respuesta recibida:', res.status);
        const responseText = await res.text();
        console.log('Cuerpo:', responseText);

        let responseData;
        try {
          responseData = JSON.parse(responseText);
        } catch (e) {
          responseData = { error: 'Error parseando JSON del servidor' };
        }

        if (res.ok) {
          console.log('Éxito guardando perfil');
          setShowSuccessModal(true);
        } else {
          console.log('Error del servidor:', responseData);
          const errorMsg = responseData.error || responseData.message || 'No se pudo actualizar el perfil';
          setErrorMessage(errorMsg);
          setShowErrorModal(true);
        }
      } catch (error) {
        console.error('Catch error:', error);
        setErrorMessage('Error de Red: No se pudo conectar al servidor.');
        setShowErrorModal(true);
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
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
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
                    <Ionicons name="camera-outline" size={40} color="#8A8A8E" />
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
                placeholderTextColor="#8A8A8E"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Biografía corta</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                placeholder="Escribe algo sobre ti..."
                placeholderTextColor="#8A8A8E"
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
                placeholderTextColor="#8A8A8E"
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
                placeholderTextColor="#8A8A8E"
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

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
            </View>
            <Text style={styles.modalTitle}>¡Éxito!</Text>
            <Text style={styles.modalText}>Cambios guardados correctamente.</Text>
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.modalButtonText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={showErrorModal}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="alert-circle" size={60} color="#F44336" />
            </View>
            <Text style={[styles.modalTitle, { color: '#F44336' }]}>Error</Text>
            <Text style={styles.modalText}>{errorMessage}</Text>
            <TouchableOpacity 
              style={[styles.modalButton, { backgroundColor: '#E53935' }]}
              onPress={() => setShowErrorModal(false)}
            >
              <Text style={[styles.modalButtonText, { color: '#FFF' }]}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Web Cropper */}
      {Platform.OS === 'web' && pendingWebImage && (
        <WebImageCropper
          imageUri={pendingWebImage}
          onCropComplete={(base64) => {
            setProfilePhoto(base64);
            setPendingWebImage(null);
          }}
          onCancel={() => setPendingWebImage(null)}
        />
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#161913', // Crema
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
    color: '#FFFFFF',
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
    backgroundColor: '#1F241C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#1F241C',
    borderWidth: 1,
    borderColor: '#353A2F',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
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
  saveButtonText: { color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    backgroundColor: '#262C21',
    borderRadius: 24,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalIconContainer: {
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  modalText: {
    fontSize: 16,
    color: '#A0A59A',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButton: {
    backgroundColor: '#EAE3D2',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
