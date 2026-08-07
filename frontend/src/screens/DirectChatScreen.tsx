import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { socketService } from '../services/socket';
import { directMessageService, DirectMessageData } from '../services/directMessageService';
import { useAuthStore } from '../hooks/useAuthStore';
import { Ionicons } from '@expo/vector-icons';

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export default function DirectChatScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { friendId, friendName } = route.params || {};
  const { user } = useAuthStore();
  
  const [messages, setMessages] = useState<DirectMessageData[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!friendId) {
      setIsLoading(false);
      return;
    }

    loadInitialMessages();
    
    socketService.connect().then(() => {
      socketService.onReceiveDirectMessage((newMessage: DirectMessageData) => {
        // Solo agregar si es de este chat (soy sender o receiver)
        if (
          (newMessage.senderId === friendId && newMessage.receiverId === user?.id) ||
          (newMessage.senderId === user?.id && newMessage.receiverId === friendId)
        ) {
          setMessages(prev => [...prev, newMessage]);
        }
      });
    });

    return () => {
      socketService.offReceiveDirectMessage();
      // No desconectar el socket aquí porque podríamos usarlo globalmente para notificaciones
    };
  }, []);

  const loadInitialMessages = async () => {
    try {
      const data = await directMessageService.getMessages(friendId);
      setMessages(data);
    } catch (e) {
      console.log('Error cargando mensajes directos', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    if (!inputMsg.trim()) return;
    socketService.sendDirectMessage(friendId, inputMsg);
    setInputMsg('');
  };

  const renderMessage = ({ item }: { item: DirectMessageData }) => {
    const isMe = item.senderId === user?.id;
    const time = item.createdAt ? formatTime(item.createdAt) : '';
    const senderName = isMe ? (user?.name || 'Yo') : friendName;
    const initial = senderName.charAt(0).toUpperCase();

    return (
      <View style={[styles.msgContainer, isMe ? styles.msgContainerRight : styles.msgContainerLeft]}>
        {!isMe && (
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        )}
        <View style={[styles.msgWrapper, isMe ? styles.msgWrapperRight : styles.msgWrapperLeft]}>
          {!isMe && <Text style={styles.senderName}>{senderName}</Text>}
          <View style={[styles.msgBubble, isMe ? styles.msgBubbleRight : styles.msgBubbleLeft]}>
            <Text style={[styles.msgText, isMe ? styles.msgTextRight : styles.msgTextLeft]}>{item.content}</Text>
            <Text style={[styles.msgTime, isMe ? styles.msgTimeRight : styles.msgTimeLeft]}>{time}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#1c2e4a" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>{friendName}</Text>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ flex: 1 }} size="large" color="#1c2e4a" />
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        />
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Escribe un mensaje..."
          value={inputMsg}
          onChangeText={setInputMsg}
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity 
          style={[styles.sendBtn, !inputMsg.trim() && styles.sendBtnDisabled]} 
          onPress={handleSend}
          disabled={!inputMsg.trim()}
        >
          <Ionicons name="send" size={20} color="#fff" style={{ marginLeft: 3 }} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efeae2',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f4',
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    zIndex: 10,
  },
  backBtn: { marginRight: 15, padding: 5 },
  headerTitleContainer: { flex: 1 },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1c2e4a',
  },
  
  chatList: { padding: 15, paddingBottom: 30 },
  msgContainer: { flexDirection: 'row', marginBottom: 15, maxWidth: '85%' },
  msgContainerLeft: { alignSelf: 'flex-start' },
  msgContainerRight: { alignSelf: 'flex-end', justifyContent: 'flex-end' },
  
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#8d99ae',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  avatarText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  
  msgWrapper: { flexShrink: 1 },
  msgWrapperLeft: { alignItems: 'flex-start' },
  msgWrapperRight: { alignItems: 'flex-end' },
  
  senderName: { fontSize: 13, color: '#3f729b', marginBottom: 2, fontWeight: 'bold', marginLeft: 4 },
  
  msgBubble: { 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 16, 
    flexDirection: 'row',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
  },
  msgBubbleRight: { backgroundColor: '#dcf8c6', borderBottomRightRadius: 0, elevation: 1 },
  msgBubbleLeft: { backgroundColor: '#ffffff', borderBottomLeftRadius: 0, elevation: 1 },
  
  msgText: { fontSize: 15, lineHeight: 20 },
  msgTextLeft: { color: '#111' },
  msgTextRight: { color: '#111' },
  
  msgTime: { fontSize: 10, marginLeft: 8, marginBottom: -2 },
  msgTimeLeft: { color: '#999' },
  msgTimeRight: { color: '#7a8c6b' },

  inputContainer: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: 'transparent',
    alignItems: 'flex-end',
    marginBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 16,
    marginRight: 10,
    maxHeight: 120,
    elevation: 1,
  },
  sendBtn: {
    backgroundColor: '#128C7E',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  sendBtnDisabled: {
    backgroundColor: '#8d99ae',
  },
});
