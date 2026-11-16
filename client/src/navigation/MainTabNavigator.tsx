import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

import WallScreen from '../screens/WallScreen';
import BooksScreen from '../screens/BooksScreen';
import CreatePostScreen from '../screens/CreatePostScreen';
import FriendsScreen from '../screens/FriendsScreen';
import RoomsScreen from '../screens/RoomsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function MainTabNavigator() {
  return (
    <View style={styles.webCentering}>
      <View style={styles.tabContainer}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarShowLabel: true,
            tabBarIcon: ({ focused, color, size }) => {
              let iconName: keyof typeof Ionicons.glyphMap = 'help-outline';

              if (route.name === 'Muro') {
                iconName = focused ? 'home' : 'home-outline';
              } else if (route.name === 'Libros') {
                iconName = focused ? 'book' : 'book-outline';
              } else if (route.name === 'Publicar') {
                return (
                  <View style={[styles.createPostBadge, focused && styles.createPostBadgeFocused]}>
                    <Ionicons name="add" size={24} color={colors.white} />
                  </View>
                );
              } else if (route.name === 'Amigos') {
                iconName = focused ? 'people' : 'people-outline';
              } else if (route.name === 'Salas') {
                iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
              } else if (route.name === 'Perfil') {
                iconName = focused ? 'person' : 'person-outline';
              }

              return <Ionicons name={iconName} size={22} color={color} />;
            },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.muted,
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.glassBorder,
              height: Platform.OS === 'ios' ? 84 : 64,
              paddingBottom: Platform.OS === 'ios' ? 24 : 8,
              paddingTop: 8,
              elevation: 8,
              shadowColor: '#1E293B',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.06,
              shadowRadius: 10,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
              letterSpacing: 0.2,
            },
          })}
        >
          <Tab.Screen name="Muro" component={WallScreen} />
          <Tab.Screen name="Libros" component={BooksScreen} />
          <Tab.Screen 
            name="Publicar" 
            component={CreatePostScreen} 
            options={{
              tabBarLabel: () => null,
            }}
          />
          <Tab.Screen name="Amigos" component={FriendsScreen} />
          <Tab.Screen name="Salas" component={RoomsScreen} />
          <Tab.Screen name="Perfil" component={ProfileScreen} />
        </Tab.Navigator>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webCentering: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    backgroundColor: Platform.OS === 'web' ? '#F2ECE1' : colors.background,
  },
  tabContainer: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 560 : '100%',
    ...(Platform.OS === 'web'
      ? {
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: colors.glassBorder,
        }
      : {}),
  },
  createPostBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 4,
  },
  createPostBadgeFocused: {
    backgroundColor: colors.primaryLight,
    transform: [{ scale: 1.08 }],
  },
});
