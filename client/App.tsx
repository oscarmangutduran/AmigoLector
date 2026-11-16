import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from './src/theme/colors';
import { AuthProvider, useAuth } from './src/context/AuthContext';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import ChatScreen from './src/screens/ChatScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import RoomDetailScreen from './src/screens/RoomDetailScreen';
import MainTabNavigator from './src/navigation/MainTabNavigator';

const linking = {
  prefixes: ['http://localhost:8081', 'http://localhost:19006', 'amigolector://'],
  config: {
    screens: {
      Login: 'login',
      Register: 'register',
      ForgotPassword: 'forgot-password',
      ResetPassword: 'reset-password',
      MainTabs: {
        path: '',
        screens: {
          Muro: 'muro',
          Libros: 'libros',
          Publicar: 'publicar',
          Amigos: 'amigos',
          Salas: 'salas',
          Perfil: 'perfil',
        },
      },
      RoomDetail: 'room/:roomId',
      Chat: 'chat',
      EditProfile: 'edit-profile',
    }
  }
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.cream,
    border: colors.glassBorder,
    primary: colors.primary,
  },
};

const Stack = createNativeStackNavigator();

function NavigationRoutes() {
  const { userToken, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer 
      theme={navigationTheme}
      linking={linking}
      documentTitle={{
        formatter: (options, route) => {
          const title = options?.title ?? route?.name;
          return title ? `AmigoLector - ${title}` : 'AmigoLector';
        },
      }}
    >
      <Stack.Navigator 
        initialRouteName={userToken ? 'MainTabs' : 'Login'} 
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Iniciar Sesión' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Registro' }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Recuperar Contraseña' }} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ title: 'Restablecer Contraseña' }} />
        <Stack.Screen name="MainTabs" component={MainTabNavigator} options={{ title: 'Inicio' }} />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Editar Perfil' }} />
        <Stack.Screen name="RoomDetail" component={RoomDetailScreen} options={{ title: 'Detalle de Sala' }} />
      </Stack.Navigator>
      <StatusBar style="dark" />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationRoutes />
    </AuthProvider>
  );
}
