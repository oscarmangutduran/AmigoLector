import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../hooks/useAuthStore';
import { BlurView } from 'expo-blur';

export default function WebSidebar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuthStore();

  return (
    <>
      <TouchableOpacity 
        style={styles.hamburgerBtn} 
        onPress={() => setIsOpen(!isOpen)}
        activeOpacity={0.7}
      >
        <Ionicons name={isOpen ? 'close' : 'menu'} size={32} color="#1c2e4a" />
      </TouchableOpacity>

      {isOpen && (
        <BlurView intensity={80} tint="light" style={styles.sidebar}>
          <Text style={styles.title}>AmigoLector</Text>
          <View style={styles.menuItems}>
            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const label =
                options.tabBarLabel !== undefined
                  ? options.tabBarLabel
                  : options.title !== undefined
                  ? options.title
                  : route.name;

              const isFocused = state.index === index;

              const onPress = () => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });

                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
                setIsOpen(false); // Auto-close on navigate
              };

              // Determine icon based on route name
              let iconName: any = 'home';
              if (route.name === 'Rooms') iconName = 'chatbubbles';
              if (route.name === 'Social') iconName = 'people';
              if (route.name === 'Books') iconName = 'book';
              if (route.name === 'DirectChat') iconName = 'chatbox-ellipses';
              if (route.name === 'Profile') iconName = 'person';

              return (
                <TouchableOpacity
                  key={index}
                  onPress={onPress}
                  style={[styles.menuItem, isFocused && styles.menuItemFocused]}
                >
                  <Ionicons name={iconName} size={24} color={isFocused ? '#1c2e4a' : '#555'} />
                  <Text style={[styles.menuText, isFocused && styles.menuTextFocused]}>
                    {label as string}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out" size={24} color="#cc0000" />
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </BlurView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hamburgerBtn: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 100,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 250,
    backgroundColor: 'rgba(255,255,255,0.85)',
    zIndex: 99,
    paddingTop: 80,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.5)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1c2e4a',
    marginBottom: 40,
    textAlign: 'center',
  },
  menuItems: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  menuItemFocused: {
    backgroundColor: 'rgba(28, 46, 74, 0.1)',
  },
  menuText: {
    fontSize: 18,
    color: '#555',
    marginLeft: 15,
  },
  menuTextFocused: {
    color: '#1c2e4a',
    fontWeight: 'bold',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 30,
  },
  logoutText: {
    fontSize: 18,
    color: '#cc0000',
    marginLeft: 15,
    fontWeight: 'bold',
  }
});
