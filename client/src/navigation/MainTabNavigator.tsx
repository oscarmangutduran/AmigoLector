import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

// Pantallas placeholder para las pestañas no implementadas aún
const PlaceholderScreen = ({ title }: { title: string }) => (
  <View style={styles.placeholderContainer}>
    <Text style={styles.placeholderText}>{title} (Próximamente)</Text>
  </View>
);

const WallScreen = () => <PlaceholderScreen title="Muro" />;
const BooksScreen = () => <PlaceholderScreen title="Libros" />;
const FriendsScreen = () => <PlaceholderScreen title="Amigos" />;
const RoomsScreen = () => <PlaceholderScreen title="Salas" />;

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'help';

          if (route.name === 'Muro') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Libros') {
            iconName = focused ? 'book' : 'book-outline';
          } else if (route.name === 'Amigos') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'Salas') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Perfil') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#5C6053', // Verde oliva para la pestaña activa
        tabBarInactiveTintColor: '#A0A0A0', // Gris para las inactivas
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E6E3D6',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen name="Muro" component={WallScreen} />
      <Tab.Screen name="Libros" component={BooksScreen} />
      <Tab.Screen name="Amigos" component={FriendsScreen} />
      <Tab.Screen name="Salas" component={RoomsScreen} />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F8F3',
  },
  placeholderText: {
    fontSize: 18,
    color: '#4A5043',
  }
});
