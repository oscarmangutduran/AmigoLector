import React, { useEffect, useState } from 'react';
import { Platform, View, ActivityIndicator } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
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

const Stack = createNativeStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = Platform.OS === 'web' ? localStorage.getItem('userToken') : await SecureStore.getItemAsync('userToken');
        if (token) {
          setInitialRoute('MainTabs');
        } else {
          setInitialRoute('Login');
        }
      } catch (e) {
        setInitialRoute('Login');
      }
    };
    checkAuth();
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9F8F3' }}>
        <ActivityIndicator size="large" color="#4A5043" />
      </View>
    );
  }

  return (
    <NavigationContainer 
      linking={linking}
      documentTitle={{
        formatter: (options, route) => {
          const title = options?.title ?? route?.name;
          return title ? `AmigoLector - ${title}` : 'AmigoLector';
        },
      }}
    >
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Inicio de Sesión' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Registro' }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Recuperar Contraseña' }} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ title: 'Restablecer Contraseña' }} />
        <Stack.Screen name="MainTabs" component={MainTabNavigator} options={{ title: 'Inicio' }} />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Editar Perfil' }} />
        <Stack.Screen name="RoomDetail" component={RoomDetailScreen} options={{ title: 'Detalle de Sala' }} />
      </Stack.Navigator>
      <StatusBar style="light" />
    </NavigationContainer>
  );
}
