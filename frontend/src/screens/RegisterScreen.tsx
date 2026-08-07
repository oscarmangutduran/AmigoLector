import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  ImageBackground, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert, Image
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/AppNavigator';
import { authService } from '../services/authService';
import { useAuthStore } from '../hooks/useAuthStore';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';

WebBrowser.maybeCompleteAuthSession();

type RegisterScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

interface Props {
  navigation: RegisterScreenNavigationProp;
}

export default function RegisterScreen({ navigation }: Props) {
  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuthStore();

  const [request, response, promptAsync] = Google.useAuthRequest({
    responseType: 'id_token',
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || 'dummy-client-id.apps.googleusercontent.com',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      console.log('Google Auth Response:', response);
      const idToken = response.authentication?.idToken || response.params?.id_token;
      if (!idToken) {
        setErrorMessage('No se recibió el ID Token de Google.');
        return;
      }
      handleGoogleLoginCallback(idToken);
    } else if (response?.type === 'error') {
      setErrorMessage(response.error?.message || 'Error en Google Auth');
    }
  }, [response]);

  const handleGoogleLoginCallback = async (idToken: string) => {
    try {
      setIsLoading(true);
      const data = await authService.googleLogin(idToken);
      await login(data.user, data.token);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error en inicio de sesión con Google';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setProfilePicture(result.assets[0].uri);
    }
  };

  const handleRegister = async () => {
    setErrorMessage(null);
    if (!name || !lastName || !nickname || !email || !password) {
      setErrorMessage('Por favor completa todos los campos obligatorios');
      return;
    }

    try {
      setIsLoading(true);
      const response = await authService.register(name, lastName, nickname, email, password, profilePicture || undefined);
      await login(response.user, response.token);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear la cuenta';
      const details = error.response?.data?.error ? `\nDetalle: ${error.response.data.error}` : '';
      setErrorMessage(`${message}${details}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Social logins removed due to missing OAuth credentials and Goodreads API deprecation

  return (
    <ImageBackground 
      source={require('../../assets/login_bg.png')} 
      style={styles.background}
      resizeMode="cover"
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <BlurView intensity={70} tint="light" style={styles.card}>
            <Text style={styles.title}>Crear Cuenta</Text>
            <Text style={styles.subtitle}>Únete a la comunidad</Text>

            {/* Profile Picture */}
            <View style={styles.avatarContainer}>
              <TouchableOpacity style={styles.avatarButton} onPress={pickImage}>
                {profilePicture ? (
                  <Image source={{ uri: profilePicture }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="camera" size={32} color="#1c2e4a" />
                )}
              </TouchableOpacity>
              <Text style={styles.avatarText}>Foto de perfil</Text>
            </View>

            {/* Name Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Nombre"
                  placeholderTextColor="#333"
                  value={name}
                  onChangeText={setName}
                />
                <Ionicons name="person" size={18} color="#333" style={styles.icon} />
              </View>
              <View style={styles.inputLine} />
            </View>

            {/* Last Name Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Apellidos"
                  placeholderTextColor="#333"
                  value={lastName}
                  onChangeText={setLastName}
                />
                <Ionicons name="people" size={18} color="#333" style={styles.icon} />
              </View>
              <View style={styles.inputLine} />
            </View>

            {/* Nickname Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Nick de lector"
                  placeholderTextColor="#333"
                  value={nickname}
                  onChangeText={setNickname}
                  autoCapitalize="none"
                />
                <Ionicons name="at" size={18} color="#333" style={styles.icon} />
              </View>
              <View style={styles.inputLine} />
            </View>

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Correo electrónico"
                  placeholderTextColor="#333"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Ionicons name="mail" size={18} color="#333" style={styles.icon} />
              </View>
              <View style={styles.inputLine} />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Contraseña"
                  placeholderTextColor="#333"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#333" 
                    style={styles.icon} 
                  />
                </TouchableOpacity>
              </View>
              <View style={styles.inputLine} />
            </View>

            {/* Error Message */}
            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            {/* Botón Register */}
            <TouchableOpacity 
              style={styles.loginBtn} 
              onPress={handleRegister}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginBtnText}>Registrarse</Text>
              )}
            </TouchableOpacity>



            {/* Separador */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>O</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Logins */}
            <View style={styles.socialRow}>
              <TouchableOpacity 
                style={[styles.socialBtn, { backgroundColor: '#db4437' }]} 
                onPress={() => promptAsync()} 
                disabled={isLoading || !request}
              >
                <Ionicons name="logo-google" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Inicio de sesión */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.registerText}>Inicia Sesión</Text>
              </TouchableOpacity>
            </View>

          </BlurView>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    paddingVertical: 40,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 30,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1c2e4a',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  avatarButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderWidth: 1,
    borderColor: '#1c2e4a',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: '#1c2e4a',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    paddingVertical: 5,
  },
  icon: {
    marginLeft: 10,
  },
  inputLine: {
    height: 1,
    backgroundColor: '#333',
    marginTop: 5,
  },
  loginBtn: {
    backgroundColor: '#1c2e4a',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  errorText: {
    color: '#ff4d4f',
    textAlign: 'center',
    marginBottom: 10,
    fontSize: 14,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#333',
    fontSize: 14,
  },
  registerText: {
    color: '#1c2e4a',
    fontSize: 14,
    fontWeight: 'bold',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(51, 51, 51, 0.3)',
  },
  dividerText: {
    marginHorizontal: 10,
    color: '#333',
    fontWeight: 'bold',
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    marginBottom: 20,
  },
  socialBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  }
});
