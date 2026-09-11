import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Alert, Image, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const Logo = () => (
  <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
);

export default function RegisterScreen({ navigation }: any) {
  const [formData, setFormData] = useState({
    name: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    location: ''
  });
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita permiso para acceder a la galería.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3, // Compresión alta para guardar en Base64 sin petar la DB
      base64: true, // Pedimos la imagen en base64
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setProfilePhoto(`data:image/jpeg;base64,${asset.base64}`);
    }
  };

  const handleRegister = async () => {
    if (!formData.name || !formData.lastName || !formData.email || !formData.password) {
      Alert.alert('Error', 'Por favor, rellena todos los campos obligatorios.');
      return;
    }

    setIsLoading(true);
    try {
      const payload: any = { ...formData };
      if (!payload.location) delete payload.location;
      if (profilePhoto) payload.profilePhoto = profilePhoto;

      const res = await fetch('http://localhost:4000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      
      if (res.ok) {
        Alert.alert('¡Éxito!', 'Cuenta creada correctamente.');
        navigation.navigate('Login');
      } else {
        Alert.alert('Error', data.error || 'No se pudo crear la cuenta.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Logo />
            <Text style={styles.subtitle}>Únete a la comunidad de lectores.</Text>
          </View>

          <View style={styles.photoContainer}>
            <TouchableOpacity onPress={handlePickImage} style={styles.photoButton}>
              {profilePhoto ? (
                <Image source={{ uri: profilePhoto }} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoIcon}>📷</Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.photoLabel}>Foto de perfil (opcional)</Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Nombre</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Juan"
                  placeholderTextColor="#8A8A8E"
                  value={formData.name}
                  onChangeText={(t) => setFormData({...formData, name: t})}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.label}>Apellido</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Pérez"
                  placeholderTextColor="#8A8A8E"
                  value={formData.lastName}
                  onChangeText={(t) => setFormData({...formData, lastName: t})}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre de usuario</Text>
              <TextInput 
                style={styles.input} 
                placeholder="@juanperez"
                placeholderTextColor="#8A8A8E"
                autoCapitalize="none"
                value={formData.username}
                onChangeText={(t) => setFormData({...formData, username: t})}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput 
                style={styles.input} 
                placeholder="tucorreo@ejemplo.com"
                placeholderTextColor="#8A8A8E"
                autoCapitalize="none"
                keyboardType="email-address"
                value={formData.email}
                onChangeText={(t) => setFormData({...formData, email: t})}
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Localidad (Opcional)</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Ej. Madrid, España"
                placeholderTextColor="#8A8A8E"
                value={formData.location}
                onChangeText={(t) => setFormData({...formData, location: t})}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.passwordContainer}>
                <TextInput 
                  style={styles.passwordInput} 
                  placeholder="••••••••"
                  placeholderTextColor="#8A8A8E"
                  secureTextEntry={!showPassword}
                  value={formData.password}
                  onChangeText={(t) => setFormData({...formData, password: t})}
                />
                <TouchableOpacity 
                  style={styles.eyeIconContainer} 
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.registerButton, isLoading && styles.registerButtonDisabled]} 
              onPress={handleRegister}
              disabled={isLoading}
            >
              <Text style={styles.registerButtonText}>
                {isLoading ? 'Creando...' : 'Crear Cuenta'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerLinks}>
            <View style={styles.loginRow}>
              <Text style={styles.footerText}>¿Ya tienes una cuenta? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Iniciar Sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F13', 
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: 32,
    paddingTop: 60,
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 200,
    height: 120,
    marginBottom: 16,
  },
  subtitle: {
    color: '#8A8A8E',
    fontSize: 15,
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  photoButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#141418',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2C2C35',
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#2C2C35',
  },
  photoIcon: {
    fontSize: 32,
  },
  photoLabel: {
    marginTop: 8,
    color: '#8A8A8E',
    fontSize: 13,
  },
  formContainer: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    backgroundColor: '#141418',
    borderWidth: 1,
    borderColor: '#2C2C35',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141418',
    borderWidth: 1,
    borderColor: '#2C2C35',
    borderRadius: 12,
  },
  passwordInput: {
    flex: 1,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  eyeIconContainer: {
    padding: 16,
  },
  eyeIcon: {
    fontSize: 18,
  },
  registerButton: {
    backgroundColor: '#F0B576',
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
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: { color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '600',
  },
  footerLinks: {
    alignItems: 'center',
    marginTop: 32,
  },
  loginRow: {
    flexDirection: 'row',
  },
  footerText: {
    color: '#8A8A8E',
    fontSize: 15,
  },
  loginLink: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
