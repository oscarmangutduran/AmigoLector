import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Alert, Image, ScrollView, ImageBackground, StatusBar } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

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
      quality: 0.3,
      base64: true,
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
    <ImageBackground source={require('../../assets/login_bg.jpg')} style={styles.backgroundImage}>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="light-content" />
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
          >
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              
              <View style={styles.card}>
                <View style={styles.logoContainer}>
                  <Image source={require('../../assets/logo.png')} style={styles.logoImage} />
                </View>

                {/* Tabs */}
                <View style={styles.tabsContainer}>
                  <TouchableOpacity style={styles.inactiveTab} onPress={() => navigation.navigate('Login')}>
                    <Text style={styles.inactiveTabText}>Iniciar Sesión</Text>
                  </TouchableOpacity>
                  <View style={styles.activeTab}>
                    <Text style={styles.activeTabText}>Regístrate</Text>
                  </View>
                </View>

                <View style={styles.photoContainer}>
                  <TouchableOpacity onPress={handlePickImage} style={styles.photoButton}>
                    {profilePhoto ? (
                      <Image source={{ uri: profilePhoto }} style={styles.photo} />
                    ) : (
                      <View style={styles.photoPlaceholder}>
                        <MaterialCommunityIcons name="camera-plus-outline" size={32} color="#8A8A8E" />
                      </View>
                    )}
                  </TouchableOpacity>
                  <Text style={styles.photoLabel}>Foto de perfil (opcional)</Text>
                </View>

                <View style={styles.formContainer}>
                  <View style={styles.row}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.label}>Nombre</Text>
                      <View style={styles.inputContainer}>
                        <TextInput 
                          style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                          placeholder="Juan"
                          placeholderTextColor="#A0A0A0"
                          value={formData.name}
                          onChangeText={(t) => setFormData({...formData, name: t})}
                        />
                      </View>
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Apellido</Text>
                      <View style={styles.inputContainer}>
                        <TextInput 
                          style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                          placeholder="Pérez"
                          placeholderTextColor="#A0A0A0"
                          value={formData.lastName}
                          onChangeText={(t) => setFormData({...formData, lastName: t})}
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nombre de usuario</Text>
                    <View style={styles.inputContainer}>
                      <MaterialCommunityIcons name="account-outline" size={20} color="#A0A0A0" style={styles.inputIcon} />
                      <TextInput 
                        style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="@juanperez"
                        placeholderTextColor="#A0A0A0"
                        autoCapitalize="none"
                        value={formData.username}
                        onChangeText={(t) => setFormData({...formData, username: t})}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Correo electrónico</Text>
                    <View style={styles.inputContainer}>
                      <MaterialCommunityIcons name="email-outline" size={20} color="#A0A0A0" style={styles.inputIcon} />
                      <TextInput 
                        style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="tu@ejemplo.com"
                        placeholderTextColor="#A0A0A0"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        value={formData.email}
                        onChangeText={(t) => setFormData({...formData, email: t})}
                      />
                    </View>
                  </View>
                  
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Localidad (Opcional)</Text>
                    <View style={styles.inputContainer}>
                      <MaterialCommunityIcons name="map-marker-outline" size={20} color="#A0A0A0" style={styles.inputIcon} />
                      <TextInput 
                        style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="Ej. Madrid, España"
                        placeholderTextColor="#A0A0A0"
                        value={formData.location}
                        onChangeText={(t) => setFormData({...formData, location: t})}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Contraseña</Text>
                    <View style={styles.inputContainer}>
                      <MaterialCommunityIcons name="lock-outline" size={20} color="#A0A0A0" style={styles.inputIcon} />
                      <TextInput 
                        style={[styles.passwordInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                        placeholder="••••••••"
                        placeholderTextColor="#A0A0A0"
                        secureTextEntry={!showPassword}
                        value={formData.password}
                        onChangeText={(t) => setFormData({...formData, password: t})}
                      />
                      <TouchableOpacity 
                        style={styles.eyeIconContainer} 
                        onPress={() => setShowPassword(!showPassword)}
                      >
                        <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#A0A0A0" />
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
                  <Text style={styles.footerText}>¿Ya tienes una cuenta? </Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text style={styles.loginLink}>Iniciar Sesión</Text>
                  </TouchableOpacity>
                </View>

              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: 24,
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  card: {
    backgroundColor: 'rgba(38, 44, 33, 0.88)', 
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 32,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  activeTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#FFFFFF',
  },
  inactiveTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  inactiveTabText: {
    color: '#8A8A8E',
    fontSize: 16,
    fontWeight: '500',
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  photoButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  photoLabel: {
    marginTop: 8,
    color: '#A0A0A0',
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
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    height: 52,
  },
  inputIcon: {
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    height: '100%',
    paddingHorizontal: 12, // fallback para los inputs sin icono
  },
  passwordInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    height: '100%',
  },
  eyeIconContainer: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
  },
  registerButton: {
    backgroundColor: '#EAE3D2',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: { 
    color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '700',
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: {
    color: '#8A8A8E',
    fontSize: 14,
  },
  loginLink: {
    color: '#EAE3D2',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
