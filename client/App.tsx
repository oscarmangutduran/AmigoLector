import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  StyleSheet,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors, fonts, radius } from './src/theme/theme';
import { api, getToken, setToken } from './src/services/api';
import {
  UserProfile,
  ActivityPost,
  UserBook,
  ReadingStatus,
  FriendUser,
  PendingFriendRequest,
  ReadingRoom,
  DirectMessage,
  UploadedImage,
} from './src/types/models';

type ScreenName =
  | 'Login'
  | 'Register'
  | 'Muro'
  | 'Libros'
  | 'Publicar'
  | 'Amigos'
  | 'Salas'
  | 'Perfil'
  | 'EditProfile'
  | 'RoomDetail'
  | 'Chat';

const GALLERY_PRESETS = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80',
];

function pickWebImageFile(onResult: (dataUrl: string) => void) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onResult(reader.result);
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  } else {
    onResult(GALLERY_PRESETS[Math.floor(Math.random() * GALLERY_PRESETS.length)]);
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('Login');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auth form states
  const [email, setEmail] = useState('lector@amigolector.com');
  const [password, setPassword] = useState('123456');
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');

  // App data states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [feed, setFeed] = useState<ActivityPost[]>([]);
  const [books, setBooks] = useState<UserBook[]>([]);
  const [bookFilter, setBookFilter] = useState<'ALL' | ReadingStatus>('ALL');
  const [bookSearch, setBookSearch] = useState('');
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingFriendRequest[]>([]);
  const [discoverUsers, setDiscoverUsers] = useState<FriendUser[]>([]);
  const [rooms, setRooms] = useState<ReadingRoom[]>([]);
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');
  const [activeRoom, setActiveRoom] = useState<ReadingRoom | null>(null);
  const [roomInput, setRoomInput] = useState('');
  const [activeFriend, setActiveFriend] = useState<FriendUser | null>(null);
  const [chatMessages, setChatMessages] = useState<DirectMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Create Post states
  const [postCaption, setPostCaption] = useState('');
  const [selectedPostImg, setSelectedPostImg] = useState<string>(GALLERY_PRESETS[0]);
  const [galleryList, setGalleryList] = useState<string[]>(GALLERY_PRESETS);

  // Modals
  const [previewModalImage, setPreviewModalImage] = useState<UploadedImage | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookPages, setNewBookPages] = useState('320');
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomBook, setNewRoomBook] = useState('');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);

  // Edit profile states
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editGoal, setEditGoal] = useState('24');
  const [editGenres, setEditGenres] = useState('');

  const loadAllData = useCallback(async () => {
    try {
      const [prof, feedData, booksData, friendsData, roomsData] = await Promise.all([
        api.getProfile(),
        api.getFeed(),
        api.getBooks(),
        api.getFriends(),
        api.getRooms(),
      ]);
      setProfile(prof);
      setFeed(feedData);
      setBooks(booksData);
      setFriends(friendsData.friends);
      setPendingRequests(friendsData.pendingRequests);
      setDiscoverUsers(friendsData.discover);
      setRooms(roomsData);
    } catch (e: any) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'AmigoLector';
    }
  }, [screen]);

  useEffect(() => {
    const init = async () => {
      try {
        let tok = getToken();
        if (!tok) {
          const demo = await api.googleDemo();
          setToken(demo.token);
          tok = demo.token;
        }
        await loadAllData();
        setScreen('Muro');
      } catch {
        setScreen('Login');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadAllData]);

  const handleLogin = async () => {
    try {
      setErrorMsg(null);
      setLoading(true);
      const res = await api.login(email, password);
      setToken(res.token);
      await loadAllData();
      setScreen('Muro');
    } catch (e: any) {
      setErrorMsg(e.message || 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    try {
      setErrorMsg(null);
      setLoading(true);
      const res = await api.register(regName || 'Lector', regUsername || 'lector', email, password);
      setToken(res.token);
      await loadAllData();
      setScreen('Muro');
    } catch (e: any) {
      setErrorMsg(e.message || 'No se pudo completar el registro');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setErrorMsg(null);
      setLoading(true);
      const res = await api.googleDemo();
      setToken(res.token);
      await loadAllData();
      setScreen('Muro');
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    setToken(null);
    setProfile(null);
    setScreen('Login');
  };

  const handleUploadFromProfile = () => {
    pickWebImageFile(async (dataUrl) => {
      try {
        await api.createPost({
          content: 'Nueva fotografía literaria desde mi perfil #LecturaActual',
          imageUrl: dataUrl,
        });
        await loadAllData();
      } catch (e) {
        console.error(e);
      }
    });
  };

  const handlePublishPost = async () => {
    if (!postCaption.trim() && !selectedPostImg) return;
    try {
      await api.createPost({
        content: postCaption.trim(),
        imageUrl: selectedPostImg,
      });
      setPostCaption('');
      await loadAllData();
      setScreen('Muro');
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddBook = async () => {
    if (!newBookTitle.trim() || !newBookAuthor.trim()) return;
    await api.addBook({
      title: newBookTitle.trim(),
      author: newBookAuthor.trim(),
      pages: Number(newBookPages) || 250,
      status: 'READING',
    });
    setNewBookTitle('');
    setNewBookAuthor('');
    setShowAddBookModal(false);
    await loadAllData();
  };

  const handleCycleBookStatus = async (ub: UserBook) => {
    const nextStatus: ReadingStatus =
      ub.status === 'WANT_TO_READ'
        ? 'READING'
        : ub.status === 'READING'
        ? 'COMPLETED'
        : 'WANT_TO_READ';
    const nextProgress = nextStatus === 'COMPLETED' ? 100 : nextStatus === 'READING' ? 50 : 0;
    await api.updateBook(ub.id, { status: nextStatus, progress: nextProgress });
    await loadAllData();
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim() || !newRoomBook.trim()) return;
    await api.createRoom({
      name: newRoomName.trim(),
      bookTitle: newRoomBook.trim(),
      isPrivate: newRoomPrivate,
    });
    setNewRoomName('');
    setNewRoomBook('');
    setShowCreateRoomModal(false);
    await loadAllData();
  };

  const openChatWith = async (friend: FriendUser) => {
    setActiveFriend(friend);
    const msgs = await api.getChat(friend.id);
    setChatMessages(msgs);
    setScreen('Chat');
  };

  const handleSendChat = async (extra?: { roomId?: number; bookId?: number }) => {
    if (!activeFriend) return;
    if (!chatInput.trim() && !extra) return;
    await api.sendChat(activeFriend.id, {
      content: chatInput.trim(),
      ...extra,
    });
    setChatInput('');
    const msgs = await api.getChat(activeFriend.id);
    setChatMessages(msgs);
  };

  const handleSendRoomMessage = async () => {
    if (!activeRoom || !roomInput.trim()) return;
    const updated = await api.postRoomMessage(activeRoom.id, roomInput.trim());
    setActiveRoom(updated);
    setRoomInput('');
    await loadAllData();
  };

  const openEditProfile = () => {
    if (!profile) return;
    setEditName(profile.name);
    setEditLocation(profile.location || '');
    setEditBio(profile.bio || '');
    setEditGoal(String(profile.readingChallengeGoal || 24));
    setEditGenres((profile.favoriteGenres || []).join(', '));
    setScreen('EditProfile');
  };

  const handleSaveProfile = async () => {
    await api.updateProfile({
      name: editName,
      location: editLocation,
      bio: editBio,
      readingChallengeGoal: Number(editGoal) || 24,
      favoriteGenres: editGenres
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
    });
    await loadAllData();
    setScreen('Perfil');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.outerShell}>
        <View style={[styles.mobileFrame, styles.centerBox]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.mutedText}>Cargando AmigoLector...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const showBottomTabs = ['Muro', 'Libros', 'Publicar', 'Amigos', 'Salas', 'Perfil'].includes(screen);

  return (
    <SafeAreaView style={styles.outerShell}>
      <StatusBar style="dark" />
      <View style={styles.mobileFrame}>
        {/* LOGIN & REGISTER */}
        {(screen === 'Login' || screen === 'Register') && (
          <ScrollView contentContainerStyle={styles.authScroll}>
            <View style={styles.authLogoCircle}>
              <Text style={styles.authLogoIcon}>📖</Text>
            </View>
            <Text style={styles.authBrandTitle}>AmigoLector</Text>
            <Text style={styles.authBrandSub}>
              {screen === 'Login' ? 'Tu comunidad literaria de lectura' : 'Únete a la comunidad de lectores'}
            </Text>

            <View style={styles.card}>
              {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}

              {screen === 'Register' && (
                <>
                  <Text style={styles.inputLabel}>Nombre completo</Text>
                  <TextInput
                    style={styles.input}
                    value={regName}
                    onChangeText={setRegName}
                    placeholder="Ej. Clara Mendoza"
                    placeholderTextColor={colors.placeholder}
                  />
                  <Text style={styles.inputLabel}>Usuario (@handle)</Text>
                  <TextInput
                    style={styles.input}
                    value={regUsername}
                    onChangeText={setRegUsername}
                    placeholder="clara_lectora"
                    placeholderTextColor={colors.placeholder}
                  />
                </>
              )}

              <Text style={styles.inputLabel}>Correo electrónico</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                placeholder="lector@amigolector.com"
                placeholderTextColor={colors.placeholder}
              />

              <Text style={styles.inputLabel}>Contraseña</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={colors.placeholder}
              />

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={screen === 'Login' ? handleLogin : handleRegister}
              >
                <Text style={styles.primaryBtnText}>
                  {screen === 'Login' ? 'Iniciar Sesión' : 'Registrarme'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.dividerLabel}>o continúa con</Text>

              <TouchableOpacity style={styles.secondaryBtn} onPress={handleGoogleLogin}>
                <Text style={styles.secondaryBtnText}>G  Continuar con Google (Acceso rápido)</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                setErrorMsg(null);
                setScreen(screen === 'Login' ? 'Register' : 'Login');
              }}
              style={{ marginTop: 18 }}
            >
              <Text style={styles.linkText}>
                {screen === 'Login'
                  ? '¿No tienes cuenta? Crear cuenta nueva'
                  : '¿Ya tienes cuenta? Inicia sesión'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* MURO (SOCIAL FEED) */}
        {screen === 'Muro' && (
          <>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.serifHeader}>Muro</Text>
                <Text style={styles.headerSub}>Actividad literaria y recomendaciones</Text>
              </View>
              <TouchableOpacity
                style={styles.headerPillBtn}
                onPress={() => setScreen('Amigos')}
              >
                <Text style={styles.headerPillBtnText}>🔔 {pendingRequests.length}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {feed.map((post) => (
                <View key={post.id} style={styles.card}>
                  <View style={styles.postHeaderRow}>
                    <Image
                      source={{
                        uri:
                          post.user.profilePhoto ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(post.user.name)}`,
                      }}
                      style={styles.avatarSm}
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.authorName}>{post.user.name}</Text>
                      <Text style={styles.authorHandle}>
                        @{post.user.username} •{' '}
                        {post.type === 'BOOK_RECOMMENDATION' ? 'Recomendó un libro' : 'Publicación'}
                      </Text>
                    </View>
                  </View>

                  {post.content ? <Text style={styles.postContent}>{post.content}</Text> : null}

                  {post.book ? (
                    <View style={styles.bookEmbedCard}>
                      <Image source={{ uri: post.book.coverUrl }} style={styles.bookThumbSm} />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.bookTitle}>{post.book.title}</Text>
                        <Text style={styles.bookAuthor}>{post.book.author}</Text>
                        <Text style={styles.starsText}>
                          {'★'.repeat(Math.round(post.rating || 5))} Recomendación destacada
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {post.imageUrl ? (
                    <Image source={{ uri: post.imageUrl }} style={styles.postHeroImage} />
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* MIS LIBROS */}
        {screen === 'Libros' && (
          <>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.serifHeader}>Mis Libros</Text>
                <Text style={styles.headerSub}>Estantería y progreso de lectura</Text>
              </View>
              <TouchableOpacity
                style={styles.primaryPillBtn}
                onPress={() => setShowAddBookModal(true)}
              >
                <Text style={styles.primaryPillBtnText}>+ Añadir</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterBar}>
              <TextInput
                style={styles.searchInput}
                value={bookSearch}
                onChangeText={setBookSearch}
                placeholder="Buscar por título o autor..."
                placeholderTextColor={colors.placeholder}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                {(
                  [
                    ['ALL', 'Todos'],
                    ['READING', 'Leyendo'],
                    ['WANT_TO_READ', 'Por Leer'],
                    ['COMPLETED', 'Leídos'],
                  ] as const
                ).map(([key, label]) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.chip, bookFilter === key && styles.chipActive]}
                    onPress={() => setBookFilter(key)}
                  >
                    <Text style={[styles.chipText, bookFilter === key && styles.chipTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {books
                .filter((ub) => (bookFilter === 'ALL' ? true : ub.status === bookFilter))
                .filter(
                  (ub) =>
                    ub.book.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
                    ub.book.author.toLowerCase().includes(bookSearch.toLowerCase())
                )
                .map((ub) => (
                  <View key={ub.id} style={[styles.card, styles.rowCard]}>
                    <Image source={{ uri: ub.book.coverUrl }} style={styles.bookCoverMd} />
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.bookTitle}>{ub.book.title}</Text>
                      <Text style={styles.bookAuthor}>{ub.book.author}</Text>

                      <View style={styles.badgeRow}>
                        <TouchableOpacity
                          style={[
                            styles.statusPill,
                            ub.status === 'READING' && { backgroundColor: colors.sageSoft },
                            ub.status === 'COMPLETED' && { backgroundColor: colors.primarySoft },
                          ]}
                          onPress={() => handleCycleBookStatus(ub)}
                        >
                          <Text
                            style={[
                              styles.statusPillText,
                              ub.status === 'READING' && { color: colors.sage },
                              ub.status === 'COMPLETED' && { color: colors.primary },
                            ]}
                          >
                            {ub.status === 'READING'
                              ? 'Leyendo (Cambiar)'
                              : ub.status === 'COMPLETED'
                              ? 'Leído ✓'
                              : 'Por Leer'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${ub.progress}%` }]} />
                      </View>
                      <Text style={styles.progressCaption}>
                        {ub.progress}% • {ub.book.pages} págs
                      </Text>
                    </View>
                  </View>
                ))}
            </ScrollView>
          </>
        )}

        {/* PUBLICAR (+) */}
        {screen === 'Publicar' && (
          <>
            <View style={styles.topHeader}>
              <Text style={styles.serifHeader}>Nueva Publicación</Text>
              <TouchableOpacity style={styles.primaryPillBtn} onPress={handlePublishPost}>
                <Text style={styles.primaryPillBtnText}>Publicar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              <Image source={{ uri: selectedPostImg }} style={styles.createPostPreview} />

              <View style={styles.galleryHeaderBar}>
                <Text style={styles.sectionTitle}>Galería de Fotos ▾</Text>
                <TouchableOpacity
                  style={styles.outlineTerracottaBtn}
                  onPress={() =>
                    pickWebImageFile((uri) => {
                      setGalleryList((prev) => [uri, ...prev]);
                      setSelectedPostImg(uri);
                    })
                  }
                >
                  <Text style={styles.outlineTerracottaText}>☁ Subir archivo</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.photoGrid3}>
                <TouchableOpacity
                  style={styles.uploadTile}
                  onPress={() =>
                    pickWebImageFile((uri) => {
                      setGalleryList((prev) => [uri, ...prev]);
                      setSelectedPostImg(uri);
                    })
                  }
                >
                  <View style={styles.uploadTileInner}>
                    <Text style={{ fontSize: 22 }}>📷</Text>
                    <Text style={styles.uploadTileLabel}>Subir foto</Text>
                  </View>
                </TouchableOpacity>

                {galleryList.map((uri, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.gridTile,
                      selectedPostImg === uri && styles.gridTileSelected,
                    ]}
                    onPress={() => setSelectedPostImg(uri)}
                  >
                    <Image source={{ uri }} style={styles.gridTileImg} />
                  </TouchableOpacity>
                ))}
              </View>

              <View style={[styles.card, { marginTop: 14 }]}>
                <Text style={styles.sectionTitle}>Pie de Foto & Pensamiento</Text>
                <TextInput
                  style={[styles.input, { minHeight: 80, marginTop: 8 }]}
                  multiline
                  value={postCaption}
                  onChangeText={setPostCaption}
                  placeholder="¿Qué estás leyendo hoy? Comparte una cita o reflexión..."
                  placeholderTextColor={colors.placeholder}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                  {['#LecturaActual', '#Recomendado', '#CitaFavorita', '#ClubDeLectura'].map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={styles.tagPill}
                      onPress={() =>
                        setPostCaption((prev) => (prev.includes(tag) ? prev : `${prev} ${tag}`.trim()))
                      }
                    >
                      <Text style={styles.tagPillText}>{tag}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </ScrollView>
          </>
        )}

        {/* AMIGOS */}
        {screen === 'Amigos' && (
          <>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.serifHeader}>Amigos</Text>
                <Text style={styles.headerSub}>Red de lectores y recomendaciones</Text>
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {pendingRequests.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>
                    Solicitudes Pendientes ({pendingRequests.length})
                  </Text>
                  {pendingRequests.map((req) => (
                    <View key={req.id} style={styles.friendRow}>
                      <Image
                        source={{ uri: req.fromUser.profilePhoto }}
                        style={styles.avatarSm}
                      />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.authorName}>{req.fromUser.name}</Text>
                        <Text style={styles.authorHandle}>@{req.fromUser.username}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.primaryPillBtn}
                        onPress={async () => {
                          await api.respondFriendRequest(req.id, true);
                          await loadAllData();
                        }}
                      >
                        <Text style={styles.primaryPillBtnText}>Aceptar</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Mis Amigos ({friends.length})</Text>
                {friends.map((fr) => (
                  <View key={fr.id} style={styles.friendRow}>
                    <Image source={{ uri: fr.profilePhoto }} style={styles.avatarSm} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.authorName}>
                        {fr.name} {fr.lastName || ''}
                      </Text>
                      <Text style={styles.authorHandle}>@{fr.username}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.outlineTerracottaBtn}
                      onPress={() => openChatWith(fr)}
                    >
                      <Text style={styles.outlineTerracottaText}>💬 Chat / Invitar</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              {discoverUsers.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Descubrir Lectores</Text>
                  {discoverUsers.map((u) => (
                    <View key={u.id} style={styles.friendRow}>
                      <Image source={{ uri: u.profilePhoto }} style={styles.avatarSm} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.authorName}>
                          {u.name} {u.lastName || ''}
                        </Text>
                        <Text style={styles.authorHandle}>@{u.username}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.primaryPillBtn}
                        onPress={async () => {
                          await api.sendFriendRequest(u.id);
                          await loadAllData();
                        }}
                      >
                        <Text style={styles.primaryPillBtnText}>+ Agregar</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </>
        )}

        {/* SALAS DE LECTURA */}
        {screen === 'Salas' && (
          <>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.serifHeader}>Salas de Lectura</Text>
                <Text style={styles.headerSub}>Debates en tiempo real por libro</Text>
              </View>
              <TouchableOpacity
                style={styles.primaryPillBtn}
                onPress={() => setShowCreateRoomModal(true)}
              >
                <Text style={styles.primaryPillBtnText}>+ Nueva Sala</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterBar}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {(
                  [
                    ['ALL', 'Todas'],
                    ['PUBLIC', 'Públicas'],
                    ['PRIVATE', 'Privadas'],
                  ] as const
                ).map(([key, label]) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.chip, roomFilter === key && styles.chipActive]}
                    onPress={() => setRoomFilter(key)}
                  >
                    <Text style={[styles.chipText, roomFilter === key && styles.chipTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {rooms
                .filter((r) =>
                  roomFilter === 'ALL'
                    ? true
                    : roomFilter === 'PRIVATE'
                    ? r.isPrivate
                    : !r.isPrivate
                )
                .map((room) => (
                  <TouchableOpacity
                    key={room.id}
                    style={[styles.card, styles.rowCard]}
                    onPress={() => {
                      setActiveRoom(room);
                      setScreen('RoomDetail');
                    }}
                  >
                    <Image source={{ uri: room.book.coverUrl }} style={styles.bookCoverMd} />
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <View style={styles.badgeRow}>
                        <View style={[styles.statusPill, { backgroundColor: colors.sageSoft }]}>
                          <Text style={[styles.statusPillText, { color: colors.sage }]}>
                            {room.isPrivate ? '🔒 Privada' : '● En vivo'} • {room.memberIds.length} lectores
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.bookTitle, { marginTop: 6 }]}>{room.name}</Text>
                      <Text style={styles.bookAuthor}>{room.book.title}</Text>
                      <Text style={styles.progressCaption}>{room.chapterProgress}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </>
        )}

        {/* DETALLE DE SALA */}
        {screen === 'RoomDetail' && activeRoom && (
          <>
            <View style={styles.topHeader}>
              <TouchableOpacity onPress={() => setScreen('Salas')}>
                <Text style={styles.backLink}>← Volver</Text>
              </TouchableOpacity>
              <Text style={styles.serifHeaderSm} numberOfLines={1}>
                {activeRoom.name}
              </Text>
              <View style={[styles.statusPill, { backgroundColor: colors.sageSoft }]}>
                <Text style={[styles.statusPillText, { color: colors.sage }]}>
                  {activeRoom.memberIds.length} lectores
                </Text>
              </View>
            </View>

            <View style={[styles.bookEmbedCard, { marginHorizontal: 16, marginTop: 12 }]}>
              <Image source={{ uri: activeRoom.book.coverUrl }} style={styles.bookThumbSm} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.bookTitle}>
                  {activeRoom.book.title} — {activeRoom.book.author}
                </Text>
                <Text style={styles.progressCaption}>{activeRoom.chapterProgress}</Text>
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {activeRoom.messages.map((m) => (
                <View key={m.id} style={styles.roomMsgCard}>
                  <View style={styles.postHeaderRow}>
                    <Image source={{ uri: m.userAvatar }} style={styles.avatarXs} />
                    <Text style={[styles.authorName, { marginLeft: 8 }]}>{m.userName}</Text>
                  </View>
                  <Text style={[styles.postContent, { marginTop: 6 }]}>{m.content}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.composerBar}>
              <TextInput
                style={styles.composerInput}
                value={roomInput}
                onChangeText={setRoomInput}
                placeholder="Comparte tu opinión sobre el libro..."
                placeholderTextColor={colors.placeholder}
              />
              <TouchableOpacity style={styles.sendCircleBtn} onPress={handleSendRoomMessage}>
                <Text style={{ color: colors.white, fontWeight: '700' }}>➤</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* CHAT DIRECTO E INVITACIONES */}
        {screen === 'Chat' && activeFriend && (
          <>
            <View style={styles.topHeader}>
              <TouchableOpacity onPress={() => setScreen('Amigos')}>
                <Text style={styles.backLink}>← Amigos</Text>
              </TouchableOpacity>
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.authorName}>{activeFriend.name}</Text>
                <Text style={styles.authorHandle}>@{activeFriend.username} • En línea</Text>
              </View>
              <TouchableOpacity
                style={styles.outlineTerracottaBtn}
                onPress={() => handleSendChat({ roomId: rooms[0]?.id || 1 })}
              >
                <Text style={styles.outlineTerracottaText}>+ Invitar Sala</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {chatMessages.map((msg) => {
                const isMine = msg.senderId === profile?.id;
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.chatBubble,
                      isMine ? styles.chatBubbleMine : styles.chatBubbleOther,
                    ]}
                  >
                    <Text style={[styles.chatText, isMine && { color: colors.white }]}>
                      {msg.content}
                    </Text>
                    {msg.roomInvite ? (
                      <TouchableOpacity
                        style={styles.inviteEmbed}
                        onPress={() => {
                          const target = rooms.find((r) => r.id === msg.roomInvite?.roomId);
                          if (target) {
                            setActiveRoom(target);
                            setScreen('RoomDetail');
                          }
                        }}
                      >
                        <Text style={styles.inviteEmbedTitle}>
                          📚 Sala: {msg.roomInvite.roomName}
                        </Text>
                        <Text style={styles.inviteEmbedBtn}>Unirse a la sala →</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.composerBar}>
              <TextInput
                style={styles.composerInput}
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Escribe un mensaje o recomendación..."
                placeholderTextColor={colors.placeholder}
              />
              <TouchableOpacity style={styles.sendCircleBtn} onPress={() => handleSendChat()}>
                <Text style={{ color: colors.white, fontWeight: '700' }}>➤</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* PERFIL CON GALERÍA DE FOTOS Y ESTANTERÍA */}
        {screen === 'Perfil' && profile && (
          <>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.serifHeader}>Mi Perfil</Text>
                <Text style={styles.headerSub}>Espacio Personal</Text>
              </View>
              <TouchableOpacity
                style={styles.logoutIconBtn}
                onPress={() => setShowLogoutConfirm(true)}
              >
                <Text style={styles.logoutIconText}>Salir ⎋</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              {/* Tarjeta de identidad */}
              <View style={[styles.card, { alignItems: 'center' }]}>
                <View style={styles.avatarRing}>
                  <Image
                    source={{ uri: profile.profilePhoto }}
                    style={styles.avatarLg}
                  />
                </View>
                <Text style={styles.profileName}>
                  {profile.name} {profile.lastName || ''}
                </Text>
                <Text style={styles.profileHandle}>@{profile.username}</Text>
                {profile.location ? (
                  <Text style={styles.mutedText}>📍 {profile.location}</Text>
                ) : null}
                {profile.bio ? (
                  <View style={styles.bioQuoteBox}>
                    <Text style={styles.bioQuoteText}>"{profile.bio}"</Text>
                  </View>
                ) : null}

                <TouchableOpacity style={styles.outlineTerracottaBtn} onPress={openEditProfile}>
                  <Text style={styles.outlineTerracottaText}>✎ Editar Perfil</Text>
                </TouchableOpacity>
              </View>

              {/* Métricas */}
              <View style={styles.statsRow}>
                <View style={[styles.card, styles.statCard]}>
                  <Text style={styles.statValue}>{profile.booksRead}</Text>
                  <Text style={styles.statLabel}>Libros Leídos</Text>
                </View>
                <View style={[styles.card, styles.statCard]}>
                  <Text style={styles.statValue}>{profile.pagesRead}</Text>
                  <Text style={styles.statLabel}>Páginas Leídas</Text>
                </View>
              </View>

              {/* GALERÍA DE FOTOS (CUADRÍCULA 3 COLUMNAS) */}
              <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
                <View style={styles.galleryHeaderBar}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.sectionTitle}>Galería de Fotos ▾</Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>
                        {profile.uploadedImages?.length || 0}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.outlineTerracottaBtn}
                    onPress={handleUploadFromProfile}
                  >
                    <Text style={styles.outlineTerracottaText}>☁ Subir archivo</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.photoGrid3}>
                  <TouchableOpacity style={styles.uploadTile} onPress={handleUploadFromProfile}>
                    <View style={styles.uploadTileInner}>
                      <Text style={{ fontSize: 22 }}>📷</Text>
                      <Text style={styles.uploadTileLabel}>Subir foto</Text>
                    </View>
                  </TouchableOpacity>

                  {(profile.uploadedImages || []).map((img) => (
                    <TouchableOpacity
                      key={img.id}
                      style={styles.gridTile}
                      onPress={() => setPreviewModalImage(img)}
                    >
                      <Image source={{ uri: img.imageUrl }} style={styles.gridTileImg} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Reto de lectura */}
              <View style={styles.card}>
                <View style={styles.postHeaderRow}>
                  <Text style={styles.sectionTitle}>🏆 Reto Anual de Lectura</Text>
                  <Text style={styles.authorName}>
                    {profile.booksRead} / {profile.readingChallengeGoal}
                  </Text>
                </View>
                <View style={[styles.progressTrack, { marginTop: 10 }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(
                          100,
                          Math.round(
                            (profile.booksRead / Math.max(1, profile.readingChallengeGoal)) * 100
                          )
                        )}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Estantería Personal */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>📚 Estantería Personal</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 12 }}
                >
                  {(profile.userBooks || []).map((ub) => (
                    <View key={ub.id} style={{ marginRight: 12, width: 74 }}>
                      <Image source={{ uri: ub.book.coverUrl }} style={styles.shelfBookCover} />
                      <Text style={styles.shelfBookCaption} numberOfLines={1}>
                        {ub.book.title}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>

              {/* Botón Cerrar Sesión */}
              <TouchableOpacity
                style={styles.dangerLogoutBtn}
                onPress={() => setShowLogoutConfirm(true)}
              >
                <Text style={styles.dangerLogoutText}>Cerrar Sesión</Text>
              </TouchableOpacity>
            </ScrollView>
          </>
        )}

        {/* EDITAR PERFIL */}
        {screen === 'EditProfile' && (
          <>
            <View style={styles.topHeader}>
              <TouchableOpacity onPress={() => setScreen('Perfil')}>
                <Text style={styles.backLink}>← Cancelar</Text>
              </TouchableOpacity>
              <Text style={styles.serifHeaderSm}>Editar Perfil</Text>
              <TouchableOpacity style={styles.primaryPillBtn} onPress={handleSaveProfile}>
                <Text style={styles.primaryPillBtnText}>Guardar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody}>
              <View style={styles.card}>
                <Text style={styles.inputLabel}>Nombre</Text>
                <TextInput style={styles.input} value={editName} onChangeText={setEditName} />

                <Text style={styles.inputLabel}>Ubicación</Text>
                <TextInput
                  style={styles.input}
                  value={editLocation}
                  onChangeText={setEditLocation}
                />

                <Text style={styles.inputLabel}>Biografía</Text>
                <TextInput
                  style={[styles.input, { minHeight: 70 }]}
                  multiline
                  value={editBio}
                  onChangeText={setEditBio}
                />

                <Text style={styles.inputLabel}>Meta de Reto Anual (libros)</Text>
                <TextInput
                  style={styles.input}
                  value={editGoal}
                  onChangeText={setEditGoal}
                  keyboardType="numeric"
                />

                <Text style={styles.inputLabel}>Géneros Favoritos (separados por coma)</Text>
                <TextInput
                  style={styles.input}
                  value={editGenres}
                  onChangeText={setEditGenres}
                />
              </View>
            </ScrollView>
          </>
        )}

        {/* BARRA DE NAVEGACIÓN INFERIOR */}
        {showBottomTabs && (
          <View style={styles.bottomNav}>
            {(
              [
                ['Muro', '🏠', 'Muro'],
                ['Libros', '📖', 'Libros'],
                ['Publicar', '+', ''],
                ['Amigos', '👥', 'Amigos'],
                ['Salas', '💬', 'Salas'],
                ['Perfil', '👤', 'Perfil'],
              ] as const
            ).map(([tabName, icon, label]) => {
              if (tabName === 'Publicar') {
                return (
                  <TouchableOpacity
                    key={tabName}
                    style={styles.fabPlusBtn}
                    onPress={() => setScreen('Publicar')}
                  >
                    <Text style={styles.fabPlusText}>+</Text>
                  </TouchableOpacity>
                );
              }
              const active = screen === tabName;
              return (
                <TouchableOpacity
                  key={tabName}
                  style={styles.navItem}
                  onPress={() => setScreen(tabName)}
                >
                  <Text style={{ fontSize: 17 }}>{icon}</Text>
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* MODAL VISOR DE IMAGEN DE PERFIL */}
        <Modal
          visible={Boolean(previewModalImage)}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewModalImage(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              {previewModalImage && (
                <>
                  <Image
                    source={{ uri: previewModalImage.imageUrl }}
                    style={{ width: '100%', height: 320, borderRadius: radius.md }}
                    resizeMode="cover"
                  />
                  {previewModalImage.content ? (
                    <Text style={[styles.postContent, { marginTop: 12 }]}>
                      {previewModalImage.content}
                    </Text>
                  ) : null}
                </>
              )}
              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 14 }]}
                onPress={() => setPreviewModalImage(null)}
              >
                <Text style={styles.primaryBtnText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* MODAL AÑADIR LIBRO */}
        <Modal visible={showAddBookModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.serifHeaderSm}>Añadir Libro a mi Biblioteca</Text>
              <Text style={styles.inputLabel}>Título del libro</Text>
              <TextInput
                style={styles.input}
                value={newBookTitle}
                onChangeText={setNewBookTitle}
                placeholder="Ej. El amor en los tiempos del cólera"
              />
              <Text style={styles.inputLabel}>Autor</Text>
              <TextInput
                style={styles.input}
                value={newBookAuthor}
                onChangeText={setNewBookAuthor}
                placeholder="Ej. Gabriel García Márquez"
              />
              <Text style={styles.inputLabel}>Páginas</Text>
              <TextInput
                style={styles.input}
                value={newBookPages}
                onChangeText={setNewBookPages}
                keyboardType="numeric"
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, styles.modalHalfBtn]}
                  onPress={() => setShowAddBookModal(false)}
                >
                  <Text style={styles.secondaryBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, styles.modalHalfBtn]}
                  onPress={handleAddBook}
                >
                  <Text style={styles.primaryBtnText}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* MODAL CREAR SALA */}
        <Modal visible={showCreateRoomModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.serifHeaderSm}>Crear Sala de Lectura</Text>
              <Text style={styles.inputLabel}>Nombre de la sala</Text>
              <TextInput
                style={styles.input}
                value={newRoomName}
                onChangeText={setNewRoomName}
                placeholder="Ej. Tertulia Rayuela"
              />
              <Text style={styles.inputLabel}>Libro asociado</Text>
              <TextInput
                style={styles.input}
                value={newRoomBook}
                onChangeText={setNewRoomBook}
                placeholder="Ej. Rayuela"
              />
              <TouchableOpacity
                style={[styles.chip, newRoomPrivate && styles.chipActive, { marginTop: 12 }]}
                onPress={() => setNewRoomPrivate(!newRoomPrivate)}
              >
                <Text style={[styles.chipText, newRoomPrivate && styles.chipTextActive]}>
                  {newRoomPrivate ? '🔒 Sala Privada (Solo invitación)' : '🌐 Sala Pública'}
                </Text>
              </TouchableOpacity>
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, styles.modalHalfBtn]}
                  onPress={() => setShowCreateRoomModal(false)}
                >
                  <Text style={styles.secondaryBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, styles.modalHalfBtn]}
                  onPress={handleCreateRoom}
                >
                  <Text style={styles.primaryBtnText}>Crear Sala</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* MODAL CONFIRMAR CERRAR SESIÓN */}
        <Modal visible={showLogoutConfirm} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.serifHeaderSm}>Cerrar Sesión</Text>
              <Text style={[styles.mutedText, { marginVertical: 12, textAlign: 'center' }]}>
                ¿Estás seguro de que deseas salir de tu cuenta de AmigoLector?
              </Text>
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, styles.modalHalfBtn]}
                  onPress={() => setShowLogoutConfirm(false)}
                >
                  <Text style={styles.secondaryBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, styles.modalHalfBtn, { backgroundColor: colors.danger }]}
                  onPress={handleConfirmLogout}
                >
                  <Text style={styles.primaryBtnText}>Salir</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? colors.surfaceSecondary : colors.background,
    alignItems: 'center',
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 540 : '100%',
    backgroundColor: colors.background,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: colors.border,
  },
  centerBox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  serifHeader: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  serifHeaderSm: {
    fontSize: 18,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  headerSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authScroll: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  authLogoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  authLogoIcon: {
    fontSize: 28,
  },
  authBrandTitle: {
    fontSize: 28,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  authBrandSub: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 20,
    marginTop: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    height: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  modalHalfBtn: {
    flex: 1,
    marginTop: 0,
    height: 44,
  },
  dividerLabel: {
    textAlign: 'center',
    color: colors.muted,
    fontSize: 12,
    marginVertical: 12,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: 10,
    borderRadius: radius.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  headerPillBtn: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  headerPillBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  primaryPillBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  primaryPillBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 12,
  },
  outlineTerracottaBtn: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  outlineTerracottaText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  postHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarXs: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceSecondary,
  },
  avatarSm: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceSecondary,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: colors.primary,
    marginBottom: 10,
  },
  avatarLg: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: colors.surfaceSecondary,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  authorHandle: {
    fontSize: 12,
    color: colors.muted,
  },
  postContent: {
    fontSize: 14,
    color: colors.inkSoft,
    lineHeight: 20,
    marginTop: 10,
  },
  bookEmbedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 10,
    marginTop: 10,
  },
  bookThumbSm: {
    width: 48,
    height: 70,
    borderRadius: 6,
  },
  bookCoverMd: {
    width: 64,
    height: 94,
    borderRadius: 8,
    backgroundColor: colors.surfaceSecondary,
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  bookAuthor: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  starsText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
    marginTop: 4,
  },
  postHeroImage: {
    width: '100%',
    height: 260,
    borderRadius: radius.md,
    marginTop: 10,
    backgroundColor: colors.surfaceSecondary,
  },
  filterBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.ink,
  },
  chip: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSecondary,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  progressTrack: {
    height: 7,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  progressCaption: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  profileHandle: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  bioQuoteBox: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginVertical: 10,
  },
  bioQuoteText: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.inkSoft,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  galleryHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  countBadge: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    marginLeft: 8,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  photoGrid3: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.background,
  },
  uploadTile: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 2,
  },
  uploadTileInner: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadTileLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 4,
  },
  gridTile: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 2,
  },
  gridTileSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  gridTileImg: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.surfaceSecondary,
  },
  shelfBookCover: {
    width: 68,
    height: 100,
    borderRadius: 6,
  },
  shelfBookCaption: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 4,
  },
  logoutIconBtn: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  logoutIconText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  dangerLogoutBtn: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  dangerLogoutText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  createPostPreview: {
    width: '100%',
    height: 280,
    borderRadius: radius.md,
    marginBottom: 12,
  },
  tagPill: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginRight: 8,
  },
  tagPillText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backLink: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  roomMsgCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 10,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  composerInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.ink,
    marginRight: 8,
  },
  sendCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatBubble: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: radius.md,
    marginBottom: 10,
  },
  chatBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  chatText: {
    fontSize: 14,
    color: colors.ink,
  },
  inviteEmbed: {
    marginTop: 8,
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: radius.sm,
  },
  inviteEmbedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  inviteEmbedBtn: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sage,
    marginTop: 4,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  navItem: {
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  navLabel: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  fabPlusBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabPlusText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mutedText: {
    fontSize: 12,
    color: colors.muted,
  },
});
