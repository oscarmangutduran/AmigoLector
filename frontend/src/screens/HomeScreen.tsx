import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useAuthStore } from '../hooks/useAuthStore';
import { friendService, RecommendationData } from '../services/friendService';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<RecommendationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      const data = await friendService.getNotifications();
      setNotifications(data);
    } catch (e) {
      console.log('Error loading notifications', e);
    } finally {
      setIsLoading(false);
    }
  };

  const renderNotification = ({ item }: { item: RecommendationData }) => (
    <View style={[styles.card, !item.isRead && styles.unreadCard]}>
      <Text style={styles.cardHeader}>
        <Text style={{fontWeight: 'bold'}}>{item.sender?.name}</Text> te recomendó un libro:
      </Text>
      <Text style={styles.bookTitle}>📖 {item.bookTitle}</Text>
      {item.message ? <Text style={styles.message}>"{item.message}"</Text> : null}
      <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tu Muro</Text>
      <Text style={styles.subtitle}>Novedades y Recomendaciones</Text>
      
      {isLoading ? (
        <ActivityIndicator size="large" color="#1c2e4a" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id.toString()}
          renderItem={renderNotification}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No hay novedades. ¡Dile a tus amigos que te recomienden algo!</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1c2e4a',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#8d99ae',
    marginBottom: 20,
    textAlign: 'center',
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 2,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#1c2e4a',
  },
  cardHeader: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  bookTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2b2d42',
    marginBottom: 5,
  },
  message: {
    fontSize: 14,
    fontStyle: 'italic',
    color: '#666',
    marginBottom: 10,
  },
  date: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
  },
  emptyText: {
    textAlign: 'center',
    color: '#a0aab8',
    fontSize: 16,
    marginTop: 40,
  }
});
