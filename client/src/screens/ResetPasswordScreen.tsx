import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';

const BookIcon = () => (
  <View style={styles.iconContainer}>
    <Text style={styles.iconText}>📖</Text>
  </View>
);

export default function ResetPasswordScreen({ route, navigation }: any) {
  const { email } = route.params; // Viene de la pantalla anterior
  
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleReset = async () => {
    if (!code || !newPassword) {
      Alert.alert('Error', 'Por favor, ingresa el código y la nueva contraseña.');
      return;
    }

    if (code.length !== 6) {
      Alert.alert('Error', 'El código debe ser de 6 dígitos.');
      return;
    }

    setIsLoading(true);
    setSuccessMessage('');
    try {
      const res = await fetch('http://localhost:4000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      });

      const data = await res.json();
      
      if (res.ok) {
        setSuccessMessage('¡Contraseña cambiada con éxito! Redirigiendo...');
        setTimeout(() => {
          navigation.navigate('Login');
        }, 2000);
      } else {
        Alert.alert('Error', data.error || 'Código inválido o expirado.');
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
            <BookIcon />
            <Text style={styles.title}>Nueva Contraseña</Text>
            <Text style={styles.subtitle}>Ingresa el código que recibiste por correo.</Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Código de 6 dígitos</Text>
              <TextInput 
                style={styles.input} 
                placeholder="123456"
                placeholderTextColor="#8A8A8E"
                keyboardType="numeric"
                maxLength={6}
                value={code}
                onChangeText={setCode}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nueva Contraseña</Text>
              <View style={styles.passwordContainer}>
                <TextInput 
                  style={styles.passwordInput} 
                  placeholder="••••••••"
                  placeholderTextColor="#8A8A8E"
                  secureTextEntry={!showPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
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
              style={[styles.button, isLoading && styles.buttonDisabled]} 
              onPress={handleReset}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Actualizando...' : 'Cambiar Contraseña'}
              </Text>
            </TouchableOpacity>

            {successMessage ? (
              <View style={styles.successMessageContainer}>
                <Text style={styles.successMessageText}>{successMessage}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#161913', 
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: 32,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    backgroundColor: '#1F241C',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#353A2F',
  },
  iconText: {
    fontSize: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 8,
  },
  subtitle: {
    color: '#A0A59A',
    fontSize: 15,
  },
  formContainer: {
    width: '100%',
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
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F241C',
    borderWidth: 1,
    borderColor: '#353A2F',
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
  button: {
    backgroundColor: '#EAE3D2',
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
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: { color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '600',
  },
  successMessageContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#D1E7DD',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BADBCC',
    alignItems: 'center',
  },
  successMessageText: {
    color: '#0F5132',
    fontSize: 15,
    fontWeight: 'bold',
  },
  footerLinks: {
    alignItems: 'center',
    marginTop: 40,
  },
  linkText: {
    color: '#A0A59A',
    fontSize: 15,
    fontWeight: 'bold'
  },
});
