import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  Alert, 
  ScrollView, 
  ImageBackground, 
  StatusBar, 
  Image,
  ActivityIndicator
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { useAuthRequest, makeRedirectUri, ResponseType } from 'expo-auth-session';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, borderRadius, shadows } from '../theme/colors';
import { useAuth } from '../context/AuthContext';

WebBrowser.maybeCompleteAuthSession();

const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '347310664499-4pmq9r3ijuql6fncbkuvcpe762ar04s1.apps.googleusercontent.com';

export default function LoginScreen({ navigation }: any) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleScriptLoaded, setIsGoogleScriptLoaded] = useState(false);

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      responseType: ResponseType.IdToken,
      usePKCE: false,
      extraParams: {
        nonce: 'amigolector' + Date.now()
      },
      redirectUri: makeRedirectUri({
        scheme: 'amigolector',
      }),
    },
    discovery
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      if (id_token) {
        verifyTokenWithBackend(id_token);
      }
    } else if (response?.type === 'error') {
      Alert.alert('Error', 'No se pudo iniciar sesión con Google.');
    }
  }, [response]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const scriptId = 'google-gsi-client';
      const initGsi = () => {
        setIsGoogleScriptLoaded(true);
        if ((window as any).google?.accounts?.id) {
          try {
            (window as any).google.accounts.id.initialize({
              client_id: GOOGLE_CLIENT_ID,
              callback: (res: any) => {
                if (res?.credential) {
                  verifyTokenWithBackend(res.credential);
                }
              },
              auto_select: false,
            });

            const btnContainer = document.getElementById('google-web-btn-container');
            if (btnContainer) {
              (window as any).google.accounts.id.renderButton(btnContainer, {
                theme: 'filled_black',
                size: 'large',
                text: 'continue_with',
                shape: 'rectangular',
                width: 320,
              });
            }
          } catch (e) {
            console.error('Error inicializando Google Identity:', e);
          }
        }
      };

      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = initGsi;
        document.body.appendChild(script);
      } else {
        initGsi();
      }
    }
  }, []);

  const verifyTokenWithBackend = async (googleToken: string) => {
    try {
      setIsLoading(true);
      const res = await fetch('http://localhost:4000/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: googleToken }),
      });
      const responseData = await res.json();
      if (res.ok) {
        const token = responseData.data?.token || responseData.token;
        if (token) {
          await login(token);
        }
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs' }],
          });
        } catch (e) {
          navigation.navigate('MainTabs');
        }
        if (Platform.OS === 'web') {
          window.location.href = '/muro';
        }
      } else {
        Alert.alert('Error del Servidor', responseData.message || responseData.error || 'Algo salió mal con Google');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (Platform.OS === 'web') {
      if ((window as any).google?.accounts?.id) {
        (window as any).google.accounts.id.prompt((notification: any) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            promptAsync();
          }
        });
      } else {
        promptAsync();
      }
    } else {
      promptAsync();
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Aviso', 'Por favor ingresa tu correo y contraseña.');
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const responseData = await res.json();
      if (res.ok) {
        const token = responseData.data?.token || responseData.token;
        if (token) {
          await login(token);
        }
        
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs' }],
          });
        } catch (e) {
          navigation.navigate('MainTabs');
        }
        if (Platform.OS === 'web') {
          window.location.href = '/muro';
        }
      } else {
        Alert.alert('Error', responseData.error || responseData.message || 'Credenciales inválidas');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error de Red', 'No se pudo conectar al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={require('../../assets/login_bg.jpg')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.cardContainer}>
              {/* Brand Header */}
              <View style={styles.brandHeader}>
                <View style={styles.logoBadge}>
                  <Image source={require('../../assets/logo.png')} style={styles.logoImage} />
                </View>
                <Text style={styles.brandTitle}>AmigoLector</Text>
                <Text style={styles.brandSubtitle}>Tu rincón literario y comunidad de lectura</Text>
              </View>

              {/* Navigation Tabs (Login / Register) */}
              <View style={styles.tabBar}>
                <View style={styles.tabActive}>
                  <Text style={styles.tabActiveText}>Iniciar Sesión</Text>
                </View>
                <TouchableOpacity 
                  style={styles.tabInactive} 
                  onPress={() => navigation.navigate('Register')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.tabInactiveText}>Registrarse</Text>
                </TouchableOpacity>
              </View>

              {/* Form Section */}
              <View style={styles.formContainer}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Correo Electrónico</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="ejemplo@correo.com"
                      placeholderTextColor={colors.darkMuted}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <View style={styles.passwordLabelRow}>
                    <Text style={styles.fieldLabel}>Contraseña</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                      <Text style={styles.forgotPassLink}>¿La olvidaste?</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.muted} style={styles.fieldIcon} />
                    <TextInput 
                      style={[styles.inputField, Platform.OS === 'web' && { outlineStyle: 'none' } as any]} 
                      placeholder="••••••••"
                      placeholderTextColor={colors.darkMuted}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity 
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons 
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                        size={18} 
                        color={colors.muted} 
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Primary Button */}
                <TouchableOpacity 
                  style={[styles.primaryButton, isLoading && styles.buttonDisabled]} 
                  onPress={handleLogin}
                  disabled={isLoading}
                  activeOpacity={0.85}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#0B0E0B" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Entrar a mi biblioteca</Text>
                  )}
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerLabel}>o</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Google Button */}
                {Platform.OS === 'web' ? (
                  <View style={{ width: '100%', alignItems: 'center' }}>
                    <div 
                      id="google-web-btn-container" 
                      style={{ 
                        width: '100%', 
                        display: 'flex', 
                        justifyContent: 'center',
                        minHeight: 44,
                      }} 
                    />
                    {!isGoogleScriptLoaded && (
                      <TouchableOpacity 
                        style={[styles.googleAuthButton, { width: '100%' }]} 
                        onPress={handleGoogleLogin}
                        disabled={isLoading}
                        activeOpacity={0.85}
                      >
                        <MaterialCommunityIcons name="google" size={18} color="#EA4335" style={{ marginRight: 10 }} />
                        <Text style={styles.googleAuthText}>Continuar con Google</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <TouchableOpacity 
                    style={styles.googleAuthButton} 
                    onPress={handleGoogleLogin}
                    disabled={isLoading}
                    activeOpacity={0.85}
                  >
                    <MaterialCommunityIcons name="google" size={18} color="#EA4335" style={{ marginRight: 10 }} />
                    <Text style={styles.googleAuthText}>Continuar con Google</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Footer */}
              <View style={styles.cardFooter}>
                <Text style={styles.footerPrompt}>¿Aún no tienes cuenta? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.footerLink}>Crea una aquí</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(11, 14, 11, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: 'rgba(19, 24, 19, 0.94)',
    borderRadius: borderRadius.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.lg,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(229, 169, 59, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 169, 59, 0.25)',
    marginBottom: 12,
  },
  logoImage: {
    width: 44,
    height: 44,
    resizeMode: 'contain',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.cream,
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0F130F',
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabActive: {
    flex: 1,
    backgroundColor: colors.surfaceHover,
    paddingVertical: 9,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  tabActiveText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  tabInactive: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabInactiveText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '500',
  },
  formContainer: {
    width: '100%',
  },
  fieldGroup: {
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.creamSoft,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotPassLink: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E120E',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    height: 48,
  },
  fieldIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    ...shadows.glow,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#0B0E0B',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  dividerLabel: {
    marginHorizontal: 12,
    color: colors.darkMuted,
    fontSize: 12,
  },
  googleAuthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161C16',
    borderRadius: borderRadius.md,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  googleAuthText: {
    color: colors.creamSoft,
    fontSize: 13,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  footerPrompt: {
    fontSize: 13,
    color: colors.muted,
  },
  footerLink: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
});
