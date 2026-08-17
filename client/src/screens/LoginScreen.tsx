import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';

// Nota: Reemplazaremos esto con un icono de @expo/vector-icons en el futuro
const BookIcon = () => (
  <View style={styles.iconPlaceholder}>
    <Text style={styles.iconText}>📖</Text>
  </View>
);

export default function LoginScreen() {
  const handleGoogleLogin = () => {
    // Aquí implementaremos el inicio de sesión con Google nativo (ej. expo-auth-session)
    console.log('Login con Google presionado');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        {/* Header / Logo */}
        <View style={styles.header}>
          <BookIcon />
          <Text style={styles.title}>Amigo Lector</Text>
          <Text style={styles.subtitle}>Tu próxima gran historia te espera.</Text>
        </View>

        {/* Formulario */}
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

        {/* Separador */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>o continuar con</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Botones Sociales */}
        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.googleButton} onPress={handleGoogleLogin}>
            <Text style={styles.googleButtonText}>G</Text>
            <Text style={styles.googleButtonLabel}>Continuar con Google</Text>
          </TouchableOpacity>
        </View>

        {/* Enlaces Footer */}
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
    backgroundColor: '#050505',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconPlaceholder: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  iconText: {
    fontSize: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  subtitle: {
    color: '#888888',
    marginTop: 8,
    fontSize: 14,
  },
  formContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#e0e0e0',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0c0c0c',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    color: '#e0e0e0',
    fontSize: 16,
  },
  loginButton: {
    backgroundColor: '#d4af37',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  loginButtonText: {
    color: '#050505',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1a1a1a',
  },
  dividerText: {
    color: '#888888',
    paddingHorizontal: 16,
    fontSize: 14,
  },
  socialContainer: {
    width: '100%',
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: '#0c0c0c',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: '#4285F4',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  googleButtonLabel: {
    color: '#e0e0e0',
    fontSize: 16,
    fontWeight: '500',
  },
  footerLinks: {
    alignItems: 'center',
    marginTop: 32,
  },
  linkText: {
    color: '#888888',
    fontSize: 14,
    marginBottom: 16,
  },
  registerRow: {
    flexDirection: 'row',
  },
  footerText: {
    color: '#888888',
    fontSize: 14,
  },
  registerLink: {
    color: '#e0e0e0',
    fontSize: 14,
    fontWeight: '500',
  },
});
