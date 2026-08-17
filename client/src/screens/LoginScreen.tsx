import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Image } from 'react-native';

const BookIcon = () => (
  <View style={styles.iconContainer}>
    <Text style={styles.iconText}>📖</Text>
  </View>
);

export default function LoginScreen() {
  const handleGoogleLogin = () => {
    console.log('Login con Google presionado');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        <View style={styles.header}>
          <BookIcon />
          <Text style={styles.title}>Amigo Lector</Text>
          <Text style={styles.subtitle}>Tu próxima gran historia te espera.</Text>
        </View>

        <View style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Correo electrónico o Usuario</Text>
            <TextInput 
              style={styles.input} 
              placeholder="tucorreo@ejemplo.com"
              placeholderTextColor="#888"
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contraseña</Text>
            <TextInput 
              style={styles.input} 
              placeholder="••••••••"
              placeholderTextColor="#888"
              secureTextEntry
            />
          </View>

          <TouchableOpacity style={styles.loginButton}>
            <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>o continuar con</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.googleButton} onPress={handleGoogleLogin}>
            {/* Usamos una 'G' colorida temporalmente hasta que se añada un SVG real */}
            <Text style={styles.googleIconText}>
              <Text style={{color: '#4285F4'}}>G</Text>
            </Text>
            <Text style={styles.googleButtonLabel}>Continuar con Google</Text>
          </TouchableOpacity>
          {/* El botón de Apple se omitió por solicitud anterior */}
        </View>

        <View style={styles.footerLinks}>
          <TouchableOpacity>
            <Text style={styles.linkText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>
          <View style={styles.registerRow}>
            <Text style={styles.footerText}>¿No tienes una cuenta? </Text>
            <TouchableOpacity>
              <Text style={styles.registerLink}>Crear una cuenta</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F8F3', // Fondo crema claro
  },
  content: {
    flex: 1,
    padding: 32,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    backgroundColor: '#EBE9E1',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E0DDCE',
  },
  iconText: {
    fontSize: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4A5043', // Verde oliva oscuro
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 8,
  },
  subtitle: {
    color: '#5C6053',
    fontSize: 15,
  },
  formContainer: {
    width: '100%',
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
  loginButton: {
    backgroundColor: '#5C6053',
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
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 32,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E6E3D6',
  },
  dividerText: {
    color: '#5C6053',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  socialContainer: {
    width: '100%',
    gap: 12,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E3D6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  googleIconText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 12,
  },
  googleButtonLabel: {
    color: '#333333',
    fontSize: 15,
    fontWeight: '600',
  },
  footerLinks: {
    alignItems: 'center',
    marginTop: 40,
    gap: 16,
  },
  linkText: {
    color: '#5C6053',
    fontSize: 15,
  },
  registerRow: {
    flexDirection: 'row',
  },
  footerText: {
    color: '#5C6053',
    fontSize: 15,
  },
  registerLink: {
    color: '#4A5043',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
