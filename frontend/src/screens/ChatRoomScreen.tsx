import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { socketService } from '../services/socket';
import { roomService, MessageData } from '../services/roomService';
import { useAuthStore } from '../hooks/useAuthStore';

export default function ChatRoomScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { roomId, roomName } = route.params;
  const { user } = useAuthStore();
  
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadInitialMessages();
    
    // Conectar socket
    socketService.connect().then(() => {
      socketService.joinRoom(roomId);
      
      socketService.onReceiveMessage((newMessage: MessageData) => {
        setMessages(prev => [...prev, newMessage]);
      });
    });

    return () => {
      socketService.offReceiveMessage();
      socketService.disconnect();
    };
  }, []);

  const loadInitialMessages = async () => {
    try {
      const data = await roomService.getRoomMessages(roomId);
      setMessages(data);
    } catch (e) {
      console.log('Error cargando mensajes', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    if (!inputMsg.trim()) return;
    socketService.sendMessage(roomId, inputMsg);
    setInputMsg('');
  };

  const renderMessage = ({ item }: { item: MessageData }) => {
    const isMe = item.senderId === user?.id;
    return (
      <View style={[styles.msgWrapper, isMe ? styles.msgWrapperRight : styles.msgWrapperLeft]}>
        {!isMe && <Text style={styles.senderName}>{item.sender?.name || `User ${item.senderId}`}</Text>}
        <View style={[styles.msgBubble, isMe ? styles.msgBubbleRight : styles.msgBubbleLeft]}>
          <Text style={[styles.msgText, isMe ? styles.msgTextRight : styles.msgTextLeft]}>{item.content}</Text>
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
              <Text style={styles.backBtnText}>← Volver</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{roomName}</Text>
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
            <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
              <Text style={styles.sendBtnText}>Enviar</Text>
            </TouchableOpacity>
          </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f4',
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: { marginRight: 15 },
  backBtnText: { color: '#1c2e4a', fontWeight: 'bold', fontSize: 16 },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1c2e4a',
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: -1,
  },
  
  chatList: { padding: 15 },
  msgWrapper: { marginBottom: 15, maxWidth: '80%' },
  msgWrapperLeft: { alignSelf: 'flex-start' },
  msgWrapperRight: { alignSelf: 'flex-end' },
  senderName: { fontSize: 12, color: '#8d99ae', marginBottom: 4, marginLeft: 4 },
  
  msgBubble: { padding: 12, borderRadius: 16 },
  msgBubbleRight: { backgroundColor: '#1c2e4a', borderBottomRightRadius: 4 },
  msgBubbleLeft: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#edf2f4' },
  msgText: { fontSize: 15 },
  msgTextLeft: { color: '#2b2d42' },
  msgTextRight: { color: '#ffffff' },

  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#edf2f4',
  },
  input: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 15,
    marginRight: 10,
  },
  sendBtn: {
    backgroundColor: '#2b2d42',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  sendBtnText: { color: '#fff', fontWeight: 'bold' }
});
