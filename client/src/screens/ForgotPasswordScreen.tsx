import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';

const BookIcon = () => (
  <View style={styles.iconContainer}>
    <Text style={styles.iconText}>📖</Text>
  </View>
);

export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleRequestReset = async () => {
    if (!email) {
      Alert.alert('Error', 'Por favor, ingresa tu correo electrónico.');
      return;
    }

    setIsLoading(true);
    setSuccessMessage('');
    try {
      const res = await fetch('http://localhost:4000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      
      if (res.ok) {
        setSuccessMessage(data.message || '¡Email enviado con éxito! Revisa tu bandeja de entrada.');
        setTimeout(() => {
          navigation.navigate('ResetPassword', { email });
        }, 2500);
      } else {
        Alert.alert('Error', data.error || 'Hubo un problema.');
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
            <Text style={styles.title}>Recuperar</Text>
            <Text style={styles.subtitle}>Te enviaremos un código de 6 dígitos.</Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput 
                style={styles.input} 
                placeholder="tucorreo@ejemplo.com"
                placeholderTextColor="#888"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <TouchableOpacity 
              style={[styles.button, isLoading && styles.buttonDisabled]} 
              onPress={handleRequestReset}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Enviando...' : 'Enviar Código'}
              </Text>
            </TouchableOpacity>

            {successMessage ? (
              <View style={styles.successMessageContainer}>
                <Text style={styles.successMessageText}>{successMessage}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.linkText}>Volver al Login</Text>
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
    backgroundColor: '#F9F8F3', 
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
    color: '#4A5043',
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
  button: {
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
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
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
    color: '#5C6053',
    fontSize: 15,
    fontWeight: 'bold'
  },
});
