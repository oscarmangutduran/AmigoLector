import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import SocialScreen from '../screens/SocialScreen';
import RoomsScreen from '../screens/RoomsScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import ProfileScreen from '../screens/ProfileScreen';
import BooksScreen from '../screens/BooksScreen';
import DirectChatScreen from '../screens/DirectChatScreen';
import { useAuthStore } from '../hooks/useAuthStore';
import { Platform } from 'react-native';
import WebSidebar from '../components/WebSidebar';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: { defaultEmail?: string } | undefined;
  ResetPassword: { defaultToken?: string } | undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Rooms: undefined;
  Social: undefined;
  Books: undefined;
  Profile: undefined;
  DirectChat: { userId: string, userName: string };
};

export type RootStackParamList = {
  Tabs: undefined;
  ChatRoom: { roomId: number, roomName: string };
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

function TabNavigator() {
  return (
    <MainTab.Navigator 
      id={undefined}
      sceneContainerStyle={{ backgroundColor: 'transparent' }}
      screenOptions={{ 
        headerShown: false,
        tabBarActiveTintColor: '#1c2e4a',
        tabBarInactiveTintColor: '#8d99ae',
        tabBarStyle: Platform.OS === 'web' ? { display: 'none' } : { paddingBottom: 5, paddingTop: 5, backgroundColor: 'rgba(255, 255, 255, 0.9)' }
      }}
      tabBar={(props) => (Platform.OS === 'web' ? <WebSidebar {...props} /> : undefined)}
    >
      <MainTab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Muro' }} />
      <MainTab.Screen name="Books" component={BooksScreen} options={{ tabBarLabel: 'Libros' }} />
      <MainTab.Screen name="Social" component={SocialScreen} options={{ tabBarLabel: 'Amigos' }} />
      <MainTab.Screen name="Rooms" component={RoomsScreen} options={{ tabBarLabel: 'Salas' }} />
      <MainTab.Screen name="DirectChat" component={DirectChatScreen} options={{ tabBarLabel: 'Chat' }} />
      <MainTab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Perfil' }} />
    </MainTab.Navigator>
  );
}

export default function AppNavigator() {
  const { token, isLoading, restoreToken } = useAuthStore();

  useEffect(() => {
    restoreToken();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1c2e4a" />
      </View>
    );
  }

  return token ? (
    <RootStack.Navigator id={undefined} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <RootStack.Screen name="Tabs" component={TabNavigator} />
      <RootStack.Screen name="ChatRoom" component={ChatRoomScreen} />
    </RootStack.Navigator>
  ) : (
    <AuthStack.Navigator id={undefined} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <AuthStack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </AuthStack.Navigator>
  );
}
