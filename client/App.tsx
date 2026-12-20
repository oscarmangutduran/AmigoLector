import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Linking,
  AppState,
  RefreshControl,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from './src/theme/theme';
import { Icon } from './src/components/Icon';
import { SplashAnimation } from './src/components/SplashAnimation';
import { DownloadStoreButton } from './src/components/DownloadStoreButton';
import { ChatAudioPlayer } from './src/components/ChatAudioPlayer';
import { ChatAudioPickerModal } from './src/components/ChatAudioPickerModal';
import { WebCameraModal } from './src/components/WebCameraModal';
import {
  ChatFilePayload,
  openOrDownloadAttachment,
  pickDocumentFile,
  pickImageFromCamera,
  pickImageFromGallery,
  pickMultipleImagesFromGallery,
} from './src/services/chatMedia';
import {
  API_ORIGIN,
  api,
  getGoogleAuthStartUrl,
  getToken,
  hydrateToken,
  isAuthError,
  setToken,
} from './src/services/api';

const PWA_SESSION_KEY = 'amigolector_pwa_mode';

function detectStandalonePwa(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    const nav = window.navigator as any;
    const ua = String(nav?.userAgent || '');
    const matchesMode = (mode: string) =>
      Boolean(window.matchMedia && window.matchMedia(`(display-mode: ${mode})`).matches);
    const params = new URLSearchParams(window.location.search || '');
    const isIosDevice =
      /iPhone|iPad|iPod/i.test(ua) || (nav?.platform === 'MacIntel' && Number(nav?.maxTouchPoints || 0) > 1);
    const isIosStandaloneUa =
      isIosDevice &&
      /AppleWebKit/i.test(ua) &&
      !/Safari|CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp|Line|Twitter/i.test(ua);

    const detected =
      Boolean((window as any).__AMIGOLECTOR_IS_PWA__) ||
      nav?.standalone === true ||
      matchesMode('standalone') ||
      matchesMode('fullscreen') ||
      matchesMode('minimal-ui') ||
      matchesMode('window-controls-overlay') ||
      (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) ||
      params.get('source') === 'pwa' ||
      window.sessionStorage.getItem(PWA_SESSION_KEY) === '1' ||
      isIosStandaloneUa;

    if (detected) {
      (window as any).__AMIGOLECTOR_IS_PWA__ = true;
      window.sessionStorage.setItem(PWA_SESSION_KEY, '1');
      if (typeof document !== 'undefined') {
        document.documentElement.classList.add('amigolector-pwa');
      }
    }
    return detected;
  } catch {
    return false;
  }
}

const APP_LOGO_IMAGE = require('./assets/logo.png');
import {
  searchOpenLibrary,
  OpenLibraryBookResult,
  categorizeGenreFromSubjects,
} from './src/services/openLibrary';
import {
  UserProfile,
  ActivityPost,
  UserBook,
  ReadingStatus,
  FriendUser,
  PendingFriendRequest,
  ReadingRoom,
  RoomJoinRequest,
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

const SCREEN_TO_PATH: Record<ScreenName, string> = {
  Login: '/login',
  Register: '/registro',
  Muro: '/muro',
  Libros: '/libros',
  Publicar: '/publicar',
  Amigos: '/amigos',
  Chat: '/chat',
  Salas: '/salas',
  RoomDetail: '/sala',
  Perfil: '/perfil',
  EditProfile: '/editar-perfil',
};

const PATH_TO_SCREEN: Record<string, ScreenName> = Object.entries(SCREEN_TO_PATH).reduce(
  (acc, [scr, p]) => {
    acc[p] = scr as ScreenName;
    return acc;
  },
  {} as Record<string, ScreenName>
);

function getScreenFromCurrentUrl(): ScreenName | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    return PATH_TO_SCREEN[cleanPath] || null;
  }
  return null;
}

const navigationLinking = {
  prefixes: ['http://localhost:8081', 'http://localhost:8082', 'http://localhost:19006', 'amigolector://'],
  config: {
    screens: {
      Login: 'login',
      Register: 'registro',
      Muro: 'muro',
      Libros: 'libros',
      Publicar: 'publicar',
      Amigos: 'amigos',
      Chat: 'chat',
      Salas: 'salas',
      RoomDetail: 'sala',
      Perfil: 'perfil',
      EditProfile: 'editar-perfil',
    },
  },
};

const MEMBER_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
];

function notifyCrossTabSync(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('amigolector_sync');
      ch.postMessage({ type: 'SYNC_NOW', ts: Date.now() });
      ch.close();
    }
    if (window.localStorage) {
      window.localStorage.setItem('amigolector_sync_ping', String(Date.now()));
    }
  } catch {
    // ignore
  }
}

function pickWebImageFile(onResult: (dataUrl: string, fileName?: string) => void) {
  pickImageFromGallery()
    .then((picked) => {
      if (picked?.dataUrl) {
        onResult(picked.dataUrl, picked.name);
      }
    })
    .catch(() => {});
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const safeAreaStyle =
    Platform.OS === 'web'
      ? undefined
      : {
          paddingTop:
            Platform.OS === 'android'
              ? Math.max(insets.top, RNStatusBar.currentHeight || 0)
              : insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        };

  const [screen, setScreen] = useState<ScreenName>('Login');
  const [loading, setLoading] = useState(true);
  const [bootReady, setBootReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Auth form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'EMAIL' | 'CODE'>('EMAIL');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [forgotStatusMsg, setForgotStatusMsg] = useState<string | null>(null);
  const [forgotErrorMsg, setForgotErrorMsg] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // App data states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [feed, setFeed] = useState<ActivityPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<number[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<number[]>([]);
  const [books, setBooks] = useState<UserBook[]>([]);
  const [bookFilter, setBookFilter] = useState<'ALL' | ReadingStatus>('ALL');
  const [bookSearch, setBookSearch] = useState('');
  const [appliedBookSearch, setAppliedBookSearch] = useState('');
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingFriendRequest[]>([]);
  const [, setDiscoverUsers] = useState<FriendUser[]>([]);
  const [friendTab, setFriendTab] = useState<'FRIENDS' | 'REQUESTS'>('FRIENDS');
  const [friendSearch, setFriendSearch] = useState('');
  const [appliedFriendSearch, setAppliedFriendSearch] = useState('');
  const [friendActionMsg, setFriendActionMsg] = useState<string | null>(null);
  const [friendActionError, setFriendActionError] = useState<string | null>(null);
  const [sendingFriendReq, setSendingFriendReq] = useState(false);
  const friendSearchInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const [recommendTargetFriend, setRecommendTargetFriend] = useState<FriendUser | null>(null);
  const [rooms, setRooms] = useState<ReadingRoom[]>([]);
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');
  const [roomSearch, setRoomSearch] = useState('');
  const [appliedRoomSearch, setAppliedRoomSearch] = useState('');
  const [adminRoomJoinRequests, setAdminRoomJoinRequests] = useState<RoomJoinRequest[]>([]);
  const [roomActionError, setRoomActionError] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<ReadingRoom | null>(null);
  const [roomInput, setRoomInput] = useState('');
  const [activeFriend, setActiveFriend] = useState<FriendUser | null>(null);
  const [chatMessages, setChatMessages] = useState<DirectMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatViewMode, setChatViewMode] = useState<'LIST' | 'CONVERSATION'>('LIST');
  const [chatListSearch, setChatListSearch] = useState('');
  const [appliedChatListSearch, setAppliedChatListSearch] = useState('');
  const [showAttachTray, setShowAttachTray] = useState(false);
  const [showAudioPickerModal, setShowAudioPickerModal] = useState(false);
  const [showRoomInviteModal, setShowRoomInviteModal] = useState(false);
  const [webCameraTarget, setWebCameraTarget] = useState<'PUBLISH' | 'CHAT' | 'EDIT_POST' | null>(null);
  const [editingPost, setEditingPost] = useState<{
    id: number;
    content: string;
    imageUrl?: string | null;
  } | null>(null);
  const [editPostContent, setEditPostContent] = useState('');
  const [editPostImage, setEditPostImage] = useState<string | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [editPostError, setEditPostError] = useState<string | null>(null);
  const [postToDelete, setPostToDelete] = useState<{ id: number; content?: string } | null>(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [deletePostError, setDeletePostError] = useState<string | null>(null);
  const [chatAttachError, setChatAttachError] = useState<string | null>(null);
  const [sendingAttachment, setSendingAttachment] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);
  const [unreadByFriend, setUnreadByFriend] = useState<Record<number, number>>({});
  const [lastMessageByFriend, setLastMessageByFriend] = useState<
    Record<number, { content: string; createdAt: string }>
  >({});

  // Create Post states (solo fotos del dispositivo del usuario)
  const [postCaption, setPostCaption] = useState('');
  const [selectedPostImg, setSelectedPostImg] = useState<string | null>(null);
  const [galleryList, setGalleryList] = useState<string[]>([]);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishingPost, setPublishingPost] = useState(false);

  // Modals
  const [previewModalImage, setPreviewModalImage] = useState<UploadedImage | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);
  const [showIosDownloadModal, setShowIosDownloadModal] = useState(false);
  const [isStandalonePwa, setIsStandalonePwa] = useState<boolean>(() => detectStandalonePwa());
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<any>(null);
  const [pwaLinkCopied, setPwaLinkCopied] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookGenre, setNewBookGenre] = useState('');
  const [newBookPages, setNewBookPages] = useState('320');
  const [newBookCover, setNewBookCover] = useState('');
  const [newBookStatus, setNewBookStatus] = useState<ReadingStatus>('READING');
  const [olSearchQuery, setOlSearchQuery] = useState('');
  const [olResults, setOlResults] = useState<OpenLibraryBookResult[]>([]);
  const [olLoading, setOlLoading] = useState(false);
  const [showOlDropdown, setShowOlDropdown] = useState(false);
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomBook, setNewRoomBook] = useState('');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<ReadingRoom | null>(null);
  const [deletingRoom, setDeletingRoom] = useState(false);
  const [deleteRoomError, setDeleteRoomError] = useState<string | null>(null);
  const [editingRoom, setEditingRoom] = useState<ReadingRoom | null>(null);
  const [editRoomName, setEditRoomName] = useState('');
  const [editRoomBook, setEditRoomBook] = useState('');
  const [editRoomAuthor, setEditRoomAuthor] = useState('');
  const [editRoomChapter, setEditRoomChapter] = useState('');
  const [editRoomDescription, setEditRoomDescription] = useState('');
  const [editRoomPrivate, setEditRoomPrivate] = useState(false);
  const [savingRoom, setSavingRoom] = useState(false);
  const [editRoomError, setEditRoomError] = useState<string | null>(null);

  // Edit profile states
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editGoal, setEditGoal] = useState(24);
  const [editGenreList, setEditGenreList] = useState<string[]>([
    'Novela',
    'Realismo Mágico',
    'Ciencia Ficción',
  ]);
  const [newGenreInput, setNewGenreInput] = useState('');
  const [showAddGenre, setShowAddGenre] = useState(false);

  const syncInFlightRef = useRef(false);
  const pendingResyncRef = useRef(false);
  const syncSeqRef = useRef(0);
  const latestAppliedSyncSeqRef = useRef(0);
  const screenRef = useRef<ScreenName>(screen);
  const activeFriendRef = useRef<FriendUser | null>(activeFriend);
  const activeRoomRef = useRef<ReadingRoom | null>(activeRoom);
  const chatViewModeRef = useRef<'LIST' | 'CONVERSATION'>(chatViewMode);

  screenRef.current = screen;
  activeFriendRef.current = activeFriend;
  activeRoomRef.current = activeRoom;
  chatViewModeRef.current = chatViewMode;

  const clearLegacyLocalBookCache = (uid?: number) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('amigolector_book_statuses');
        window.localStorage.removeItem('amigolector_custom_books');
        if (uid) {
          window.localStorage.removeItem(`amigolector_book_statuses_${uid}`);
          window.localStorage.removeItem(`amigolector_custom_books_${uid}`);
        }
      } catch {
        // ignore
      }
    }
  };

  const loadAllData = useCallback(async (opts?: { rethrow?: boolean; silent?: boolean }): Promise<boolean> => {
    if (syncInFlightRef.current) {
      if (opts?.silent) {
        pendingResyncRef.current = true;
        return true;
      }
    }
    const seq = ++syncSeqRef.current;
    syncInFlightRef.current = true;
    try {
      const currentFriend = activeFriendRef.current;
      const shouldSyncActiveChat =
        screenRef.current === 'Chat' &&
        chatViewModeRef.current === 'CONVERSATION' &&
        Boolean(currentFriend?.id);
      const chatFriendId = shouldSyncActiveChat && currentFriend ? currentFriend.id : null;

      let prof: any;
      let feedData: any[];
      let booksData: any[];
      let friendsData: { friends: FriendUser[]; pendingRequests: PendingFriendRequest[]; discover: FriendUser[] };
      let roomsData: any[];
      let roomJoinRequestsData: RoomJoinRequest[] = [];
      let unreadData: {
        unreadChatsCount: number;
        unreadByFriend: Record<number, number>;
        lastMessageByFriend: Record<number, { content: string; createdAt: string }>;
      };
      let activeChatMsgs: DirectMessage[] | null = null;
      let syncedAtIso: string = new Date().toISOString();

      try {
        // Snapshot atómico único desde PostgreSQL para garantizar contenido idéntico en Web, PWA y APK
        const snap = await api.getSync(chatFriendId);
        prof = snap.profile;
        feedData = snap.feed || [];
        booksData = snap.books || [];
        friendsData = {
          friends: snap.friends || [],
          pendingRequests: snap.pendingRequests || [],
          discover: snap.discover || [],
        };
        roomsData = snap.rooms || [];
        roomJoinRequestsData = snap.roomJoinRequests || [];
        unreadData = {
          unreadChatsCount: snap.unreadChatsCount || 0,
          unreadByFriend: snap.unreadByFriend || {},
          lastMessageByFriend: snap.lastMessageByFriend || {},
        };
        activeChatMsgs = snap.activeChatMessages;
        syncedAtIso = snap.syncedAt || syncedAtIso;
      } catch (syncErr: any) {
        if (isAuthError(syncErr) || syncErr?.status !== 404) {
          throw syncErr;
        }
        // Fallback temporal solo si el backend todavía está desplegando /api/sync
        const [p, f, b, fr, r, u, c] = await Promise.all([
          api.getProfile(),
          api.getFeed(),
          api.getBooks(),
          api.getFriends(),
          api.getRooms(),
          api.getChatUnread().catch(() => ({
            unreadChatsCount: 0,
            unreadByFriend: {},
            lastMessageByFriend: {},
          })),
          chatFriendId ? api.getChat(chatFriendId).catch(() => null) : Promise.resolve(null),
        ]);
        prof = p;
        feedData = f || [];
        booksData = b || [];
        friendsData = fr || { friends: [], pendingRequests: [], discover: [] };
        roomsData = r || [];
        unreadData = u;
        activeChatMsgs = c;
      }

      // Descartar respuestas atrasadas si ya se aplicó una sincronización más reciente
      if (seq < latestAppliedSyncSeqRef.current) {
        return true;
      }
      latestAppliedSyncSeqRef.current = seq;

      clearLegacyLocalBookCache(prof?.id);

      const serverBooks = (booksData as UserBook[]).map((ub) => {
        const normalizedGenre = categorizeGenreFromSubjects(
          [ub.book.genre || ''],
          ub.book.title,
          ub.book.author
        );
        return { ...ub, book: { ...ub.book, genre: normalizedGenre } };
      });

      const syncedProfile = prof
        ? {
            ...prof,
            userBooks: serverBooks,
          }
        : prof;

      const syncedFeed = (feedData || []) as ActivityPost[];
      const syncedRooms = (roomsData || []) as ReadingRoom[];
      const serverFriends: FriendUser[] = friendsData.friends || [];
      const serverDiscover: FriendUser[] = friendsData.discover || [];

      setProfile(syncedProfile);
      setFeed(syncedFeed);
      setLikedPostIds(syncedFeed.filter((p) => p.likedByMe).map((p) => p.id));
      setSavedPostIds(syncedFeed.filter((p) => p.savedByMe).map((p) => p.id));
      setBooks(serverBooks);
      setFriends(serverFriends);
      setPendingRequests(friendsData.pendingRequests || []);
      setDiscoverUsers(serverDiscover);
      setRooms(syncedRooms);
      setAdminRoomJoinRequests(roomJoinRequestsData);
      setUnreadChatsCount(unreadData.unreadChatsCount || 0);
      setUnreadByFriend(unreadData.unreadByFriend || {});
      setLastMessageByFriend(unreadData.lastMessageByFriend || {});
      setLastSyncedAt(syncedAtIso);

      // Mantener sincronizada la sala abierta si hay nuevos mensajes o cambios hechos desde otro dispositivo
      const openRoom = activeRoomRef.current;
      if (openRoom) {
        const updatedOpenRoom = syncedRooms.find((r) => r.id === openRoom.id) || null;
        if (updatedOpenRoom) {
          setActiveRoom(updatedOpenRoom);
        } else {
          setActiveRoom(null);
          if (screenRef.current === 'RoomDetail') {
            setScreen('Salas');
          }
        }
      }

      // Mantener sincronizado el chat abierto en tiempo real (100% desde PostgreSQL)
      if (Array.isArray(activeChatMsgs) && currentFriend) {
        setChatMessages(activeChatMsgs);
      }

      if (serverFriends.length > 0) {
        const firstFriend = serverFriends[0];
        setActiveFriend((prev) => {
          if (!prev) return firstFriend;
          return serverFriends.find((f) => f.id === prev.id) || firstFriend;
        });
      } else {
        setActiveFriend(null);
        setChatMessages([]);
      }
      return true;
    } catch (e: any) {
      if (isAuthError(e)) {
        setToken(null);
        setProfile(null);
        setScreen('Login');
        if (opts?.rethrow) throw e;
        return false;
      }
      if (opts?.rethrow) throw e;
      if (!opts?.silent) {
        console.warn(e?.message || e);
      }
      return false;
    } finally {
      syncInFlightRef.current = false;
      if (pendingResyncRef.current) {
        pendingResyncRef.current = false;
        setTimeout(() => {
          loadAllData({ silent: true });
        }, 50);
      }
    }
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadAllData();
    } finally {
      setRefreshing(false);
    }
  }, [loadAllData]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'AmigoLector';
      if (!document.getElementById('amigolector-no-outline')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'amigolector-no-outline';
        styleEl.textContent =
          'input, textarea, input:focus, textarea:focus, input:focus-visible, textarea:focus-visible { outline: none !important; box-shadow: none !important; }';
        document.head.appendChild(styleEl);
      }
      const faviconAsset = require('./assets/favicon.png');
      const faviconHref =
        typeof faviconAsset === 'string'
          ? faviconAsset
          : faviconAsset?.uri || faviconAsset?.default || './assets/favicon.png';
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.type = 'image/png';
      link.href = `${faviconHref}${String(faviconHref).includes('?') ? '&' : '?'}v=3`;
      const targetPath = SCREEN_TO_PATH[screen] || '/muro';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ screen }, '', targetPath);
      }
    }
  }, [screen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const refreshPwaMode = () => {
      if (detectStandalonePwa()) {
        setIsStandalonePwa(true);
      }
    };
    refreshPwaMode();

    // Registrar y actualizar Service Worker para experiencia PWA completa en Apple/Web
    if ('serviceWorker' in window.navigator) {
      window.navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }

    const onBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredPwaPrompt(null);
      try {
        (window as any).__AMIGOLECTOR_IS_PWA__ = true;
        window.sessionStorage.setItem(PWA_SESSION_KEY, '1');
        document.documentElement.classList.add('amigolector-pwa');
      } catch {}
      setIsStandalonePwa(true);
    };

    const mediaQueries = [
      '(display-mode: standalone)',
      '(display-mode: fullscreen)',
      '(display-mode: minimal-ui)',
      '(display-mode: window-controls-overlay)',
    ]
      .map((q) => (window.matchMedia ? window.matchMedia(q) : null))
      .filter((mq): mq is MediaQueryList => Boolean(mq));

    mediaQueries.forEach((mq) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', refreshPwaMode);
      } else if (typeof (mq as any).addListener === 'function') {
        (mq as any).addListener(refreshPwaMode);
      }
    });

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('pageshow', refreshPwaMode);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', refreshPwaMode);
    }

    return () => {
      mediaQueries.forEach((mq) => {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', refreshPwaMode);
        } else if (typeof (mq as any).removeListener === 'function') {
          (mq as any).removeListener(refreshPwaMode);
        }
      });
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('pageshow', refreshPwaMode);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', refreshPwaMode);
      }
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPopState = () => {
      const fromUrl = getScreenFromCurrentUrl();
      if (fromUrl) {
        setScreen(fromUrl);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Habilita arrastrar con el ratón (click + drag) tanto horizontal como verticalmente en web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    let activeEl: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    let dragged = false;

    const findScrollableParent = (node: HTMLElement | null): HTMLElement | null => {
      let cur = node;
      while (cur && cur !== document.body) {
        const style = window.getComputedStyle(cur);
        const canX =
          (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
          cur.scrollWidth > cur.clientWidth;
        const canY =
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          cur.scrollHeight > cur.clientHeight;
        if (canX || canY) return cur;
        cur = cur.parentElement;
      }
      return null;
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      const scroller = findScrollableParent(target);
      if (!scroller) return;
      activeEl = scroller;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = scroller.scrollLeft;
      startScrollTop = scroller.scrollTop;
      dragged = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!activeEl) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragged = true;
      }
      if (dragged) {
        e.preventDefault();
        activeEl.scrollLeft = startScrollLeft - dx;
        activeEl.scrollTop = startScrollTop - dy;
      }
    };

    const onMouseUp = () => {
      activeEl = null;
    };

    const onClickCapture = (e: MouseEvent) => {
      if (dragged) {
        e.stopPropagation();
        e.preventDefault();
        dragged = false;
      }
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('click', onClickCapture, true);

    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  const parseGoogleAuthFragment = useCallback((rawUrlOrHash: string): { token?: string; error?: string } => {
    const hashIndex = rawUrlOrHash.indexOf('#');
    const fragment = hashIndex >= 0 ? rawUrlOrHash.slice(hashIndex + 1) : rawUrlOrHash;
    if (!fragment || (!fragment.includes('google_token=') && !fragment.includes('google_error='))) {
      return {};
    }
    const params = new URLSearchParams(fragment);
    return {
      token: params.get('google_token') || undefined,
      error: params.get('google_error') || undefined,
    };
  }, []);

  const completeGoogleTokenLogin = useCallback(
    async (googleToken: string) => {
      try {
        setErrorMsg(null);
        setAuthSuccessMsg(null);
        setLoading(true);
        setGoogleLoading(true);
        setToken(googleToken);
        await loadAllData({ rethrow: true });
        setScreen('Muro');
      } catch (e: any) {
        setToken(null);
        setErrorMsg(e.message || 'Error al cargar la sesión de Google');
        setScreen('Login');
      } finally {
        setLoading(false);
        setGoogleLoading(false);
      }
    },
    [loadAllData]
  );

  useEffect(() => {
    const init = async () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.removeItem('amigolector_remember_creds');
          const savedEmail = window.localStorage.getItem('amigolector_remember_email');
          if (savedEmail) {
            setEmail(savedEmail);
            setRememberMe(true);
          }
        } catch {
          // ignore corrupted storage
        }
      }
      try {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
          const { token: googleToken, error: googleError } = parseGoogleAuthFragment(window.location.hash);
          if (googleToken) {
            window.history.replaceState(null, '', '/muro');
            await completeGoogleTokenLogin(googleToken);
            return;
          }
          if (googleError) {
            window.history.replaceState(null, '', '/login');
            setErrorMsg(googleError);
            setScreen('Login');
            return;
          }
        }

        const tok = await hydrateToken();
        const urlScreen = getScreenFromCurrentUrl();
        if (!tok) {
          setScreen(urlScreen === 'Register' ? 'Register' : 'Login');
          return;
        }
        const loaded = await loadAllData();
        if (!loaded) {
          setToken(null);
          setProfile(null);
          setScreen(urlScreen === 'Register' ? 'Register' : 'Login');
          return;
        }
        setScreen(urlScreen && urlScreen !== 'Login' && urlScreen !== 'Register' ? urlScreen : 'Muro');
      } catch {
        setToken(null);
        setProfile(null);
        setScreen('Login');
      } finally {
        setLoading(false);
        setBootReady(true);
      }
    };
    init();
  }, [loadAllData, parseGoogleAuthFragment, completeGoogleTokenLogin]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const handleDeepLink = (url?: string | null) => {
      if (!url) return;
      const { token: googleToken, error: googleError } = parseGoogleAuthFragment(url);
      if (googleToken) {
        completeGoogleTokenLogin(googleToken);
      } else if (googleError) {
        setGoogleLoading(false);
        setErrorMsg(googleError);
      }
    };
    Linking.getInitialURL().then(handleDeepLink).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => handleDeepLink(event.url));
    return () => sub.remove();
  }, [parseGoogleAuthFragment, completeGoogleTokenLogin]);

  useEffect(() => {
    if (!profile) return;
    // Sincronización periódica completa entre Web, PWA y APK (perfil, muro, libros, amigos, salas y chat activo)
    const timer = setInterval(() => {
      loadAllData({ silent: true });
    }, 3000);

    // Sincronización inmediata al volver a primer plano en Android/iOS APK
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        loadAllData({ silent: true });
      }
    });

    // Sincronización inmediata al volver a la pestaña en Web y entre pestañas
    let cleanupWeb: (() => void) | undefined;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const onVisibility = () => {
        if (document.visibilityState === 'visible') {
          loadAllData({ silent: true });
        }
      };
      const onFocus = () => {
        loadAllData({ silent: true });
      };
      const onOnline = () => {
        loadAllData({ silent: true });
      };
      const onStorage = (ev: StorageEvent) => {
        if (ev.key === 'userToken') {
          if (!ev.newValue) {
            setToken(null);
            setProfile(null);
            setScreen('Login');
          } else {
            loadAllData({ silent: true });
          }
        } else if (ev.key === 'amigolector_sync_ping') {
          loadAllData({ silent: true });
        }
      };
      let bc: BroadcastChannel | null = null;
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          bc = new BroadcastChannel('amigolector_sync');
          bc.onmessage = () => {
            loadAllData({ silent: true });
          };
        }
      } catch {
        bc = null;
      }
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('focus', onFocus);
      window.addEventListener('online', onOnline);
      window.addEventListener('storage', onStorage);
      cleanupWeb = () => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('focus', onFocus);
        window.removeEventListener('online', onOnline);
        window.removeEventListener('storage', onStorage);
        if (bc) {
          try {
            bc.close();
          } catch {}
        }
      };
    }

    return () => {
      clearInterval(timer);
      appStateSub.remove();
      if (cleanupWeb) cleanupWeb();
    };
  }, [profile?.id, loadAllData]);

  useEffect(() => {
    if (!profile) return;
    if (['Muro', 'Libros', 'Amigos', 'Chat', 'Salas', 'Perfil', 'RoomDetail'].includes(screen)) {
      loadAllData({ silent: true });
    }
  }, [screen, profile?.id, loadAllData]);

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Introduce el correo electrónico con el que te registraste');
      return;
    }
    if (!password) {
      setErrorMsg('Introduce tu contraseña');
      return;
    }
    if (loading) return;

    try {
      setErrorMsg(null);
      setAuthSuccessMsg(null);
      setLoading(true);
      const res = await api.login(cleanEmail, password);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('amigolector_remember_creds');
        if (rememberMe) {
          window.localStorage.setItem('amigolector_remember_email', cleanEmail);
        } else {
          window.localStorage.removeItem('amigolector_remember_email');
        }
      }
      setToken(res.token);
      await loadAllData({ rethrow: true });
      setScreen('Muro');
    } catch (e: any) {
      setErrorMsg(e.message || 'Este correo no está registrado o las credenciales son incorrectas');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const cleanName = regName.trim();
    const cleanUsername = regUsername.replace(/^@/, '').trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setErrorMsg('Introduce tu nombre completo');
      return;
    }
    if (cleanUsername.length < 2) {
      setErrorMsg('El nombre de usuario debe tener al menos 2 caracteres');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Introduce un correo electrónico válido');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('La contraseña debe tener al menos 4 caracteres');
      return;
    }
    try {
      setErrorMsg(null);
      setAuthSuccessMsg(null);
      setLoading(true);
      const res = await api.register(cleanName, cleanUsername, cleanEmail, password);
      setToken(res.token);
      await loadAllData({ rethrow: true });
      setScreen('Muro');
    } catch (e: any) {
      setErrorMsg(e.message || 'No se pudo completar el registro');
    } finally {
      setLoading(false);
    }
  };

  const handleSendForgotCode = async () => {
    const targetEmail = forgotEmail.trim();
    if (!targetEmail) {
      setForgotErrorMsg('Introduce tu correo electrónico');
      return;
    }
    try {
      setForgotErrorMsg(null);
      setForgotStatusMsg(null);
      setForgotLoading(true);
      const res = await api.forgotPassword(targetEmail);
      setForgotStatusMsg(
        res.message || `Hemos enviado un correo de recuperación a ${targetEmail}`
      );
      setForgotStep('CODE');
    } catch (e: any) {
      setForgotErrorMsg(e.message || 'No se pudo enviar el correo de recuperación');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPasswordSubmit = async () => {
    if (!resetCodeInput.trim() || newResetPassword.length < 4) {
      setForgotErrorMsg('Introduce el código y una nueva contraseña (mín. 4 caracteres)');
      return;
    }
    try {
      setForgotErrorMsg(null);
      setForgotLoading(true);
      await api.resetPassword(forgotEmail.trim(), resetCodeInput.trim(), newResetPassword);
      setShowForgotModal(false);
      setForgotStep('EMAIL');
      setResetCodeInput('');
      setNewResetPassword('');
      setEmail(forgotEmail.trim());
      setAuthSuccessMsg('Contraseña actualizada. Ya puedes iniciar sesión con tu nueva contraseña.');
    } catch (e: any) {
      setForgotErrorMsg(e.message || 'Código inválido o expirado');
    } finally {
      setForgotLoading(false);
    }
  };

  const loadGoogleIdentityScript = useCallback((): Promise<any> => {
    return new Promise((resolve, reject) => {
      if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
        reject(new Error('Google Identity Services solo está disponible en web'));
        return;
      }
      const win = window as any;
      if (win.google?.accounts?.oauth2) {
        resolve(win.google);
        return;
      }
      const existing = document.getElementById('google-gsi-client') as HTMLScriptElement | null;
      if (existing) {
        existing.addEventListener('load', () => resolve((window as any).google));
        existing.addEventListener('error', () =>
          reject(new Error('No se pudo cargar el script de Google Sign-In'))
        );
        return;
      }
      const script = document.createElement('script');
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if ((window as any).google?.accounts?.oauth2) {
          resolve((window as any).google);
        } else {
          reject(new Error('Google Identity Services no se inicializó correctamente'));
        }
      };
      script.onerror = () =>
        reject(new Error('No se pudo conectar con accounts.google.com. Verifica tu conexión.'));
      document.head.appendChild(script);
    });
  }, []);

  const handleGoogleLogin = async () => {
    if (googleLoading) return;
    setErrorMsg(null);
    setAuthSuccessMsg(null);
    setGoogleLoading(true);

    let status: {
      configured: boolean;
      codeFlowConfigured: boolean;
      clientId: string | null;
      redirectUri: string;
    };
    try {
      status = await api.getGoogleAuthStatus();
      if (!status.configured || !status.clientId) {
        setGoogleLoading(false);
        setErrorMsg(
          `Google OAuth no está configurado en el servidor. Añade GOOGLE_CLIENT_ID en serve/.env.`
        );
        return;
      }
    } catch (e: any) {
      setGoogleLoading(false);
      setErrorMsg(e.message || 'No se pudo comprobar la configuración de Google OAuth.');
      return;
    }

    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      if (!status.codeFlowConfigured) {
        setGoogleLoading(false);
        setErrorMsg(
          'Para iniciar sesión con Google desde móvil también necesitas añadir GOOGLE_CLIENT_SECRET en serve/.env.'
        );
        return;
      }
      try {
        const mobileUrl = getGoogleAuthStartUrl('', 'mobile', 'amigolector://auth/google');
        await Linking.openURL(mobileUrl);
      } catch {
        setErrorMsg('No se pudo abrir el navegador para iniciar sesión con Google.');
        setGoogleLoading(false);
      }
      return;
    }

    // Si solo está configurado GOOGLE_CLIENT_ID (sin Client Secret), usamos Google Identity Services en Web
    if (!status.codeFlowConfigured) {
      try {
        const googleObj = await loadGoogleIdentityScript();
        const tokenClient = googleObj.accounts.oauth2.initTokenClient({
          client_id: status.clientId,
          scope: 'openid email profile',
          callback: async (tokenResponse: { access_token?: string; error?: string; error_description?: string }) => {
            if (tokenResponse?.error || !tokenResponse?.access_token) {
              setGoogleLoading(false);
              setErrorMsg(
                tokenResponse?.error === 'access_denied'
                  ? 'Inicio de sesión con Google cancelado por el usuario.'
                  : tokenResponse?.error_description || 'No se recibió autorización de Google.'
              );
              return;
            }
            try {
              const res = await api.googleAuth({ accessToken: tokenResponse.access_token });
              await completeGoogleTokenLogin(res.token);
            } catch (err: any) {
              setGoogleLoading(false);
              setErrorMsg(err?.message || 'Error al verificar tu cuenta de Google en el servidor.');
            }
          },
          error_callback: (err: { type?: string; message?: string }) => {
            setGoogleLoading(false);
            if (err?.type === 'popup_closed') {
              return;
            }
            setErrorMsg(
              err?.type === 'popup_failed_to_open'
                ? 'El navegador bloqueó la ventana emergente de Google. Permite los popups para este sitio.'
                : err?.message || 'No se pudo iniciar sesión con Google.'
            );
          },
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
      } catch (e: any) {
        setGoogleLoading(false);
        setErrorMsg(e?.message || 'No se pudo iniciar Google Identity Services.');
      }
      return;
    }

    const authUrl = getGoogleAuthStartUrl(window.location.origin, 'popup');
    const width = 500;
    const height = 620;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

    const popup = window.open(
      authUrl,
      'amigolector-google-auth',
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no`
    );

    if (!popup) {
      // Si el navegador bloquea popups, continuamos automáticamente con redirección completa
      window.location.href = getGoogleAuthStartUrl(window.location.origin, 'redirect');
      return;
    }

    let focusResetTimer: number | null = null;
    let safetyTimer: number | null = null;
    let finished = false;

    const cleanup = () => {
      finished = true;
      window.removeEventListener('message', onMessage);
      window.removeEventListener('focus', onWindowFocus);
      if (focusResetTimer !== null) {
        window.clearTimeout(focusResetTimer);
        focusResetTimer = null;
      }
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    };

    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== API_ORIGIN) return;
      const payload = event.data;
      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'AMIGOLECTOR_GOOGLE_AUTH_SUCCESS' && payload.token) {
        cleanup();
        await completeGoogleTokenLogin(payload.token);
      } else if (payload.type === 'AMIGOLECTOR_GOOGLE_AUTH_ERROR') {
        cleanup();
        setGoogleLoading(false);
        setErrorMsg(payload.error || 'No se pudo iniciar sesión con Google');
      }
    };

    // Sin consultar popup.closed (bloqueado por COOP en accounts.google.com):
    // si el usuario vuelve a la ventana principal sin completar el login, liberamos el estado de carga.
    const onWindowFocus = () => {
      if (finished) return;
      if (focusResetTimer !== null) window.clearTimeout(focusResetTimer);
      focusResetTimer = window.setTimeout(() => {
        if (!finished) {
          cleanup();
          setGoogleLoading(false);
        }
      }, 1200);
    };

    safetyTimer = window.setTimeout(() => {
      if (!finished) {
        cleanup();
        setGoogleLoading(false);
      }
    }, 3 * 60 * 1000);

    window.addEventListener('message', onMessage);
    window.addEventListener('focus', onWindowFocus);
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    setToken(null);
    setProfile(null);
    setScreen('Login');
  };

  const handleConfirmDeleteAccount = async () => {
    if (deletingAccount) return;
    try {
      setDeletingAccount(true);
      setDeleteAccountError(null);
      await api.deleteAccount();
      setShowDeleteAccountConfirm(false);
      setToken(null);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.removeItem('amigolector_remember_email');
          window.localStorage.removeItem('amigolector_remember_creds');
        } catch {
          // ignore
        }
      }
      setProfile(null);
      setFeed([]);
      setBooks([]);
      setFriends([]);
      setPendingRequests([]);
      setDiscoverUsers([]);
      setRooms([]);
      setActiveRoom(null);
      setActiveFriend(null);
      setChatMessages([]);
      setEmail('');
      setPassword('');
      setRememberMe(false);
      setErrorMsg(null);
      setAuthSuccessMsg('Tu cuenta ha sido dada de baja correctamente.');
      setScreen('Login');
    } catch (e: any) {
      setDeleteAccountError(e?.message || 'No se pudo dar de baja la cuenta. Inténtalo de nuevo.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleUploadFromProfile = () => {
    pickWebImageFile(async (dataUrl) => {
      try {
        await api.createPost({
          content: 'Rincón de lectura #LecturaActual',
          imageUrl: dataUrl,
        });
        await loadAllData();
      } catch (e) {
        console.error(e);
      }
    });
  };

  const handlePickPublishGallery = async () => {
    try {
      setPublishError(null);
      const picked = await pickMultipleImagesFromGallery();
      if (picked.length === 0) return;
      const uris = picked.map((item) => item.dataUrl);
      setGalleryList((prev) => [...uris, ...prev.filter((u) => !uris.includes(u))]);
      setSelectedPostImg(uris[0]);
    } catch (e: any) {
      setPublishError(e?.message || 'No se pudo acceder a la galería del dispositivo.');
    }
  };

  const handlePickPublishCamera = async () => {
    setPublishError(null);
    if (Platform.OS === 'web') {
      setWebCameraTarget('PUBLISH');
      return;
    }
    try {
      const photo = await pickImageFromCamera();
      if (!photo?.dataUrl) return;
      setGalleryList((prev) => [photo.dataUrl, ...prev.filter((u) => u !== photo.dataUrl)]);
      setSelectedPostImg(photo.dataUrl);
    } catch (e: any) {
      setPublishError(e?.message || 'No se pudo abrir la cámara del dispositivo.');
    }
  };

  const handlePublishPost = async () => {
    if (publishingPost) return;
    if (!postCaption.trim() && !selectedPostImg) {
      setPublishError('Selecciona una foto de tu dispositivo o escribe un pensamiento para publicar.');
      return;
    }
    try {
      setPublishError(null);
      setPublishingPost(true);
      await api.createPost({
        content: postCaption.trim(),
        imageUrl: selectedPostImg,
      });
      setPostCaption('');
      setSelectedPostImg(null);
      notifyCrossTabSync();
      await loadAllData();
      setScreen('Muro');
    } catch (e: any) {
      setPublishError(e?.message || 'No se pudo publicar. Inténtalo de nuevo.');
    } finally {
      setPublishingPost(false);
    }
  };

  const openEditPost = (post: { id: number; content?: string; imageUrl?: string | null }) => {
    setEditPostError(null);
    setEditPostContent(post.content || '');
    setEditPostImage(post.imageUrl || null);
    setEditingPost({
      id: post.id,
      content: post.content || '',
      imageUrl: post.imageUrl || null,
    });
  };

  const handlePickEditPostGallery = async () => {
    try {
      setEditPostError(null);
      const photo = await pickImageFromGallery();
      if (photo?.dataUrl) {
        setEditPostImage(photo.dataUrl);
      }
    } catch (e: any) {
      setEditPostError(e?.message || 'No se pudo abrir la galería.');
    }
  };

  const handlePickEditPostCamera = async () => {
    setEditPostError(null);
    if (Platform.OS === 'web') {
      setWebCameraTarget('EDIT_POST');
      return;
    }
    try {
      const photo = await pickImageFromCamera();
      if (photo?.dataUrl) {
        setEditPostImage(photo.dataUrl);
      }
    } catch (e: any) {
      setEditPostError(e?.message || 'No se pudo abrir la cámara.');
    }
  };

  const handleSaveEditPost = async () => {
    if (!editingPost || savingPost) return;
    const cleanContent = editPostContent.trim();
    if (!cleanContent && !editPostImage) {
      setEditPostError('La publicación debe tener texto o una imagen.');
      return;
    }
    try {
      setSavingPost(true);
      setEditPostError(null);
      const updated = await api.updatePost(editingPost.id, {
        content: cleanContent,
        imageUrl: editPostImage,
      });
      setFeed((prev) =>
        prev.map((p) =>
          p.id === editingPost.id
            ? {
                ...p,
                content: updated?.content ?? cleanContent,
                imageUrl: updated?.imageUrl !== undefined ? updated.imageUrl : editPostImage,
              }
            : p
        )
      );
      setEditingPost(null);
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch (e: any) {
      setEditPostError(e?.message || 'No se pudo guardar la publicación.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!postToDelete || deletingPost) return;
    try {
      setDeletingPost(true);
      setDeletePostError(null);
      await api.deletePost(postToDelete.id);
      const deletedId = postToDelete.id;
      setFeed((prev) => prev.filter((p) => p.id !== deletedId));
      setPostToDelete(null);
      if (previewModalImage?.id === deletedId) {
        setPreviewModalImage(null);
      }
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch (e: any) {
      setDeletePostError(e?.message || 'No se pudo eliminar la publicación.');
    } finally {
      setDeletingPost(false);
    }
  };

  const handleSearchOpenLibrary = async (q?: string) => {
    try {
      setOlLoading(true);
      setShowOlDropdown(true);
      const found = await searchOpenLibrary(q ?? olSearchQuery, 8);
      setOlResults(found);
      if (found.length > 0) {
        setNewBookTitle(found[0].title);
        setNewBookAuthor(found[0].author);
        setNewBookGenre(found[0].subject || found[0].genre);
        setNewBookPages(String(found[0].pages));
        setNewBookCover(found[0].coverUrl);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOlLoading(false);
    }
  };

  const handleAddBook = async () => {
    let title = newBookTitle.trim();
    let author = newBookAuthor.trim();
    let genre = newBookGenre.trim() || 'Ficción Literaria';
    let pages = Number(newBookPages) || 320;
    let coverUrl =
      newBookCover || 'https://covers.openlibrary.org/b/id/10521270-M.jpg';

    if ((!title || !author) && olSearchQuery.trim()) {
      const matches = await searchOpenLibrary(olSearchQuery.trim(), 1);
      if (matches.length > 0) {
        title = title || matches[0].title;
        author = author || matches[0].author;
        genre = matches[0].genre || genre;
        pages = matches[0].pages || pages;
        coverUrl = matches[0].coverUrl || coverUrl;
      } else {
        title = title || olSearchQuery.trim();
        author = author || 'Autor Open Library';
      }
    }

    if (!title) return;
    if (!author) author = 'Autor Open Library';

    const initialProgress =
      newBookStatus === 'COMPLETED'
        ? 100
        : newBookStatus === 'READING'
          ? 45
          : newBookStatus === 'ABANDONED'
            ? 34
            : 0;

    const optimisticId = Date.now();
    const optimisticUserBook: UserBook = {
      id: optimisticId,
      userId: profile?.id || 1,
      bookId: optimisticId,
      status: newBookStatus,
      progress: initialProgress,
      rating: newBookStatus === 'COMPLETED' ? 5 : 0,
      book: {
        id: optimisticId,
        title,
        author,
        genre,
        pages,
        coverUrl,
      },
    };

    setBooks((prev) => [optimisticUserBook, ...prev]);

    try {
      await api.addBook({
        title,
        author,
        genre,
        pages,
        coverUrl,
        status: newBookStatus,
        progress: initialProgress,
      });
      notifyCrossTabSync();
    } catch (e: any) {
      setErrorMsg(e?.message || 'No se pudo guardar el libro en el servidor');
    }

    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookGenre('');
    setNewBookCover('');
    setOlSearchQuery('');
    setShowOlDropdown(false);
    setNewBookStatus('READING');
    setShowAddBookModal(false);
    await loadAllData();
  };

  const handleSetBookStatus = async (ub: UserBook, nextStatus: ReadingStatus) => {
    const nextProgress =
      nextStatus === 'COMPLETED'
        ? 100
        : nextStatus === 'READING'
          ? ub.progress > 0 && ub.progress < 100
            ? ub.progress
            : 68
          : nextStatus === 'ABANDONED'
            ? ub.progress > 0 && ub.progress < 100
              ? ub.progress
              : 34
            : 0;

    setBooks((prev) =>
      prev.map((item) =>
        item.id === ub.id ? { ...item, status: nextStatus, progress: nextProgress } : item
      )
    );

    try {
      await api.updateBook(ub.id, { status: nextStatus, progress: nextProgress });
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch {
      await loadAllData({ silent: true });
    }
  };

  const handleCycleBookStatus = async (ub: UserBook) => {
    const order: ReadingStatus[] = ['READING', 'WANT_TO_READ', 'COMPLETED', 'ABANDONED'];
    const nextStatus = order[(order.indexOf(ub.status) + 1) % order.length];
    await handleSetBookStatus(ub, nextStatus);
  };

  const handleDeleteBook = async (ub: UserBook) => {
    setBooks((prev) => prev.filter((item) => item.id !== ub.id));
    try {
      await api.deleteBook(ub.id);
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch {
      await loadAllData({ silent: true });
    }
  };

  const handleToggleLikePost = async (postId: number) => {
    setLikedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
    if (postId >= 1000000) return;
    try {
      const res = await api.togglePostLike(postId);
      setLikedPostIds((prev) =>
        res.likedByMe
          ? prev.includes(postId)
            ? prev
            : [...prev, postId]
          : prev.filter((id) => id !== postId)
      );
      setFeed((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likes: res.likes, likedByMe: res.likedByMe } : p))
      );
    } catch {
      // ignore
    }
  };

  const handleToggleSavePost = async (postId: number) => {
    setSavedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
    if (postId >= 1000000) return;
    try {
      const res = await api.togglePostSave(postId);
      setSavedPostIds((prev) =>
        res.savedByMe
          ? prev.includes(postId)
            ? prev
            : [...prev, postId]
          : prev.filter((id) => id !== postId)
      );
      setFeed((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, savedByMe: res.savedByMe } : p))
      );
    } catch {
      // ignore
    }
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim() || !newRoomBook.trim()) return;
    const roomName = newRoomName.trim();
    const bookTitle = newRoomBook.trim();
    const isPriv = newRoomPrivate;

    const optimisticRoom: ReadingRoom = {
      id: Date.now(),
      name: roomName,
      description: isPriv
        ? 'Sala privada con acceso mediante aceptación del administrador.'
        : 'Debate literario abierto para toda la comunidad.',
      isPrivate: isPriv,
      chapterProgress: 'Lectura en curso • Capítulo 1',
      book: {
        id: Date.now(),
        title: bookTitle,
        author: 'Autor',
        genre: 'Novela / Ficción',
        pages: 320,
        coverUrl: 'https://covers.openlibrary.org/b/id/8259443-M.jpg',
      },
      creatorId: profile?.id || 1,
      memberIds: [profile?.id || 1],
      messages: [],
    };

    setRooms((prev) => [optimisticRoom, ...prev]);
    setNewRoomName('');
    setNewRoomBook('');
    setNewRoomPrivate(false);
    setShowCreateRoomModal(false);

    try {
      setRoomActionError(null);
      await api.createRoom({
        name: roomName,
        bookTitle,
        isPrivate: isPriv,
      });
      notifyCrossTabSync();
      await loadAllData();
    } catch (e: any) {
      setRooms((prev) => prev.filter((r) => r.id !== optimisticRoom.id));
      setRoomActionError(e?.message || 'No se pudo crear la sala en el servidor.');
    }
  };

  const handleJoinRoom = async (room: ReadingRoom) => {
    try {
      setRoomActionError(null);
      const res = await api.joinRoom(room.id);
      const updatedRoom: ReadingRoom = res.room || room;
      setRooms((prev) => prev.map((item) => (item.id === updatedRoom.id ? updatedRoom : item)));
      notifyCrossTabSync();
      if (res.status === 'MEMBER') {
        setActiveRoom(updatedRoom);
        setScreen('RoomDetail');
      }
      await loadAllData({ silent: true });
    } catch (e: any) {
      setRoomActionError(e?.message || 'No se pudo completar la acción en la sala.');
    }
  };

  const handleRespondRoomJoinRequest = async (req: RoomJoinRequest, accept: boolean) => {
    try {
      setRoomActionError(null);
      const updatedRoom: ReadingRoom = await api.respondRoomJoinRequest(
        req.roomId,
        req.userId,
        accept
      );
      setRooms((prev) => prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)));
      setAdminRoomJoinRequests((prev) => prev.filter((item) => item.id !== req.id));
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch (e: any) {
      setRoomActionError(e?.message || 'No se pudo procesar la solicitud de acceso.');
    }
  };

  const openEditRoom = (room: ReadingRoom) => {
    setEditRoomError(null);
    setEditRoomName(room.name || '');
    setEditRoomBook(room.book?.title || '');
    setEditRoomAuthor(room.book?.author || '');
    setEditRoomChapter(room.chapterProgress || 'Lectura en curso • Capítulo 1');
    setEditRoomDescription(room.description || '');
    setEditRoomPrivate(Boolean(room.isPrivate));
    setEditingRoom(room);
  };

  const handleSaveEditRoom = async () => {
    if (!editingRoom || savingRoom) return;
    const cleanName = editRoomName.trim();
    const cleanBook = editRoomBook.trim();
    const cleanAuthor = editRoomAuthor.trim();
    const cleanChapter = editRoomChapter.trim();
    if (!cleanName || !cleanBook) {
      setEditRoomError('El nombre de la sala y el libro asociado son obligatorios.');
      return;
    }
    try {
      setSavingRoom(true);
      setEditRoomError(null);
      const updated: ReadingRoom = await api.updateRoom(editingRoom.id, {
        name: cleanName,
        bookTitle: cleanBook,
        bookAuthor: cleanAuthor || 'Autor',
        chapterProgress: cleanChapter || 'Lectura en curso • Capítulo 1',
        description: editRoomDescription.trim(),
        isPrivate: editRoomPrivate,
      });
      setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (activeRoom?.id === updated.id) {
        setActiveRoom(updated);
      }
      setEditingRoom(null);
      await loadAllData();
    } catch (e: any) {
      setEditRoomError(e?.message || 'No se pudo actualizar la sala');
    } finally {
      setSavingRoom(false);
    }
  };

  const handleConfirmDeleteRoom = async () => {
    if (!roomToDelete || deletingRoom) return;
    if (profile && roomToDelete.creatorId !== profile.id) {
      setDeleteRoomError('Solo el creador puede eliminar esta sala.');
      return;
    }
    const targetId = roomToDelete.id;
    try {
      setDeletingRoom(true);
      setDeleteRoomError(null);
      await api.deleteRoom(targetId);
      setRooms((prev) => prev.filter((r) => r.id !== targetId));
      setAdminRoomJoinRequests((prev) => prev.filter((req) => req.roomId !== targetId));
      if (activeRoom?.id === targetId) {
        setActiveRoom(null);
        setScreen('Salas');
      }
      setRoomToDelete(null);
      await loadAllData();
    } catch (e: any) {
      setDeleteRoomError(e?.message || 'No se pudo eliminar la sala');
    } finally {
      setDeletingRoom(false);
    }
  };

  const handleAddFriendByUsernameQuery = async () => {
    const rawQuery = friendSearch.trim();
    if (!rawQuery || sendingFriendReq) return;
    try {
      setSendingFriendReq(true);
      setFriendActionMsg(null);
      setFriendActionError(null);
      const res = await api.sendFriendRequest({ identifier: rawQuery });
      setFriendSearch('');
      setFriendActionMsg(res?.message || 'Solicitud de amistad enviada');
      await loadAllData({ silent: true });
    } catch (e: any) {
      setFriendActionError(
        e?.message || 'No se encontró ningún usuario registrado con ese @usuario o correo'
      );
    } finally {
      setSendingFriendReq(false);
    }
  };

  const handleRemoveFriend = async (friendId: number) => {
    const removed = friends.find((f) => f.id === friendId);
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    setFeed((prev) => prev.filter((p) => p.userId !== friendId));
    if (removed) {
      setDiscoverUsers((prev) => [removed, ...prev]);
    }
    try {
      await api.removeFriend(friendId);
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch {
      await loadAllData({ silent: true });
    }
  };

  const handleRecommendBookToFriend = async (book: UserBook['book']) => {
    if (!recommendTargetFriend) return;
    const target = recommendTargetFriend;
    setRecommendTargetFriend(null);
    try {
      await api.sendChat(target.id, {
        content: `📚 Te recomiendo leer "${book.title}" de ${book.author} (${book.genre || 'Novela'
          })`,
        bookId: book.id,
      });
    } catch {
      // ignore
    }
    await openChatWith(target);
  };

  const openChatWith = async (friend: FriendUser) => {
    setActiveFriend(friend);
    setChatViewMode('CONVERSATION');
    setShowAttachTray(false);
    setUnreadByFriend((prev) => {
      if (!prev[friend.id]) return prev;
      const next = { ...prev };
      delete next[friend.id];
      setUnreadChatsCount(Object.keys(next).length);
      return next;
    });
    try {
      const msgs = await api.getChat(friend.id);
      setChatMessages(msgs || []);
    } catch {
      setChatMessages([]);
    }
    setScreen('Chat');
  };

  const handleSendChat = async (extra?: {
    roomId?: number;
    bookId?: number;
    imageUrl?: string;
    fileAttachment?: ChatFilePayload;
  }) => {
    if (!activeFriend) return;
    if (!chatInput.trim() && !extra) return;

    const isAudio =
      extra?.fileAttachment?.kind === 'audio' ||
      Boolean(extra?.fileAttachment?.mimeType?.startsWith('audio/')) ||
      Boolean(extra?.fileAttachment?.dataUrl?.startsWith('data:audio/'));

    const textContent =
      chatInput.trim() ||
      (extra?.imageUrl
        ? '📷 Foto adjunta'
        : extra?.fileAttachment
          ? isAudio
            ? `🎧 Audio: ${extra.fileAttachment.name}`
            : `📄 Documento: ${extra.fileAttachment.name}`
          : '');

    try {
      setChatAttachError(null);
      setSendingAttachment(true);
      await api.sendChat(activeFriend.id, {
        content: textContent,
        roomId: extra?.roomId,
        bookId: extra?.bookId,
        imageUrl: extra?.imageUrl,
        fileAttachment: extra?.fileAttachment,
      });
      setChatInput('');
      setShowAttachTray(false);
      const msgs = await api.getChat(activeFriend.id);
      setChatMessages(msgs || []);
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch (e: any) {
      setChatAttachError(
        e?.message || 'No se pudo enviar el mensaje. Comprueba tu conexión e inténtalo de nuevo.'
      );
      setShowAttachTray(false);
    } finally {
      setSendingAttachment(false);
    }
  };

  const handleChatAttachDocument = async () => {
    try {
      setChatAttachError(null);
      const doc = await pickDocumentFile();
      if (!doc) return;
      setShowAttachTray(false);
      await handleSendChat({ fileAttachment: doc });
    } catch (e: any) {
      setChatAttachError(e?.message || 'No se pudo adjuntar el documento.');
    }
  };

  const handleChatAttachCamera = async () => {
    setChatAttachError(null);
    if (Platform.OS === 'web') {
      setShowAttachTray(false);
      setWebCameraTarget('CHAT');
      return;
    }
    try {
      const photo = await pickImageFromCamera();
      if (!photo) return;
      setShowAttachTray(false);
      await handleSendChat({ imageUrl: photo.dataUrl });
    } catch (e: any) {
      setChatAttachError(e?.message || 'No se pudo abrir la cámara.');
    }
  };

  const handleChatAttachGallery = async () => {
    try {
      setChatAttachError(null);
      const photo = await pickImageFromGallery();
      if (!photo) return;
      setShowAttachTray(false);
      await handleSendChat({ imageUrl: photo.dataUrl });
    } catch (e: any) {
      setChatAttachError(e?.message || 'No se pudo abrir la galería.');
    }
  };

  const handleAddRecommendedBook = async (rec: {
    bookTitle: string;
    bookAuthor: string;
    coverUrl: string;
  }) => {
    try {
      await api.addBook({
        title: rec.bookTitle,
        author: rec.bookAuthor,
        genre: 'Ficción Literaria',
        pages: 250,
        coverUrl: rec.coverUrl,
        status: 'WANT_TO_READ',
        progress: 0,
      });
      await loadAllData({ silent: true });
      setScreen('Libros');
    } catch {
      // ignore
    }
  };

  const handleSendRoomMessage = async () => {
    if (!activeRoom || !roomInput.trim()) return;
    try {
      const updated = await api.postRoomMessage(activeRoom.id, roomInput.trim());
      if (updated) {
        setActiveRoom(updated);
      }
      setRoomInput('');
      notifyCrossTabSync();
      await loadAllData({ silent: true });
    } catch (e: any) {
      setRoomActionError(e?.message || 'No se pudo enviar el mensaje a la sala.');
    }
  };

  const openEditProfile = () => {
    if (!profile) return;
    const trimmedName = (profile.name || '').trim();
    const trimmedLast = (profile.lastName || '').trim();
    const fullName =
      trimmedLast && !trimmedName.toLowerCase().endsWith(trimmedLast.toLowerCase())
        ? `${trimmedName} ${trimmedLast}`.trim()
        : trimmedName;
    setEditName(fullName);
    setEditLocation(profile.location || 'Madrid, España');
    setEditBio(profile.bio || '');
    setEditGoal(profile.readingChallengeGoal || 24);
    setEditGenreList(
      profile.favoriteGenres?.length
        ? profile.favoriteGenres
        : ['Novela', 'Realismo Mágico', 'Ciencia Ficción']
    );
    setScreen('EditProfile');
  };

  const handleSaveProfile = async () => {
    const cleanName = editName.trim();
    if (!cleanName) return;
    try {
      await api.updateProfile({
        name: cleanName,
        lastName: null,
        location: editLocation.trim(),
        bio: editBio.trim(),
        readingChallengeGoal: editGoal,
        favoriteGenres: editGenreList,
      });
      notifyCrossTabSync();
      await loadAllData();
      setScreen('Perfil');
    } catch (e: any) {
      setErrorMsg(e?.message || 'No se pudo guardar el perfil.');
    }
  };

  if (loading && !showSplash) {
    return (
      <View style={[styles.outerShell, safeAreaStyle]}>
        <StatusBar style="dark" />
        <View style={[styles.mobileFrame, styles.centerBox]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.mutedText}>Cargando AmigoLector...</Text>
        </View>
      </View>
    );
  }

  const showBottomTabs = ['Muro', 'Libros', 'Amigos', 'Chat', 'Salas', 'Perfil'].includes(screen);

  return (
    <NavigationContainer
      linking={navigationLinking}
      documentTitle={{ formatter: () => 'AmigoLector' }}
    >
      <View style={[styles.outerShell, safeAreaStyle]}>
        <StatusBar style="dark" />
          <View style={styles.mobileFrame}>
            <View style={{ flex: 1, minHeight: 0 }}>
              {/* 01_LOGIN */}
            {screen === 'Login' && (
              <ScrollView contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.loginBookLogoWrap}>
                  <Image source={APP_LOGO_IMAGE} style={styles.loginBookLogoImg} resizeMode="contain" />
                </View>
                <Text style={styles.authBrandTitle}>AmigoLector</Text>
                <Text style={styles.authBrandSub}>Tu comunidad de lectura</Text>

                <View style={styles.authCard}>
                  {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}
                  {authSuccessMsg ? (
                    <Text
                      style={[
                        styles.errorBanner,
                        { backgroundColor: colors.sageSoft, color: colors.sage, marginBottom: 8 },
                      ]}
                    >
                      {authSuccessMsg}
                    </Text>
                  ) : null}

                  <Text style={styles.authFieldLabel}>Correo electrónico</Text>
                  <TextInput
                    style={styles.authInput}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    placeholder="correo@ejemplo.com"
                    placeholderTextColor={colors.placeholder}
                    returnKeyType="next"
                  />

                  <Text style={styles.authFieldLabel}>Contraseña</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      style={[styles.authInput, { flex: 1, borderWidth: 0 }]}
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      secureTextEntry={!showPassword}
                      placeholder="••••••••"
                      placeholderTextColor={colors.placeholder}
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Icon name={showPassword ? 'eye' : 'eye-off'} size={18} color={colors.muted} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.loginOptionsRow}>
                    <TouchableOpacity
                      style={styles.rememberRow}
                      onPress={() => setRememberMe(!rememberMe)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.rememberCheckbox,
                          rememberMe && styles.rememberCheckboxActive,
                        ]}
                      >
                        {rememberMe ? <Icon name="check" size={12} color={colors.white} /> : null}
                      </View>
                      <Text style={styles.rememberText}>Recordar correo</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setForgotEmail(email.includes('@') ? email : '');
                        setForgotStep('EMAIL');
                        setForgotErrorMsg(null);
                        setForgotStatusMsg(null);
                        setShowForgotModal(true);
                      }}
                    >
                      <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.authPrimaryPillBtn, loading && { opacity: 0.7 }]}
                    onPress={handleLogin}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color={colors.white} size="small" />
                    ) : (
                      <Text style={styles.authPrimaryPillText}>Iniciar Sesión</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerLabel}>o continúa con</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TouchableOpacity
                    style={[styles.googlePillBtn, googleLoading && { opacity: 0.7 }]}
                    onPress={handleGoogleLogin}
                    disabled={googleLoading}
                  >
                    {googleLoading ? (
                      <ActivityIndicator size="small" color={colors.ink} />
                    ) : (
                      <Icon name="google" size={18} />
                    )}
                    <Text style={styles.googlePillText}>
                      {googleLoading ? 'Conectando con Google...' : 'Continuar con Google'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setErrorMsg(null);
                    setScreen('Register');
                  }}
                  style={{ marginTop: 22 }}
                >
                  <Text style={styles.bottomSwitchText}>
                    ¿No tienes cuenta? <Text style={styles.bottomSwitchBold}>Crear cuenta nueva</Text>
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* 09_REGISTRO */}
            {screen === 'Register' && (
              <ScrollView contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false}>
                <View style={{ width: '100%', alignItems: 'flex-start', marginBottom: 8 }}>
                  <TouchableOpacity
                    style={styles.squareBackBtn}
                    onPress={() => setScreen('Login')}
                  >
                    <Icon name="arrow-left" size={18} color={colors.ink} />
                  </TouchableOpacity>
                </View>

                <View style={styles.loginBookLogoWrap}>
                  <Image source={APP_LOGO_IMAGE} style={styles.registerBookLogoImg} resizeMode="contain" />
                </View>
                <Text style={styles.authBrandTitle}>Crear Cuenta</Text>
                <Text style={styles.authBrandSub}>Únete a la comunidad de lectores</Text>

                <View style={styles.authCard}>
                  {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}
                  {authSuccessMsg ? (
                    <Text
                      style={[
                        styles.errorBanner,
                        { backgroundColor: colors.sageSoft, color: colors.sage, marginBottom: 8 },
                      ]}
                    >
                      {authSuccessMsg}
                    </Text>
                  ) : null}

                  <Text style={styles.authFieldLabel}>Nombre completo</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={regName}
                    onChangeText={setRegName}
                    placeholder="Nombre completo"
                    placeholderTextColor={colors.placeholder}
                  />

                  <Text style={styles.authFieldLabel}>@usuario</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={regUsername}
                    onChangeText={setRegUsername}
                    placeholder="@usuario"
                    placeholderTextColor={colors.placeholder}
                  />

                  <Text style={styles.authFieldLabel}>Correo electrónico</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    placeholder="Correo electrónico"
                    placeholderTextColor={colors.placeholder}
                  />

                  <Text style={styles.authFieldLabel}>Contraseña</Text>
                  <View style={[styles.passwordInputWrap, { backgroundColor: colors.surface }]}>
                    <TextInput
                      style={[styles.authInputWhite, { flex: 1, borderWidth: 0 }]}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      placeholder="Contraseña"
                      placeholderTextColor={colors.placeholder}
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Icon name={showPassword ? 'eye' : 'eye-off'} size={18} color={colors.muted} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.authPrimaryPillBtn, { borderRadius: 12 }]}
                    onPress={handleRegister}
                  >
                    <Text style={styles.authPrimaryPillText}>Registrarme</Text>
                  </TouchableOpacity>

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerLabel}>o regístrate con</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.googlePillBtn,
                      { borderRadius: 12 },
                      googleLoading && { opacity: 0.7 },
                    ]}
                    onPress={handleGoogleLogin}
                    disabled={googleLoading}
                  >
                    {googleLoading ? (
                      <ActivityIndicator size="small" color={colors.ink} />
                    ) : (
                      <Icon name="google" size={18} />
                    )}
                    <Text style={styles.googlePillText}>
                      {googleLoading ? 'Conectando con Google...' : 'Continuar con Google'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setErrorMsg(null);
                    setScreen('Login');
                  }}
                  style={{ marginTop: 18 }}
                >
                  <Text style={styles.bottomSwitchText}>
                    ¿Ya tienes cuenta?{' '}
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>Inicia sesión</Text>
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* 02_MURO */}
            {screen === 'Muro' && (
              <>
                <View style={styles.editorialTopWrap}>
                  <View style={styles.muroTopIconsRow}>
                    <TouchableOpacity
                      style={styles.iconHitBox}
                      onPress={() => setScreen('Libros')}
                    >
                      <Icon name="search" size={22} color={colors.ink} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconHitBox}
                      onPress={() => {
                        if (pendingRequests.length > 0) {
                          setFriendTab('REQUESTS');
                          setScreen('Amigos');
                        } else if (unreadChatsCount > 0) {
                          setChatViewMode('LIST');
                          setScreen('Chat');
                        } else {
                          setScreen('Amigos');
                        }
                      }}
                    >
                      <Icon name="bell" size={22} color={colors.ink} />
                      {pendingRequests.length + unreadChatsCount + adminRoomJoinRequests.length > 0 && (
                        <View style={styles.bellCountBadge}>
                          <Text style={styles.bellCountBadgeText}>
                            {pendingRequests.length + unreadChatsCount + adminRoomJoinRequests.length > 99
                              ? '99+'
                              : pendingRequests.length + unreadChatsCount + adminRoomJoinRequests.length}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.displaySerifTitle}>Muro</Text>
                </View>

                <ScrollView
                  contentContainerStyle={styles.scrollBody}
                  showsVerticalScrollIndicator={false}
                  refreshControl={
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={handleManualRefresh}
                      tintColor={colors.primary}
                    />
                  }
                >
                  {feed.length === 0 && (
                    <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                      <Text style={styles.mutedText}>
                        Tu muro está vacío. Agrega amigos o comparte tu primera lectura.
                      </Text>
                    </View>
                  )}
                  {feed.map((post) => {
                    const isLiked = likedPostIds.includes(post.id);
                    const isSaved = savedPostIds.includes(post.id);
                    return (
                      <View key={post.id} style={styles.feedCard}>
                        <View style={styles.feedAuthorRow}>
                          <Image
                            source={{
                              uri:
                                post.user.profilePhoto ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(post.user.name)}`,
                            }}
                            style={styles.avatarMd}
                          />
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.feedAuthorName}>{post.user.name}</Text>
                            <Text style={styles.feedAuthorSub}>
                              {post.type === 'ROOM_JOINED'
                                ? 'Entró en una sala de lectura'
                                : post.type === 'BOOK_COMPLETED'
                                  ? 'Ha terminado de leer un libro'
                                  : post.type === 'BOOK_READING'
                                    ? 'Está leyendo actualmente'
                                    : post.type === 'BOOK_FAVORITE'
                                      ? 'Marcó un libro como favorito ♥'
                                      : post.type === 'BOOK_RECOMMENDATION'
                                        ? 'Recomendó un libro'
                                        : 'Publicó en su muro'}
                            </Text>
                          </View>
                          {profile && post.userId === profile.id && post.id < 1000000 ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <TouchableOpacity
                                style={styles.roomEditIconBtn}
                                onPress={() => openEditPost(post)}
                                accessibilityLabel="Editar publicación"
                              >
                                <Icon name="edit" size={16} color={colors.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.roomDeleteIconBtn}
                                onPress={() => {
                                  setDeletePostError(null);
                                  setPostToDelete({ id: post.id, content: post.content });
                                }}
                                accessibilityLabel="Eliminar publicación"
                              >
                                <Icon name="trash" size={16} color={colors.danger} />
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <Icon name="dots" size={20} color={colors.muted} />
                          )}
                        </View>

                        {post.type === 'ROOM_JOINED' && post.room ? (
                          <>
                            {post.content ? (
                              <Text style={styles.muroPostCaption}>{post.content}</Text>
                            ) : null}
                            <View style={styles.roomBookBannerCard}>
                              <Image
                                source={{ uri: post.room.book.coverUrl }}
                                style={styles.roomBookCover}
                              />
                              <View style={{ flex: 1, marginLeft: 14 }}>
                                <View style={styles.liveSageBadge}>
                                  <Text style={styles.liveSageBadgeText}>
                                    En vivo • {post.room.memberCount} lectores
                                  </Text>
                                </View>
                                <Text style={[styles.bookCardSerifTitle, { marginTop: 6 }]}>
                                  {post.room.name}
                                </Text>
                                <Text style={styles.bookCardAuthor}>
                                  {post.room.book.title} — {post.room.book.author}
                                </Text>
                                <Text style={[styles.feedAuthorSub, { marginTop: 4 }]}>
                                  {post.room.chapterProgress}
                                </Text>
                                <TouchableOpacity
                                  style={[
                                    styles.joinRoomPillBtn,
                                    { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 6 },
                                  ]}
                                  onPress={() => {
                                    const target =
                                      rooms.find((r) => r.id === post.room?.id) || rooms[0];
                                    if (target) {
                                      setActiveRoom(target);
                                      setScreen('RoomDetail');
                                    }
                                  }}
                                >
                                  <Text style={styles.joinRoomPillText}>Entrar a la sala</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </>
                        ) : post.book ? (
                          <View style={styles.muroBookFeatureRow}>
                            <Image
                              source={{ uri: post.book.coverUrl }}
                              style={styles.muroBookCoverLg}
                            />
                            <View style={{ flex: 1, marginLeft: 16 }}>
                              <View style={{ flexDirection: 'row', marginBottom: 6 }}>
                                <View
                                  style={[
                                    styles.bookStateBadge,
                                    post.type === 'BOOK_READING' && { backgroundColor: colors.sage },
                                    post.type === 'BOOK_COMPLETED' && {
                                      backgroundColor: colors.primary,
                                    },
                                    post.type === 'BOOK_FAVORITE' && {
                                      backgroundColor: '#D99B26',
                                    },
                                  ]}
                                >
                                  <Text style={styles.bookStateBadgeText}>
                                    {post.type === 'BOOK_READING'
                                      ? `📖 Leyendo • ${post.progress ?? 0}%`
                                      : post.type === 'BOOK_FAVORITE'
                                        ? '★ Favorito'
                                        : '✓ Leído'}
                                  </Text>
                                </View>
                              </View>
                              <Text style={styles.muroBookTitle}>{post.book.title}</Text>
                              <Text style={styles.bookCardAuthor}>{post.book.author}</Text>

                              {post.type === 'BOOK_READING' ? (
                                <View style={[styles.progressTrack, { marginVertical: 8 }]}>
                                  <View
                                    style={[
                                      styles.progressFill,
                                      { width: `${post.progress ?? 0}%` },
                                    ]}
                                  />
                                </View>
                              ) : (
                                <Text style={styles.amberStarsRow}>
                                  {'★ '.repeat(Math.round(post.rating || 5))}
                                </Text>
                              )}

                              <Text style={styles.muroBookQuote}>
                                “{post.content.replace(/#\S+/g, '').trim() || 'Una obra maestra inolvidable...'}”
                              </Text>
                            </View>
                          </View>
                        ) : (
                          <>
                            {post.content ? (
                              <Text style={styles.muroPostCaption}>{post.content}</Text>
                            ) : null}
                            {post.imageUrl ? (
                              <Image source={{ uri: post.imageUrl }} style={styles.muroPostPhoto} />
                            ) : null}
                          </>
                        )}

                        <View style={styles.feedFooterBar}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                            <TouchableOpacity onPress={() => handleToggleLikePost(post.id)}>
                              <Icon
                                name="heart"
                                size={21}
                                color={isLiked ? colors.primary : colors.ink}
                                filled={isLiked}
                              />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setScreen('Salas')}>
                              <Icon name="comment" size={20} color={colors.ink} />
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity onPress={() => handleToggleSavePost(post.id)}>
                            <Icon
                              name="bookmark"
                              size={20}
                              color={isSaved ? colors.primary : colors.ink}
                              filled={isSaved}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {/* 06_LIBROS */}
            {screen === 'Libros' && (
              <>
                <View style={styles.sectionHeaderBar}>
                  <Text style={styles.displaySerifTitle}>Mis Libros</Text>
                  <TouchableOpacity
                    style={styles.terracottaPillBtn}
                    onPress={() => setShowAddBookModal(true)}
                  >
                    <Icon name="plus" size={16} color={colors.white} />
                    <Text style={styles.terracottaPillBtnText}>Añadir</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
                  <View style={styles.whiteSearchPill}>
                    <TextInput
                      style={styles.searchPillInput}
                      value={bookSearch}
                      onChangeText={(text) => {
                        setBookSearch(text);
                        if (!text.trim()) setAppliedBookSearch('');
                      }}
                      onSubmitEditing={() => setAppliedBookSearch(bookSearch.trim())}
                      returnKeyType="search"
                      placeholder="Buscar por título o autor..."
                      placeholderTextColor={colors.placeholder}
                    />
                    <TouchableOpacity
                      style={styles.searchTriggerBtn}
                      onPress={() => setAppliedBookSearch(bookSearch.trim())}
                      accessibilityLabel="Buscar libros"
                    >
                      <Icon name="search" size={18} color={colors.primary} />
                    </TouchableOpacity>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: 14 }}
                    contentContainerStyle={{ paddingRight: 28 }}
                  >
                    {(
                      [
                        ['ALL', 'Todos'],
                        ['READING', 'Leyendo'],
                        ['WANT_TO_READ', 'Por Leer'],
                        ['COMPLETED', 'Leídos'],
                        ['ABANDONED', 'Abandonados'],
                      ] as const
                    ).map(([key, label]) => {
                      const active = bookFilter === key;
                      return (
                        <TouchableOpacity
                          key={key}
                          style={[styles.filterTabPill, active && styles.filterTabPillActive]}
                          onPress={() => setBookFilter(key)}
                        >
                          <Text
                            style={[
                              styles.filterTabPillText,
                              active && styles.filterTabPillTextActive,
                            ]}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  {books
                    .filter((ub) => (bookFilter === 'ALL' ? true : ub.status === bookFilter))
                    .filter(
                      (ub) =>
                        !appliedBookSearch ||
                        ub.book.title.toLowerCase().includes(appliedBookSearch.toLowerCase()) ||
                        ub.book.author.toLowerCase().includes(appliedBookSearch.toLowerCase())
                    ).length === 0 && (
                      <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                        <Text style={styles.mutedText}>
                          {appliedBookSearch
                            ? `No se encontraron libros para "${appliedBookSearch}".`
                            : 'No hay libros en esta sección. Pulsa "+ Añadir" para agregar uno.'}
                        </Text>
                      </View>
                    )}
                  {books
                    .filter((ub) => (bookFilter === 'ALL' ? true : ub.status === bookFilter))
                    .filter(
                      (ub) =>
                        !appliedBookSearch ||
                        ub.book.title.toLowerCase().includes(appliedBookSearch.toLowerCase()) ||
                        ub.book.author.toLowerCase().includes(appliedBookSearch.toLowerCase())
                    )
                    .map((ub) => {
                      const currentPages = Math.round((ub.progress / 100) * ub.book.pages);
                      return (
                        <View key={ub.id} style={styles.bookListCard}>
                          <Image source={{ uri: ub.book.coverUrl }} style={styles.bookCardCoverLg} />
                          <View style={{ flex: 1, marginLeft: 16 }}>
                            <Text style={styles.bookCardSerifTitle}>{ub.book.title}</Text>
                            <Text style={styles.bookCardAuthor}>Autor: {ub.book.author}</Text>
                            <Text style={[styles.bookPagesMeta, { marginTop: 3, color: colors.primary }]}>
                              Género: {ub.book.genre || 'Ficción Literaria'}
                            </Text>
                            <Text style={[styles.bookPagesMeta, { marginTop: 2 }]}>
                              Páginas: {ub.book.pages} págs
                            </Text>

                            <View style={styles.bookStatusMetaRow}>
                              <TouchableOpacity
                                style={[
                                  styles.bookStateBadge,
                                  ub.status === 'READING' && { backgroundColor: colors.sage },
                                  ub.status === 'COMPLETED' && { backgroundColor: colors.primary },
                                  ub.status === 'WANT_TO_READ' && {
                                    backgroundColor: colors.surfaceSecondary,
                                  },
                                  ub.status === 'ABANDONED' && { backgroundColor: '#8B5E58' },
                                ]}
                                onPress={() => handleCycleBookStatus(ub)}
                              >
                                <Text
                                  style={[
                                    styles.bookStateBadgeText,
                                    ub.status === 'WANT_TO_READ' && { color: colors.ink },
                                  ]}
                                >
                                  Estado:{' '}
                                  {ub.status === 'READING'
                                    ? 'Leyendo'
                                    : ub.status === 'COMPLETED'
                                      ? 'Leídos'
                                      : ub.status === 'ABANDONED'
                                        ? 'Abandonados'
                                        : 'Por leer'}
                                </Text>
                              </TouchableOpacity>

                              {(ub.status === 'READING' || ub.status === 'ABANDONED') && (
                                <Text style={styles.bookPagesMeta}>
                                  {ub.progress}% ({currentPages}/{ub.book.pages})
                                </Text>
                              )}
                            </View>

                            {(ub.status === 'READING' || ub.status === 'ABANDONED') && (
                              <View style={styles.progressTrack}>
                                <View
                                  style={[
                                    styles.progressFill,
                                    { width: `${ub.progress}%` },
                                    ub.status === 'ABANDONED' && { backgroundColor: '#8B5E58' },
                                  ]}
                                />
                              </View>
                            )}

                            {ub.status === 'COMPLETED' && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                                <Text style={styles.amberStarsSm}>★★★★★</Text>
                                <Text style={styles.bookPagesMeta}> 5 reseñas</Text>
                              </View>
                            )}

                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                              {(
                                [
                                  ['READING', 'Leyendo'],
                                  ['WANT_TO_READ', 'Por Leer'],
                                  ['COMPLETED', 'Leídos'],
                                  ['ABANDONED', 'Abandonados'],
                                ] as const
                              ).map(([stKey, stLabel]) => {
                                const isCurrent = ub.status === stKey;
                                return (
                                  <TouchableOpacity
                                    key={stKey}
                                    onPress={() => handleSetBookStatus(ub, stKey)}
                                    style={{
                                      paddingHorizontal: 8,
                                      paddingVertical: 3,
                                      borderRadius: 999,
                                      borderWidth: 1,
                                      borderColor: isCurrent ? colors.primary : colors.border,
                                      backgroundColor: isCurrent
                                        ? colors.primarySoft
                                        : colors.background,
                                    }}
                                  >
                                    <Text
                                      style={{
                                        fontSize: 11,
                                        fontWeight: isCurrent ? '700' : '500',
                                        color: isCurrent ? colors.primary : colors.muted,
                                      }}
                                    >
                                      {stLabel}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                              <TouchableOpacity
                                onPress={() => handleDeleteBook(ub)}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 3,
                                  borderRadius: 999,
                                  borderWidth: 1,
                                  borderColor: colors.danger,
                                  backgroundColor: colors.dangerSoft,
                                }}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.danger }}>
                                  Eliminar
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                </ScrollView>
              </>
            )}

            {/* 05_PUBLICAR */}
            {screen === 'Publicar' && (
              <>
                <View style={styles.subScreenHeader}>
                  <TouchableOpacity
                    onPress={() => {
                      setPublishError(null);
                      setScreen('Muro');
                    }}
                    style={styles.iconHitBox}
                  >
                    <Icon name="arrow-left" size={22} color={colors.ink} />
                  </TouchableOpacity>
                  <Text style={styles.subScreenSerifTitle}>Nueva Publicación</Text>
                  <TouchableOpacity
                    style={[styles.terracottaPillBtnSm, publishingPost && { opacity: 0.7 }]}
                    onPress={handlePublishPost}
                    disabled={publishingPost}
                  >
                    {publishingPost ? (
                      <ActivityIndicator size="small" color={colors.white} />
                    ) : (
                      <Text style={styles.terracottaPillBtnText}>Publicar</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  {publishError ? (
                    <Text style={[styles.errorBanner, { marginBottom: 12 }]}>{publishError}</Text>
                  ) : null}

                  <View style={styles.publishHeroWrap}>
                    <View style={styles.publishHeroBox}>
                      {selectedPostImg ? (
                        <>
                          <Image source={{ uri: selectedPostImg }} style={styles.publishHeroImg} />
                          <View style={styles.publishOverlayTopRight}>
                            <TouchableOpacity
                              style={styles.frostedPill}
                              onPress={handlePickPublishGallery}
                            >
                              <Text style={styles.frostedPillText}>Cambiar foto</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.frostedCircle}
                              onPress={() => setSelectedPostImg(null)}
                            >
                              <Icon name="close" size={14} color={colors.ink} />
                            </TouchableOpacity>
                          </View>
                        </>
                      ) : (
                        <View
                          style={{
                            flex: 1,
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 20,
                            backgroundColor: colors.surface,
                          }}
                        >
                          <Icon name="camera" size={38} color={colors.primary} />
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: '700',
                              color: colors.ink,
                              marginTop: 10,
                              textAlign: 'center',
                            }}
                          >
                            Elige una foto de tu dispositivo
                          </Text>
                          <Text
                            style={{
                              fontSize: 12,
                              color: colors.muted,
                              marginTop: 4,
                              marginBottom: 16,
                              textAlign: 'center',
                            }}
                          >
                            Selecciona imágenes desde tu galería o haz una foto con la cámara.
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity
                              style={styles.terracottaPillBtnSm}
                              onPress={handlePickPublishGallery}
                            >
                              <Text style={styles.terracottaPillBtnText}>🖼️ Galería</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.outlineTerracottaPill}
                              onPress={handlePickPublishCamera}
                            >
                              <Text style={styles.outlineTerracottaPillText}>📷 Cámara</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.galleryRowHeader}>
                    <Text style={styles.gallerySerifHeading}>Fotos de tu dispositivo</Text>
                    <TouchableOpacity
                      style={styles.outlineTerracottaPill}
                      onPress={handlePickPublishGallery}
                    >
                      <Text style={styles.outlineTerracottaPillText}>+ Elegir fotos</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.roundedGrid3}>
                    <TouchableOpacity
                      style={styles.roundedGridTile}
                      onPress={handlePickPublishGallery}
                    >
                      <View style={styles.dashedUploadBox}>
                        <Text style={{ fontSize: 22 }}>🖼️</Text>
                        <Text style={styles.dashedUploadText}>Galería</Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.roundedGridTile}
                      onPress={handlePickPublishCamera}
                    >
                      <View style={styles.dashedUploadBox}>
                        <Icon name="camera" size={24} color={colors.primary} />
                        <Text style={styles.dashedUploadText}>Cámara</Text>
                      </View>
                    </TouchableOpacity>

                    {galleryList.map((uri, idx) => {
                      const selected = selectedPostImg === uri;
                      return (
                        <TouchableOpacity
                          key={`${idx}-${uri.slice(0, 24)}`}
                          style={styles.roundedGridTile}
                          onPress={() => setSelectedPostImg(uri)}
                        >
                          <Image source={{ uri }} style={styles.roundedGridImg} />
                          {selected && (
                            <View style={styles.selectedCheckCircle}>
                              <Icon name="check" size={13} color={colors.white} />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.feedCard, { marginTop: 18 }]}>
                    <Text style={styles.cardBoldHeading}>Pie de Foto & Pensamiento</Text>
                    <TextInput
                      style={styles.captionCleanInput}
                      multiline
                      value={postCaption}
                      onChangeText={setPostCaption}
                      placeholder="¿Qué opinas de esta lectura?..."
                      placeholderTextColor={colors.placeholder}
                    />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                      {['#LecturaActual', '#Recomendado', '#CitaFavorita', '#ClubDeLectura'].map((t) => (
                        <TouchableOpacity
                          key={t}
                          style={styles.cleanTagPill}
                          onPress={() =>
                            setPostCaption((prev) => (prev.includes(t) ? prev : `${prev} ${t}`.trim()))
                          }
                        >
                          <Text style={styles.cleanTagPillText}>{t}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </ScrollView>
              </>
            )}

            {/* 07_AMIGOS */}
            {screen === 'Amigos' && (
              <>
                <View style={styles.sectionHeaderBar}>
                  <Text style={styles.displaySerifTitle}>Amigos</Text>
                  <TouchableOpacity
                    style={styles.iconHitBox}
                    onPress={() => friendSearchInputRef.current?.focus()}
                  >
                    <Icon name="plus" size={24} color={colors.primary} />
                  </TouchableOpacity>
                </View>

                <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
                  <View style={styles.whiteSearchPill}>
                    <TextInput
                      ref={friendSearchInputRef}
                      style={styles.searchPillInput}
                      value={friendSearch}
                      onChangeText={(text) => {
                        setFriendSearch(text);
                        if (!text.trim()) setAppliedFriendSearch('');
                        if (friendActionError) setFriendActionError(null);
                        if (friendActionMsg) setFriendActionMsg(null);
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="search"
                      onSubmitEditing={() => setAppliedFriendSearch(friendSearch.trim())}
                      placeholder="Buscar o añadir por @usuario o correo..."
                      placeholderTextColor={colors.placeholder}
                    />
                    {friendSearch.trim().length > 0 && (
                      <TouchableOpacity
                        style={[styles.terracottaPillBtnSm, { marginRight: 6 }, sendingFriendReq && { opacity: 0.7 }]}
                        onPress={handleAddFriendByUsernameQuery}
                        disabled={sendingFriendReq}
                      >
                        <Text style={styles.terracottaPillBtnText}>
                          {sendingFriendReq ? 'Enviando...' : '+ Agregar'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.searchTriggerBtn}
                      onPress={() => setAppliedFriendSearch(friendSearch.trim())}
                      accessibilityLabel="Buscar amigos"
                    >
                      <Icon name="search" size={18} color={colors.primary} />
                    </TouchableOpacity>
                  </View>

                  {friendActionError ? (
                    <Text style={[styles.errorBanner, { marginTop: 8 }]}>{friendActionError}</Text>
                  ) : null}
                  {friendActionMsg ? (
                    <Text
                      style={[
                        styles.errorBanner,
                        {
                          marginTop: 8,
                          backgroundColor: colors.sageSoft,
                          color: colors.sage,
                        },
                      ]}
                    >
                      {friendActionMsg}
                    </Text>
                  ) : null}

                  <View style={styles.friendsTabsRow}>
                    <TouchableOpacity
                      style={[
                        styles.filterTabPill,
                        friendTab === 'FRIENDS' && styles.filterTabPillActive,
                      ]}
                      onPress={() => setFriendTab('FRIENDS')}
                    >
                      <Text
                        style={[
                          styles.filterTabPillText,
                          friendTab === 'FRIENDS' && styles.filterTabPillTextActive,
                        ]}
                      >
                        Mis Amigos ({friends.length})
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.friendTabPlain}
                      onPress={() => setFriendTab('REQUESTS')}
                    >
                      <Text
                        style={[
                          styles.friendTabPlainText,
                          friendTab === 'REQUESTS' && { fontWeight: '800', color: colors.ink },
                        ]}
                      >
                        Solicitudes
                      </Text>
                      <View style={styles.smallCountPill}>
                        <Text style={styles.smallCountPillText}>({pendingRequests.length})</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  {friendTab === 'REQUESTS' && (
                    <>
                      <Text style={styles.subSectionTitle}>
                        Solicitudes Pendientes{' '}
                        <Text style={{ color: colors.sage }}>({pendingRequests.length})</Text>
                      </Text>
                      {pendingRequests.length === 0 ? (
                        <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                          <Text style={styles.mutedText}>
                            No tienes solicitudes de amistad pendientes.
                          </Text>
                        </View>
                      ) : (
                        pendingRequests.map((req) => (
                          <View key={req.id} style={styles.friendCardBox}>
                            <Image
                              source={{ uri: req.fromUser.profilePhoto }}
                              style={styles.avatarLgSm}
                            />
                            <View style={{ flex: 1, marginLeft: 14 }}>
                              <Text style={styles.friendNameText}>{req.fromUser.name}</Text>
                              <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>
                                @{req.fromUser.username}
                              </Text>
                              <Text style={styles.friendSubText}>Quiere ser tu amigo</Text>
                            </View>
                            <View style={styles.requestIconActionsRow}>
                              <TouchableOpacity
                                style={styles.acceptCircleBtn}
                                accessibilityLabel="Aceptar"
                                onPress={async () => {
                                  setFriends((prev) =>
                                    prev.some((f) => f.id === req.fromUser.id)
                                      ? prev
                                      : [req.fromUser, ...prev]
                                  );
                                  setDiscoverUsers((prev) =>
                                    prev.filter((u) => u.id !== req.fromUser.id)
                                  );
                                  setPendingRequests((prev) => prev.filter((r) => r.id !== req.id));
                                  try {
                                    await api.respondFriendRequest(req.id, true);
                                    const [updatedFeed, updatedRooms] = await Promise.all([
                                      api.getFeed(),
                                      api.getRooms(),
                                    ]);
                                    setFeed(updatedFeed || []);
                                    setRooms(updatedRooms || []);
                                  } catch {
                                    // ignore
                                  }
                                }}
                              >
                                <Icon name="check" size={18} color={colors.white} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.ignoreCircleBtn}
                                accessibilityLabel="Ignorar"
                                onPress={async () => {
                                  setPendingRequests((prev) => prev.filter((r) => r.id !== req.id));
                                  try {
                                    await api.respondFriendRequest(req.id, false);
                                  } catch {
                                    // ignore
                                  }
                                }}
                              >
                                <Icon name="close" size={18} color={colors.danger} />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </>
                  )}

                  {friendTab === 'FRIENDS' &&
                    friends
                      .filter((f) => {
                        const clean = appliedFriendSearch.trim().replace(/^@/, '').toLowerCase();
                        if (!clean) return true;
                        return (
                          f.username.toLowerCase().includes(clean) ||
                          f.name.toLowerCase().includes(clean)
                        );
                      })
                      .map((fr, idx) => (
                        <View key={fr.id} style={styles.friendCardBox}>
                          <Image source={{ uri: fr.profilePhoto }} style={styles.avatarLgSm} />
                          <View style={{ flex: 1, marginLeft: 14 }}>
                            <Text style={styles.friendNameText}>
                              {fr.name} {fr.lastName || ''}
                            </Text>
                            <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>
                              @{fr.username}
                            </Text>
                            <Text style={styles.friendSubText}>
                              Leyendo: {idx % 2 === 0 ? 'Cien años de soledad' : 'Ficciones'}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <TouchableOpacity
                              style={styles.friendIconCol}
                              onPress={() => setRecommendTargetFriend(fr)}
                            >
                              <Icon name="book" size={20} color={colors.sage} />
                              <Text style={styles.friendIconLabel}>Recomendar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.friendIconCol}
                              onPress={() => openChatWith(fr)}
                            >
                              <Icon name="comment" size={20} color={colors.sage} />
                              <Text style={styles.friendIconLabel}>Mensaje</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.friendIconCol, { paddingLeft: 4 }]}
                              onPress={() => handleRemoveFriend(fr.id)}
                            >
                              <Text style={{ fontSize: 15, color: colors.danger, fontWeight: '700' }}>
                                ✕
                              </Text>
                              <Text style={[styles.friendIconLabel, { color: colors.danger }]}>
                                Eliminar
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                </ScrollView>
              </>
            )}

            {/* 03_SALAS DE LECTURA */}
            {screen === 'Salas' && (
              <View style={{ flex: 1, position: 'relative' }}>
                <View style={styles.sectionHeaderBar}>
                  <Text style={styles.displaySerifTitle}>{'Salas de\nLectura'}</Text>
                  <TouchableOpacity
                    style={styles.terracottaPillBtn}
                    onPress={() => setShowCreateRoomModal(true)}
                  >
                    <Icon name="plus" size={16} color={colors.white} />
                    <Text style={styles.terracottaPillBtnText}>Nueva Sala</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
                  {/* Buscador por nombre de la sala */}
                  <View style={[styles.whiteSearchPill, { marginBottom: 12 }]}>
                    <TextInput
                      style={styles.searchPillInput}
                      value={roomSearch}
                      onChangeText={(text) => {
                        setRoomSearch(text);
                        if (!text.trim()) setAppliedRoomSearch('');
                      }}
                      onSubmitEditing={() => setAppliedRoomSearch(roomSearch.trim())}
                      returnKeyType="search"
                      placeholder="Buscar por nombre de la sala..."
                      placeholderTextColor={colors.placeholder}
                    />
                    <TouchableOpacity
                      style={styles.searchTriggerBtn}
                      onPress={() => setAppliedRoomSearch(roomSearch.trim())}
                      accessibilityLabel="Buscar salas"
                    >
                      <Icon name="search" size={18} color={colors.primary} />
                    </TouchableOpacity>
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {(
                      [
                        ['ALL', 'Todas'],
                        ['PUBLIC', 'Públicas'],
                        ['PRIVATE', 'Privadas'],
                      ] as const
                    ).map(([key, label]) => {
                      const active = roomFilter === key;
                      return (
                        <TouchableOpacity
                          key={key}
                          style={[
                            styles.roomFilterPill,
                            active && styles.filterTabPillActive,
                          ]}
                          onPress={() => setRoomFilter(key)}
                        >
                          <Text
                            style={[
                              styles.filterTabPillText,
                              active && styles.filterTabPillTextActive,
                            ]}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  {/* Panel de solicitudes para el Administrador de salas privadas */}
                  {adminRoomJoinRequests.length > 0 && roomFilter !== 'PUBLIC' && (
                    <View
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: colors.primary,
                        marginBottom: 14,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>
                        🔑 Solicitudes de acceso a tus Salas Privadas (Administrador)
                      </Text>
                      {adminRoomJoinRequests.map((req) => (
                        <View
                          key={req.id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 10,
                            paddingTop: 10,
                            borderTopWidth: 1,
                            borderTopColor: colors.border,
                          }}
                        >
                          <Image
                            source={{ uri: req.avatar }}
                            style={{ width: 38, height: 38, borderRadius: 19 }}
                          />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>
                              {req.userName} (@{req.username})
                            </Text>
                            <Text style={{ fontSize: 11, color: colors.muted }}>
                              Solicita entrar en: {req.roomName}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              style={styles.acceptPillBtn}
                              onPress={() => handleRespondRoomJoinRequest(req, true)}
                            >
                              <Text style={styles.acceptPillBtnText}>Aceptar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rejectPillBtn}
                              onPress={() => handleRespondRoomJoinRequest(req, false)}
                            >
                              <Text style={styles.rejectPillBtnText}>Rechazar</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  {roomActionError ? (
                    <Text
                      style={{
                        color: colors.danger,
                        fontSize: 12,
                        fontWeight: '600',
                        marginBottom: 10,
                      }}
                    >
                      {roomActionError}
                    </Text>
                  ) : null}

                  {(() => {
                    const currentUserId = profile?.id || 1;
                    const cleanQuery = appliedRoomSearch.trim().toLowerCase();
                    const isSearching = cleanQuery.length > 0;

                    const filteredRooms = rooms
                      .filter((r) => {
                        const isInRoom =
                          r.creatorId === currentUserId ||
                          r.memberIds.includes(currentUserId);

                        if (isSearching) {
                          return (
                            r.name.toLowerCase().includes(cleanQuery) ||
                            r.book.title.toLowerCase().includes(cleanQuery)
                          );
                        }
                        return isInRoom;
                      })
                      .filter((r) =>
                        roomFilter === 'ALL'
                          ? true
                          : roomFilter === 'PRIVATE'
                            ? r.isPrivate
                            : !r.isPrivate
                      );

                    if (filteredRooms.length === 0) {
                      return (
                        <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                          <Text style={[styles.mutedText, { textAlign: 'center' }]}>
                            {isSearching
                              ? `No se encontraron salas que coincidan con "${appliedRoomSearch.trim()}".`
                              : 'No estás en ninguna sala todavía. Usa el buscador para encontrar salas o pulsa "+ Nueva Sala".'}
                          </Text>
                        </View>
                      );
                    }

                    return filteredRooms.map((room) => {
                      const isAdmin = room.creatorId === currentUserId;
                      const isApprovedMember =
                        !room.isPrivate ||
                        isAdmin ||
                        room.memberIds.includes(currentUserId);
                      const isPendingApproval =
                        room.isPrivate &&
                        !isApprovedMember &&
                        (room.pendingMemberIds || []).includes(currentUserId);

                      return (
                        <View key={room.id} style={styles.roomCardBox}>
                          <View style={{ flexDirection: 'row' }}>
                            <Image source={{ uri: room.book.coverUrl }} style={styles.roomBookCover} />
                            <View style={{ flex: 1, marginLeft: 14 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                                <Text style={[styles.roomCardSerifTitle, { flex: 1 }]}>{room.name}</Text>
                                {isAdmin && (
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <TouchableOpacity
                                      style={{
                                        padding: 6,
                                        borderRadius: 8,
                                        backgroundColor: colors.surfaceSecondary,
                                      }}
                                      onPress={() => openEditRoom(room)}
                                      accessibilityLabel="Editar sala"
                                    >
                                      <Icon name="edit" size={16} color={colors.primary} />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      style={{
                                        padding: 6,
                                        borderRadius: 8,
                                        backgroundColor: '#FDECEB',
                                      }}
                                      onPress={() => {
                                        setDeleteRoomError(null);
                                        setRoomToDelete(room);
                                      }}
                                      accessibilityLabel="Eliminar sala"
                                    >
                                      <Icon name="trash" size={16} color={colors.danger} />
                                    </TouchableOpacity>
                                  </View>
                                )}
                              </View>
                              <Text style={{ fontSize: 12, color: colors.inkSoft, marginTop: 2 }}>
                                Libro: {room.book.title}
                              </Text>
                              <View
                                style={[
                                  styles.liveSageBadge,
                                  room.isPrivate && { backgroundColor: colors.primary },
                                ]}
                              >
                                <Text style={styles.liveSageBadgeText}>
                                  {room.isPrivate
                                    ? isAdmin
                                      ? '🔒 Privada (Eres Admin)'
                                      : '🔒 Privada (Requiere aceptación)'
                                    : '🌐 Pública (Entrada libre)'}{' '}
                                  • {room.memberIds.length} lectores
                                </Text>
                              </View>
                            </View>
                          </View>

                          <View style={styles.roomCardFooterRow}>
                            <View style={styles.avatarStackRow}>
                              {MEMBER_AVATARS.map((av, idx) => (
                                <Image
                                  key={idx}
                                  source={{ uri: av }}
                                  style={[styles.stackAvatar, idx > 0 && { marginLeft: -10 }]}
                                />
                              ))}
                              <View style={[styles.stackAvatarMore, { marginLeft: -10 }]}>
                                <Text style={styles.stackAvatarMoreText}>+2</Text>
                              </View>
                            </View>

                            {isApprovedMember ? (
                              <TouchableOpacity
                                style={styles.joinRoomPillBtn}
                                onPress={() => handleJoinRoom(room)}
                              >
                                <Text style={styles.joinRoomPillText}>
                                  {room.isPrivate ? 'Entrar a la sala' : 'Entrar'}
                                </Text>
                              </TouchableOpacity>
                            ) : isPendingApproval ? (
                              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                <View
                                  style={[
                                    styles.joinRoomPillBtn,
                                    { backgroundColor: colors.surfaceSecondary },
                                  ]}
                                >
                                  <Text style={{ color: colors.inkSoft, fontWeight: '700', fontSize: 12 }}>
                                    ⏳ Pendiente de aceptación
                                  </Text>
                                </View>
                              </View>
                            ) : (
                              <TouchableOpacity
                                style={[styles.joinRoomPillBtn, { backgroundColor: '#566F5B' }]}
                                onPress={() => handleJoinRoom(room)}
                              >
                                <Text style={styles.joinRoomPillText}>🔒 Solicitar acceso</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    });
                  })()}
                </ScrollView>
              </View>
            )}

            {/* 10_DETALLE DE SALA */}
            {screen === 'RoomDetail' && activeRoom && (
              <>
                <View style={styles.roomDetailHeader}>
                  <TouchableOpacity onPress={() => setScreen('Salas')} style={styles.iconHitBox}>
                    <Icon name="arrow-left" size={22} color={colors.ink} />
                  </TouchableOpacity>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.subScreenSerifTitle} numberOfLines={1}>
                      {activeRoom.name}
                    </Text>
                    <View style={styles.roomDetailSagePill}>
                      <Icon name="lock" size={12} color={colors.ink} />
                      <Text style={styles.roomDetailSageText}>
                        {activeRoom.isPrivate ? 'Privada' : 'Pública'} •{' '}
                        {activeRoom.memberIds.length + 5} lectores
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.outlineTerracottaPill}
                      onPress={() => setScreen('Amigos')}
                    >
                      <Text style={styles.outlineTerracottaPillText}>+ Invitar</Text>
                    </TouchableOpacity>
                    {profile && activeRoom.creatorId === profile.id && (
                      <>
                        <TouchableOpacity
                          style={{
                            padding: 8,
                            borderRadius: 999,
                            backgroundColor: colors.surfaceSecondary,
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                          onPress={() => openEditRoom(activeRoom)}
                          accessibilityLabel="Editar sala"
                        >
                          <Icon name="edit" size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={{
                            padding: 8,
                            borderRadius: 999,
                            backgroundColor: '#FDECEB',
                            borderWidth: 1,
                            borderColor: '#F3C5C0',
                          }}
                          onPress={() => {
                            setDeleteRoomError(null);
                            setRoomToDelete(activeRoom);
                          }}
                          accessibilityLabel="Eliminar sala"
                        >
                          <Icon name="trash" size={16} color={colors.danger} />
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  <View style={styles.roomBookBannerCard}>
                    <Image source={{ uri: activeRoom.book.coverUrl }} style={styles.roomBookCover} />
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={styles.bookCardSerifTitle}>{activeRoom.book.title}</Text>
                        <Icon name="bookmark" size={18} color={colors.primary} filled />
                      </View>
                      <Text style={styles.bookCardAuthor}>{activeRoom.book.author}</Text>
                      <View style={styles.chapterPillBox}>
                        <Icon name="book" size={13} color={colors.inkSoft} />
                        <Text style={styles.chapterPillText}>{activeRoom.chapterProgress}</Text>
                      </View>
                      <View style={[styles.progressTrack, { marginTop: 10 }]}>
                        <View style={[styles.progressFill, { width: '58%' }]} />
                      </View>
                    </View>
                  </View>

                  <Text style={[styles.gallerySerifHeading, { marginVertical: 12 }]}>
                    Live Discussion
                  </Text>

                  {activeRoom.messages.map((m, i) => (
                    <View key={m.id} style={styles.timelineItemRow}>
                      <View style={styles.timelineAvatarCol}>
                        <Image source={{ uri: m.userAvatar }} style={styles.avatarMd} />
                        {i < activeRoom.messages.length - 1 && <View style={styles.timelineLine} />}
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <View style={styles.timelineHeaderRow}>
                          <Text style={styles.feedAuthorName}>{m.userName}</Text>
                          <Text style={styles.timelineTime}>hace {5 * (i + 1)}m</Text>
                        </View>
                        <View style={styles.timelineBubbleCard}>
                          <Text style={styles.timelineMsgText}>{m.content}</Text>
                          {i === 1 && (
                            <View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
                              <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '700' }}>
                                ♥ 27
                              </Text>
                              <Text style={{ fontSize: 12, color: colors.muted }}>💬 16</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </ScrollView>

                <View style={styles.floatingComposerWrap}>
                  <View style={styles.floatingComposerPill}>
                    <TextInput
                      style={styles.floatingComposerInput}
                      value={roomInput}
                      onChangeText={setRoomInput}
                      placeholder="Comparte tu opinión sobre el libro..."
                      placeholderTextColor={colors.placeholder}
                    />
                    <Icon name="quote" size={18} color={colors.muted} />
                    <TouchableOpacity style={styles.sendRoundBtn} onPress={handleSendRoomMessage}>
                      <Icon name="send" size={16} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            {/* 08_CHAT (LISTA DE CHATS + CONVERSACIÓN + PANEL DE ADJUNTOS DE ARCHIVOS E IMÁGENES) */}
            {screen === 'Chat' && (
              <>
                {chatViewMode === 'LIST' || !activeFriend ? (
                  <View style={{ flex: 1, position: 'relative', backgroundColor: colors.surface }}>
                    {/* Cabecera estilo referencia: icono menú, título Chats en rojo/terracota, avatar derecha */}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingHorizontal: 20,
                        paddingTop: 16,
                        paddingBottom: 12,
                      }}
                    >
                      <Text style={{ fontSize: 22, color: '#C84B31', fontWeight: '700' }}>☰</Text>
                      <Text
                        style={{
                          fontSize: 20,
                          fontWeight: '800',
                          color: '#C84B31',
                          letterSpacing: 0.3,
                        }}
                      >
                        Chats
                      </Text>
                      <Image
                        source={{
                          uri:
                            profile?.profilePhoto ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
                        }}
                        style={{ width: 34, height: 34, borderRadius: 17 }}
                      />
                    </View>

                    {/* Barra de búsqueda redondeada */}
                    <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: '#F5F4F6',
                          borderRadius: 999,
                          paddingLeft: 16,
                          paddingRight: 6,
                          height: 44,
                        }}
                      >
                        <TextInput
                          style={{ flex: 1, fontSize: 13, color: colors.ink, marginRight: 6 }}
                          value={chatListSearch}
                          onChangeText={(text) => {
                            setChatListSearch(text);
                            if (!text.trim()) setAppliedChatListSearch('');
                          }}
                          onSubmitEditing={() => setAppliedChatListSearch(chatListSearch.trim())}
                          returnKeyType="search"
                          placeholder="Buscar conversación..."
                          placeholderTextColor={colors.placeholder}
                        />
                        <TouchableOpacity
                          style={styles.searchTriggerBtn}
                          onPress={() => setAppliedChatListSearch(chatListSearch.trim())}
                          accessibilityLabel="Buscar conversaciones"
                        >
                          <Icon name="search" size={17} color={colors.primary} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Lista de conversaciones */}
                    <ScrollView
                      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 }}
                      showsVerticalScrollIndicator={false}
                    >
                      {friends
                        .filter(
                          (u, idx, arr) =>
                            arr.findIndex((item) => item.username === u.username) === idx &&
                            (!appliedChatListSearch ||
                              u.name.toLowerCase().includes(appliedChatListSearch.toLowerCase()) ||
                              u.username
                                .toLowerCase()
                                .includes(appliedChatListSearch.toLowerCase()))
                        )
                        .map((contact) => {
                          const lastServer = lastMessageByFriend[contact.id];
                          const previewText =
                            lastServer?.content || 'Toca para iniciar conversación';
                          const timeLabel = lastServer?.createdAt
                            ? new Date(lastServer.createdAt).toLocaleTimeString('es-ES', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '';
                          const unreadCount = unreadByFriend[contact.id] || 0;

                          return (
                            <TouchableOpacity
                              key={contact.id}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingVertical: 14,
                                borderBottomWidth: 1,
                                borderBottomColor: '#F1EFEA',
                              }}
                              onPress={() => openChatWith(contact)}
                            >
                              <Image
                                source={{ uri: contact.profilePhoto }}
                                style={{ width: 48, height: 48, borderRadius: 24 }}
                              />
                              <View style={{ flex: 1, marginLeft: 14, marginRight: 10 }}>
                                <Text
                                  style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}
                                >
                                  {contact.name} {contact.lastName || ''}
                                </Text>
                                <Text
                                  style={{ fontSize: 12, color: colors.muted, marginTop: 3 }}
                                  numberOfLines={1}
                                >
                                  {previewText}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 5 }}>
                                {timeLabel ? (
                                  <Text style={{ fontSize: 11, color: colors.muted }}>
                                    {timeLabel}
                                  </Text>
                                ) : null}
                                {unreadCount > 0 ? (
                                  <View
                                    style={{
                                      width: 20,
                                      height: 20,
                                      borderRadius: 10,
                                      backgroundColor: '#C84B31',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                    }}
                                  >
                                    <Text
                                      style={{
                                        color: colors.white,
                                        fontSize: 10,
                                        fontWeight: '700',
                                      }}
                                    >
                                      {unreadCount}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      {friends.length === 0 && (
                        <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                          <Text style={styles.mutedText}>
                            No tienes chats aún. Agrega amigos para empezar a conversar.
                          </Text>
                        </View>
                      )}
                    </ScrollView>

                    {/* Botón flotante + inferior derecho */}
                    <TouchableOpacity
                      style={{
                        position: 'absolute',
                        right: 22,
                        bottom: 20,
                        width: 50,
                        height: 50,
                        borderRadius: 25,
                        backgroundColor: '#C84B31',
                        justifyContent: 'center',
                        alignItems: 'center',
                        shadowColor: '#C84B31',
                        shadowOpacity: 0.35,
                        shadowRadius: 8,
                        elevation: 5,
                      }}
                      onPress={() => setScreen('Amigos')}
                    >
                      <Icon name="plus" size={24} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  /* VISTA DE CONVERSACIÓN CON BANDEJA DE ADJUNTOS (ARCHIVOS E IMÁGENES) */
                  <View style={{ flex: 1, backgroundColor: colors.surface }}>
                    {/* Cabecera de conversación */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: '#F1EFEA',
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => {
                          setShowAttachTray(false);
                          setChatViewMode('LIST');
                        }}
                        style={styles.iconHitBox}
                      >
                        <Icon name="chevron-left" size={24} color="#C84B31" />
                      </TouchableOpacity>
                      <Image
                        source={{ uri: activeFriend.profilePhoto }}
                        style={{ width: 42, height: 42, borderRadius: 21, marginLeft: 6 }}
                      />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>
                          {activeFriend.name} {activeFriend.lastName || ''}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                          <View
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: 4,
                              backgroundColor: '#4E9A68',
                              marginRight: 5,
                            }}
                          />
                          <Text style={{ fontSize: 11, color: colors.muted }}>Online</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => setShowAttachTray(!showAttachTray)}
                        style={styles.iconHitBox}
                      >
                        <Text style={{ fontSize: 18, color: colors.muted, fontWeight: '800' }}>⋮</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Mensajes */}
                    <ScrollView
                      contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
                      showsVerticalScrollIndicator={false}
                    >
                      {chatMessages.map((msg, i) => {
                        const isMine = msg.senderId === profile?.id;
                        const timeStr = `15:${20 + (i % 35)}`;
                        return (
                          <View key={msg.id} style={{ marginBottom: 12 }}>
                            <View
                              style={{
                                alignSelf: isMine ? 'flex-end' : 'flex-start',
                                maxWidth: '80%',
                                backgroundColor: isMine ? '#C84B31' : '#F7F5F2',
                                borderRadius: 16,
                                borderTopRightRadius: isMine ? 4 : 16,
                                borderTopLeftRadius: isMine ? 16 : 4,
                                paddingHorizontal: 14,
                                paddingVertical: 10,
                              }}
                            >
                              {msg.imageUrl ? (
                                <TouchableOpacity
                                  activeOpacity={0.9}
                                  onPress={() =>
                                    setPreviewModalImage({
                                      id: msg.id,
                                      imageUrl: msg.imageUrl!,
                                      content: msg.content,
                                      createdAt: msg.createdAt,
                                    })
                                  }
                                >
                                  <Image
                                    source={{ uri: msg.imageUrl }}
                                    style={{
                                      width: 220,
                                      height: 160,
                                      borderRadius: 10,
                                      marginBottom: 6,
                                      backgroundColor: colors.surfaceSecondary,
                                    }}
                                    resizeMode="cover"
                                  />
                                </TouchableOpacity>
                              ) : null}

                              {msg.fileAttachment ? (
                                msg.fileAttachment.kind === 'audio' ||
                                msg.fileAttachment.mimeType?.startsWith('audio/') ||
                                msg.fileAttachment.dataUrl?.startsWith('data:audio/') ? (
                                  <ChatAudioPlayer
                                    name={msg.fileAttachment.name}
                                    size={msg.fileAttachment.size}
                                    dataUrl={msg.fileAttachment.dataUrl}
                                    durationSec={msg.fileAttachment.durationSec}
                                    isMine={isMine}
                                  />
                                ) : (
                                  <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => openOrDownloadAttachment(msg.fileAttachment!)}
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      backgroundColor: isMine
                                        ? 'rgba(255,255,255,0.18)'
                                        : colors.surface,
                                      padding: 10,
                                      borderRadius: 10,
                                      marginBottom: 6,
                                    }}
                                  >
                                    <Text style={{ fontSize: 22, marginRight: 8 }}>📄</Text>
                                    <View style={{ flex: 1 }}>
                                      <Text
                                        style={{
                                          fontSize: 13,
                                          fontWeight: '700',
                                          color: isMine ? colors.white : colors.ink,
                                        }}
                                        numberOfLines={1}
                                      >
                                        {msg.fileAttachment.name}
                                      </Text>
                                      <Text
                                        style={{
                                          fontSize: 11,
                                          color: isMine ? 'rgba(255,255,255,0.8)' : colors.muted,
                                        }}
                                      >
                                        {msg.fileAttachment.size} • Toca para abrir
                                      </Text>
                                    </View>
                                  </TouchableOpacity>
                                )
                              ) : null}

                              <Text
                                style={{
                                  fontSize: 13,
                                  lineHeight: 19,
                                  color: isMine ? colors.white : colors.ink,
                                }}
                              >
                                {msg.content}
                              </Text>

                              <Text
                                style={{
                                  fontSize: 10,
                                  color: isMine ? 'rgba(255,255,255,0.75)' : colors.muted,
                                  alignSelf: 'flex-end',
                                  marginTop: 4,
                                }}
                              >
                                {!isMine ? '✓✓ ' : ''}
                                {timeStr}
                              </Text>
                            </View>

                            {msg.roomInvite ? (
                              <View style={styles.chatInviteCard}>
                                <Image
                                  source={{ uri: msg.roomInvite.coverUrl }}
                                  style={styles.chatInviteCover}
                                />
                                <View style={{ flex: 1, marginLeft: 14 }}>
                                  <Text style={styles.chatInviteTitle}>
                                    Invitación a Sala: {msg.roomInvite.roomName}
                                  </Text>
                                  <TouchableOpacity
                                    style={styles.chatInviteSageBtn}
                                    onPress={() => {
                                      const target = rooms.find(
                                        (r) => r.id === msg.roomInvite?.roomId
                                      );
                                      if (target) {
                                        setActiveRoom(target);
                                        setScreen('RoomDetail');
                                      }
                                    }}
                                  >
                                    <Text style={styles.chatInviteSageBtnText}>Unirse a la sala</Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            ) : null}

                            {msg.bookRecommendation ? (
                              <View style={styles.chatInviteCard}>
                                <Image
                                  source={{ uri: msg.bookRecommendation.coverUrl }}
                                  style={styles.chatInviteCover}
                                />
                                <View style={{ flex: 1, marginLeft: 14 }}>
                                  <Text style={styles.chatInviteTitle} numberOfLines={2}>
                                    📚 {msg.bookRecommendation.bookTitle}
                                  </Text>
                                  <Text
                                    style={{ fontSize: 12, color: colors.muted, marginTop: 2, marginBottom: 8 }}
                                    numberOfLines={1}
                                  >
                                    {msg.bookRecommendation.bookAuthor}
                                  </Text>
                                  <TouchableOpacity
                                    style={styles.chatInviteSageBtn}
                                    onPress={() =>
                                      handleAddRecommendedBook(msg.bookRecommendation!)
                                    }
                                  >
                                    <Text style={styles.chatInviteSageBtnText}>
                                      + Añadir a mis libros
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </ScrollView>

                    {chatAttachError ? (
                      <View style={{ paddingHorizontal: 14, paddingTop: 6 }}>
                        <Text style={styles.errorBanner}>{chatAttachError}</Text>
                      </View>
                    ) : null}

                    {sendingAttachment ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          paddingTop: 6,
                        }}
                      >
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text style={{ fontSize: 12, color: colors.muted }}>Enviando adjunto...</Text>
                      </View>
                    ) : null}

                    {/* Barra de entrada + botón clip para adjuntar archivos/imágenes */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        gap: 10,
                        borderTopWidth: 1,
                        borderTopColor: '#F1EFEA',
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: '#F5F4F6',
                          borderRadius: 999,
                          paddingHorizontal: 14,
                          height: 44,
                        }}
                      >
                        <Text style={{ fontSize: 16, marginRight: 8, color: colors.muted }}>☺</Text>
                        <TextInput
                          style={{ flex: 1, fontSize: 13, color: colors.ink }}
                          value={chatInput}
                          onChangeText={setChatInput}
                          onSubmitEditing={() => handleSendChat()}
                          placeholder="Escribe un mensaje..."
                          placeholderTextColor={colors.placeholder}
                        />
                        <TouchableOpacity
                          onPress={() => setShowAttachTray(!showAttachTray)}
                          style={{ paddingHorizontal: 6 }}
                        >
                          <Text style={{ fontSize: 17, color: '#C84B31' }}>📎</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#C84B31',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                        onPress={() => handleSendChat()}
                      >
                        <Icon name="send" size={17} color={colors.white} />
                      </TouchableOpacity>
                    </View>

                    {/* Bandeja desplegable de adjuntos (6 iconos circulares: Documento, Cámara, Galería, Audio, Sala, Libro) */}
                    {showAttachTray && (
                      <View
                        style={{
                          marginHorizontal: 14,
                          marginBottom: 12,
                          backgroundColor: '#F8F7F9',
                          borderRadius: 20,
                          paddingVertical: 18,
                          paddingHorizontal: 12,
                          borderWidth: 1,
                          borderColor: '#ECEAE6',
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            justifyContent: 'space-around',
                            rowGap: 16,
                          }}
                        >
                          {[
                            {
                              label: 'Documento',
                              icon: '📄',
                              action: handleChatAttachDocument,
                            },
                            {
                              label: 'Cámara',
                              icon: '📷',
                              action: handleChatAttachCamera,
                            },
                            {
                              label: 'Galería',
                              icon: '🖼️',
                              action: handleChatAttachGallery,
                            },
                            {
                              label: 'Audio',
                              icon: '🎧',
                              action: () => {
                                setChatAttachError(null);
                                setShowAttachTray(false);
                                setShowAudioPickerModal(true);
                              },
                            },
                            {
                              label: 'Sala',
                              icon: '📍',
                              action: () => {
                                setChatAttachError(null);
                                setShowAttachTray(false);
                                setShowRoomInviteModal(true);
                              },
                            },
                            {
                              label: 'Libro',
                              icon: '📚',
                              action: () => {
                                setChatAttachError(null);
                                setShowAttachTray(false);
                                setRecommendTargetFriend(activeFriend);
                              },
                            },
                          ].map((item) => (
                            <TouchableOpacity
                              key={item.label}
                              style={{ width: '30%', alignItems: 'center' }}
                              onPress={item.action}
                            >
                              <View
                                style={{
                                  width: 52,
                                  height: 52,
                                  borderRadius: 26,
                                  backgroundColor: '#FADCD6',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  marginBottom: 6,
                                }}
                              >
                                <Text style={{ fontSize: 22 }}>{item.icon}</Text>
                              </View>
                              <Text style={{ fontSize: 11, color: colors.muted, fontWeight: '600' }}>
                                {item.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </>
            )}

            {/* 04_PERFIL */}
            {screen === 'Perfil' && !profile && (
              <View style={[styles.centerBox, { flex: 1, padding: 24 }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.mutedText, { marginTop: 12 }]}>Cargando perfil...</Text>
                <TouchableOpacity
                  style={[styles.primaryBtn, { marginTop: 16, paddingHorizontal: 20 }]}
                  onPress={() => {
                    setToken(null);
                    setScreen('Login');
                  }}
                >
                  <Text style={styles.primaryBtnText}>Ir a Iniciar Sesión</Text>
                </TouchableOpacity>
              </View>
            )}
            {screen === 'Perfil' && profile && (
              <>
                <View style={styles.editorialTopWrap}>
                  <View style={styles.perfilTopBrandRow}>
                    <View style={styles.brandInlineRow}>
                      <Image source={APP_LOGO_IMAGE} style={styles.smallBrandLogoImg} resizeMode="contain" />
                      <Text style={styles.smallSerifBrand}>AmigoLector</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.iconHitBox}
                      onPress={() => setShowLogoutConfirm(true)}
                    >
                      <Icon name="logout" size={22} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.displaySerifTitle}>Mi Perfil</Text>
                </View>

                <ScrollView
                  contentContainerStyle={styles.scrollBody}
                  showsVerticalScrollIndicator={false}
                  refreshControl={
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={handleManualRefresh}
                      tintColor={colors.primary}
                    />
                  }
                >
                  {/* Tarjeta con avatar superpuesto */}
                  <View style={styles.profileIdentityCard}>
                    <View style={styles.overlappingAvatarWrap}>
                      <Image source={{ uri: profile.profilePhoto }} style={styles.overlappingAvatar} />
                    </View>
                    <Text style={styles.profileTitleName}>
                      {profile.name} {profile.lastName || ''}
                    </Text>
                    <Text style={styles.profileSubHandle}>@{profile.username}</Text>
                    <TouchableOpacity
                      onPress={handleManualRefresh}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.sageSoft,
                      }}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 4,
                          backgroundColor: colors.sage,
                        }}
                      />
                      <Text style={{ fontSize: 11, color: colors.sage, fontWeight: '700' }}>
                        {refreshing
                          ? 'Sincronizando...'
                          : `Sincronizado (${profile.email})${
                              lastSyncedAt
                                ? ` · ${new Date(lastSyncedAt).toLocaleTimeString('es-ES', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}`
                                : ''
                            }`}
                      </Text>
                    </TouchableOpacity>
                    {profile.bio ? (
                      <Text style={styles.profileCleanBio}>{profile.bio} ☕📖</Text>
                    ) : null}

                    <TouchableOpacity style={styles.editProfileOutlinePill} onPress={openEditProfile}>
                      <Text style={styles.editProfileOutlineText}>Editar Perfil</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Tarjeta unificada de métricas con divisor vertical */}
                  <View style={styles.unifiedStatsCard}>
                    <View style={styles.unifiedStatCol}>
                      <Text style={styles.unifiedStatNum}>{profile.booksRead}</Text>
                      <Text style={styles.unifiedStatLabel}>Libros Leídos</Text>
                    </View>
                    <View style={styles.unifiedStatDivider} />
                    <View style={styles.unifiedStatCol}>
                      <Text style={styles.unifiedStatNum}>
                        {profile.pagesRead.toLocaleString('es-ES')}
                      </Text>
                      <Text style={styles.unifiedStatLabel}>Páginas</Text>
                    </View>
                  </View>

                  {/* GALERÍA DE FOTOS */}
                  <View style={styles.galleryRowHeader}>
                    <Text style={styles.gallerySerifHeading}>Galería de Fotos</Text>
                    <TouchableOpacity
                      style={styles.terracottaPillBtnSm}
                      onPress={handleUploadFromProfile}
                    >
                      <Text style={styles.terracottaPillBtnText}>Subir archivo</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.roundedGrid3}>
                    <TouchableOpacity
                      style={styles.roundedGridTile}
                      onPress={handleUploadFromProfile}
                    >
                      <View style={styles.dashedUploadBox}>
                        <Icon name="camera" size={26} color={colors.primary} />
                        <Text style={styles.dashedUploadText}>Subir foto</Text>
                      </View>
                    </TouchableOpacity>

                    {(profile.uploadedImages || []).map((img) => (
                      <TouchableOpacity
                        key={img.id}
                        style={styles.roundedGridTile}
                        onPress={() => setPreviewModalImage(img)}
                      >
                        <Image source={{ uri: img.imageUrl }} style={styles.roundedGridImg} />
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* ESTANTERÍA PERSONAL DE MADERA */}
                  {(profile.userBooks || []).length > 0 && (
                    <>
                      <Text style={[styles.gallerySerifHeading, { marginTop: 22, marginBottom: 12 }]}>
                        Estantería Personal
                      </Text>
                      <View style={styles.woodBookcaseOuter}>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.woodBookcaseShelfRow}
                        >
                          {(profile.userBooks || []).map((ub) => (
                            <Image
                              key={ub.id}
                              source={{ uri: ub.book.coverUrl }}
                              style={styles.woodShelfBook}
                            />
                          ))}
                        </ScrollView>
                        <View style={styles.woodBookcaseLedge} />
                      </View>
                    </>
                  )}

                  {/* DESCARGAR LA APP (SOLO EN NAVEGADOR WEB, OCULTO EN APK ANDROID Y PWA APPLE) */}
                  {Platform.OS === 'web' && !isStandalonePwa && (
                    <View nativeID="amigolector-get-app-card" style={styles.getAppCard}>
                      <Text style={styles.getAppTitle}>
                        Si quieres conseguir la app, haz clic aquí
                      </Text>
                      <Text style={styles.getAppSubtitle}>
                        Disponible para tu dispositivo móvil con sincronización en tiempo real.
                      </Text>
                      <View style={styles.getAppButtonsRow}>
                        <DownloadStoreButton
                          platform="android"
                          overline="Descargar para"
                          brand="Android"
                          loadingLabel="Descargando"
                          doneLabel="Descargado"
                          fillColor="#15803D"
                          onStart={() => {
                            const downloadUrl = `${API_ORIGIN}/api/download/android`;
                            if (Platform.OS === 'web' && typeof document !== 'undefined') {
                              const link = document.createElement('a');
                              link.href = downloadUrl;
                              link.setAttribute('download', '');
                              link.rel = 'noopener noreferrer';
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            } else {
                              Linking.openURL(downloadUrl).catch(() => {});
                            }
                          }}
                        />

                        <DownloadStoreButton
                          platform="apple"
                          overline="Instalar PWA"
                          brand="Apple"
                          loadingLabel="Preparando"
                          doneLabel="PWA lista"
                          fillColor="#0071E3"
                          onStart={() => {
                            setPwaLinkCopied(false);
                            if (deferredPwaPrompt) {
                              deferredPwaPrompt
                                .prompt()
                                .then(() => deferredPwaPrompt.userChoice)
                                .catch(() => {})
                                .finally(() => setDeferredPwaPrompt(null));
                            }
                          }}
                          onComplete={() => {
                            if (!deferredPwaPrompt) {
                              setShowIosDownloadModal(true);
                            }
                          }}
                        />
                      </View>
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.deleteAccountBtn}
                    onPress={() => {
                      setDeleteAccountError(null);
                      setShowDeleteAccountConfirm(true);
                    }}
                  >
                    <Icon name="trash" size={16} color={colors.danger} />
                    <Text style={styles.deleteAccountText}>Darme de baja</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dangerLogoutBtn}
                    onPress={() => setShowLogoutConfirm(true)}
                  >
                    <Text style={styles.dangerLogoutText}>Cerrar Sesión</Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            )}

            {/* 11_EDITAR PERFIL */}
            {screen === 'EditProfile' && profile && (
              <>
                <View style={styles.subScreenHeader}>
                  <TouchableOpacity onPress={() => setScreen('Perfil')} style={styles.iconHitBox}>
                    <Icon name="chevron-left" size={24} color={colors.ink} />
                  </TouchableOpacity>
                  <Text style={styles.subScreenSerifTitle}>Editar Perfil</Text>
                  <TouchableOpacity style={styles.terracottaPillBtnSm} onPress={handleSaveProfile}>
                    <Text style={styles.terracottaPillBtnText}>Guardar</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                  <View style={{ alignItems: 'center', marginBottom: 18 }}>
                    <View style={{ position: 'relative' }}>
                      <Image source={{ uri: profile.profilePhoto }} style={styles.editAvatarLg} />
                      <TouchableOpacity
                        style={styles.editAvatarCameraBadge}
                        onPress={() =>
                          pickWebImageFile(async (uri) => {
                            await api.updateProfile({ profilePhoto: uri });
                            await loadAllData();
                          })
                        }
                      >
                        <Icon name="camera" size={16} color={colors.white} />
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      style={styles.changePhotoPill}
                      onPress={() =>
                        pickWebImageFile(async (uri) => {
                          await api.updateProfile({ profilePhoto: uri });
                          await loadAllData();
                        })
                      }
                    >
                      <Text style={styles.changePhotoPillText}>Cambiar foto</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.authCard}>
                    <Text style={styles.authFieldLabel}>Nombre</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editName}
                      onChangeText={setEditName}
                    />

                    <Text style={styles.authFieldLabel}>Ubicación</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editLocation}
                      onChangeText={setEditLocation}
                    />

                    <Text style={styles.authFieldLabel}>Biografía</Text>
                    <TextInput
                      style={[styles.authInputWhite, { minHeight: 84, textAlignVertical: 'top' }]}
                      multiline
                      value={editBio}
                      onChangeText={setEditBio}
                    />

                    <Text style={styles.authFieldLabel}>Meta de Reto Anual (libros)</Text>
                    <View style={styles.stepperBox}>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setEditGoal(Math.max(1, editGoal - 1))}
                      >
                        <Text style={styles.stepperBtnText}>−</Text>
                      </TouchableOpacity>
                      <View style={styles.stepperValueBox}>
                        <Text style={styles.stepperValueText}>{editGoal}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setEditGoal(editGoal + 1)}
                      >
                        <Text style={styles.stepperBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.authFieldLabel}>Géneros Favoritos</Text>
                    <View style={styles.genresWrapRow}>
                      {editGenreList.map((g) => (
                        <TouchableOpacity
                          key={g}
                          style={styles.solidGenrePill}
                          onPress={() =>
                            setEditGenreList((prev) => prev.filter((item) => item !== g))
                          }
                        >
                          <Text style={styles.solidGenrePillText}>{g}</Text>
                        </TouchableOpacity>
                      ))}
                      <TouchableOpacity
                        style={styles.addGenreOutlinePill}
                        onPress={() => setShowAddGenre(!showAddGenre)}
                      >
                        <Text style={styles.addGenreOutlineText}>+ Añadir</Text>
                      </TouchableOpacity>
                    </View>

                    {showAddGenre && (
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <TextInput
                          style={[styles.authInputWhite, { flex: 1 }]}
                          value={newGenreInput}
                          onChangeText={setNewGenreInput}
                          placeholder="Nuevo género..."
                        />
                        <TouchableOpacity
                          style={styles.terracottaPillBtnSm}
                          onPress={() => {
                            if (newGenreInput.trim()) {
                              setEditGenreList((prev) => [...prev, newGenreInput.trim()]);
                              setNewGenreInput('');
                              setShowAddGenre(false);
                            }
                          }}
                        >
                          <Text style={styles.terracottaPillBtnText}>OK</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </ScrollView>
              </>
            )}

            {/* BARRA DE NAVEGACIÓN INFERIOR */}
            </View>

            {showBottomTabs && (
              <View style={styles.bottomNav}>
                {(
                  [
                    ['Muro', 'home', 'Muro'],
                    ['Libros', 'book', 'Libros'],
                    ['Amigos', 'users', 'Amigos'],
                    ['Publicar', 'plus', ''],
                    ['Chat', 'comment', 'Chat'],
                    ['Salas', 'rooms', 'Salas'],
                    ['Perfil', 'user', 'Perfil'],
                  ] as const
                ).map(([tabName, iconName, label]) => {
                  if (tabName === 'Publicar') {
                    return (
                      <TouchableOpacity
                        key={tabName}
                        style={styles.fabPlusBtn}
                        onPress={() => setScreen('Publicar')}
                      >
                        <Icon name="plus" size={24} color={colors.white} />
                      </TouchableOpacity>
                    );
                  }
                  const active = screen === tabName;
                  return (
                    <TouchableOpacity
                      key={tabName}
                      style={styles.navItem}
                      onPress={() => {
                        if (tabName === 'Chat') {
                          setChatViewMode('LIST');
                        }
                        setScreen(tabName);
                      }}
                    >
                      <View style={{ position: 'relative' }}>
                        <Icon
                          name={iconName}
                          size={22}
                          color={active ? colors.primary : colors.ink}
                          filled={active}
                        />
                        {tabName === 'Chat' && unreadChatsCount > 0 ? (
                          <View
                            style={{
                              position: 'absolute',
                              top: -5,
                              right: -9,
                              minWidth: 17,
                              height: 17,
                              borderRadius: 9,
                              backgroundColor: '#C84B31',
                              justifyContent: 'center',
                              alignItems: 'center',
                              paddingHorizontal: 4,
                              borderWidth: 1.5,
                              borderColor: colors.white,
                            }}
                          >
                            <Text
                              style={{
                                color: colors.white,
                                fontSize: 10,
                                fontWeight: '800',
                                lineHeight: 12,
                              }}
                            >
                              {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* MODAL VISOR DE IMAGEN */}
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
                        <Text style={[styles.muroPostCaption, { marginTop: 12 }]}>
                          {previewModalImage.content}
                        </Text>
                      ) : null}
                    </>
                  )}
                  {previewModalImage && screen === 'Perfil' && (
                    <View style={[styles.modalActionsRow, { marginTop: 10, marginBottom: 10 }]}>
                      <TouchableOpacity
                        style={[styles.secondaryBtn, styles.modalHalfBtn]}
                        onPress={() => {
                          const target = previewModalImage;
                          setPreviewModalImage(null);
                          openEditPost(target);
                        }}
                      >
                        <Text style={styles.secondaryBtnText}>Editar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.primaryBtn,
                          styles.modalHalfBtn,
                          { backgroundColor: colors.danger },
                        ]}
                        onPress={() => {
                          const target = previewModalImage;
                          setPreviewModalImage(null);
                          setDeletePostError(null);
                          setPostToDelete({ id: target.id, content: target.content });
                        }}
                      >
                        <Text style={styles.primaryBtnText}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => setPreviewModalImage(null)}
                  >
                    <Text style={styles.primaryBtnText}>Cerrar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* MODAL AÑADIR LIBRO (CON BUSCADOR OPEN LIBRARY API) */}
            <Modal visible={showAddBookModal} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={[styles.modalCard, { maxHeight: '88%' }]}>
                  <Text style={styles.subScreenSerifTitle}>Añadir desde Open Library API</Text>

                  <View style={[styles.whiteSearchPill, { marginTop: 10 }]}>
                    <TextInput
                      style={styles.searchPillInput}
                      value={olSearchQuery}
                      onChangeText={setOlSearchQuery}
                      onSubmitEditing={() => handleSearchOpenLibrary()}
                      returnKeyType="search"
                      placeholder="Buscar en Open Library (ej. Borges, Dune...)"
                      placeholderTextColor={colors.placeholder}
                    />
                    <TouchableOpacity
                      style={[styles.searchTriggerBtn, { backgroundColor: colors.primary }]}
                      onPress={() => handleSearchOpenLibrary()}
                      disabled={olLoading}
                      accessibilityLabel="Buscar en Open Library"
                    >
                      {olLoading ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Icon name="search" size={17} color={colors.white} />
                      )}
                    </TouchableOpacity>
                  </View>

                  {showOlDropdown && (
                    <View
                      style={{
                        marginTop: 6,
                        backgroundColor: colors.surface,
                        borderWidth: 1,
                        borderColor: '#D8CFC2',
                        borderRadius: 12,
                        maxHeight: 220,
                        overflow: 'hidden',
                        shadowColor: '#000',
                        shadowOpacity: 0.12,
                        shadowRadius: 10,
                        elevation: 5,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          backgroundColor: colors.surfaceSecondary,
                          borderBottomWidth: 1,
                          borderBottomColor: colors.border,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.ink }}>
                          {olLoading
                            ? 'Buscando en Open Library API...'
                            : `Sugerencias encontradas (${olResults.length})`}
                        </Text>
                        <TouchableOpacity onPress={() => setShowOlDropdown(false)}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.muted }}>
                            ✕
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                        {olResults.map((ol) => (
                          <TouchableOpacity
                            key={ol.key}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingHorizontal: 12,
                              paddingVertical: 10,
                              borderBottomWidth: 1,
                              borderBottomColor: colors.border,
                            }}
                            onPress={() => {
                              setNewBookTitle(ol.title);
                              setNewBookAuthor(ol.author);
                              setNewBookGenre(ol.subject || ol.genre);
                              setNewBookPages(String(ol.pages));
                              setNewBookCover(ol.coverUrl);
                              setShowOlDropdown(false);
                            }}
                          >
                            <Image
                              source={{ uri: ol.coverUrl }}
                              style={{
                                width: 36,
                                height: 52,
                                borderRadius: 4,
                                backgroundColor: colors.surfaceSecondary,
                              }}
                            />
                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text
                                style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}
                                numberOfLines={1}
                              >
                                {ol.title}
                              </Text>
                              <Text
                                style={{ fontSize: 12, color: colors.inkSoft, marginTop: 1 }}
                                numberOfLines={1}
                              >
                                {ol.author}
                              </Text>
                              <Text
                                style={{ fontSize: 11, color: colors.primary, marginTop: 2 }}
                                numberOfLines={1}
                              >
                                {ol.genre} • {ol.pages} págs
                              </Text>
                            </View>
                            <View
                              style={{
                                backgroundColor: colors.primarySoft,
                                paddingHorizontal: 10,
                                paddingVertical: 5,
                                borderRadius: 999,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '700',
                                  color: colors.primary,
                                }}
                              >
                                Elegir
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <Text style={styles.authFieldLabel}>Título del libro</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={newBookTitle}
                    onChangeText={setNewBookTitle}
                    placeholder="Ej. El amor en los tiempos del cólera"
                  />
                  <Text style={styles.authFieldLabel}>Autor</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={newBookAuthor}
                    onChangeText={setNewBookAuthor}
                    placeholder="Ej. Gabriel García Márquez"
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.authFieldLabel}>Género</Text>
                      <TextInput
                        style={styles.authInputWhite}
                        value={newBookGenre}
                        onChangeText={setNewBookGenre}
                        placeholder="Ej. Fantasía / Novela"
                      />
                    </View>
                    <View style={{ width: 100 }}>
                      <Text style={styles.authFieldLabel}>Páginas</Text>
                      <TextInput
                        style={styles.authInputWhite}
                        value={newBookPages}
                        onChangeText={setNewBookPages}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                  <Text style={styles.authFieldLabel}>Estado del libro</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {(
                      [
                        ['READING', 'Leyendo'],
                        ['WANT_TO_READ', 'Por Leer'],
                        ['COMPLETED', 'Leídos'],
                        ['ABANDONED', 'Abandonados'],
                      ] as const
                    ).map(([stKey, stLabel]) => {
                      const selected = newBookStatus === stKey;
                      return (
                        <TouchableOpacity
                          key={stKey}
                          style={[
                            styles.filterTabPill,
                            selected && styles.filterTabPillActive,
                            { marginRight: 0, paddingHorizontal: 12, paddingVertical: 6 },
                          ]}
                          onPress={() => setNewBookStatus(stKey)}
                        >
                          <Text
                            style={[
                              styles.filterTabPillText,
                              selected && styles.filterTabPillTextActive,
                              { fontSize: 12 },
                            ]}
                          >
                            {stLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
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
                  <Text style={styles.subScreenSerifTitle}>Crear Sala de Lectura</Text>
                  <Text style={styles.authFieldLabel}>Nombre de la sala</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={newRoomName}
                    onChangeText={setNewRoomName}
                    placeholder="Ej. Tertulia Rayuela"
                  />
                  <Text style={styles.authFieldLabel}>Libro asociado</Text>
                  <TextInput
                    style={styles.authInputWhite}
                    value={newRoomBook}
                    onChangeText={setNewRoomBook}
                    placeholder="Ej. Rayuela"
                  />
                  <Text style={styles.authFieldLabel}>Tipo de sala</Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      style={[
                        styles.filterTabPill,
                        !newRoomPrivate && styles.filterTabPillActive,
                        { flex: 1, marginRight: 0, alignItems: 'center', paddingVertical: 10 },
                      ]}
                      onPress={() => setNewRoomPrivate(false)}
                    >
                      <Text
                        style={[
                          styles.filterTabPillText,
                          !newRoomPrivate && styles.filterTabPillTextActive,
                        ]}
                      >
                        🌐 Sala Pública
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.filterTabPill,
                        newRoomPrivate && styles.filterTabPillActive,
                        { flex: 1, marginRight: 0, alignItems: 'center', paddingVertical: 10 },
                      ]}
                      onPress={() => setNewRoomPrivate(true)}
                    >
                      <Text
                        style={[
                          styles.filterTabPillText,
                          newRoomPrivate && styles.filterTabPillTextActive,
                        ]}
                      >
                        🔒 Sala Privada
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.mutedText, { marginTop: 8, fontSize: 12 }]}>
                    {newRoomPrivate
                      ? 'Necesita aceptación del administrador para que otros lectores puedan entrar.'
                      : 'Cualquier lector puede entrar directamente sin necesidad de aceptación.'}
                  </Text>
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

            {/* MODAL RECOMENDAR LIBRO A UN AMIGO */}
            <Modal
              visible={Boolean(recommendTargetFriend)}
              transparent
              animationType="fade"
              onRequestClose={() => setRecommendTargetFriend(null)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>
                    Recomendar libro a @{recommendTargetFriend?.username}
                  </Text>
                  <Text style={[styles.mutedText, { marginTop: 4, marginBottom: 10 }]}>
                    Elige un libro de tu biblioteca para enviárselo por chat:
                  </Text>
                  <ScrollView style={{ maxHeight: 240 }}>
                    {books.length === 0 ? (
                      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                        <Text style={[styles.mutedText, { textAlign: 'center', marginBottom: 10 }]}>
                          Aún no tienes libros en tu biblioteca para recomendar.
                        </Text>
                        <TouchableOpacity
                          style={styles.terracottaPillBtnSm}
                          onPress={() => {
                            setRecommendTargetFriend(null);
                            setScreen('Libros');
                          }}
                        >
                          <Text style={styles.terracottaPillBtnText}>Ir a Mis Libros</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      books.map((ub) => (
                        <TouchableOpacity
                          key={ub.id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 8,
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                          }}
                          onPress={() => handleRecommendBookToFriend(ub.book)}
                        >
                          <Image
                            source={{ uri: ub.book.coverUrl }}
                            style={{ width: 36, height: 52, borderRadius: 4 }}
                          />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>
                              {ub.book.title}
                            </Text>
                            <Text style={{ fontSize: 11, color: colors.muted }}>
                              {ub.book.author}
                            </Text>
                          </View>
                          <View style={styles.acceptPillBtn}>
                            <Text style={styles.acceptPillBtnText}>Enviar</Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    )}
                  </ScrollView>
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { marginTop: 12 }]}
                    onPress={() => setRecommendTargetFriend(null)}
                  >
                    <Text style={styles.secondaryBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* MODAL INVITAR A SALA DE LECTURA DESDE EL CHAT */}
            <Modal
              visible={showRoomInviteModal}
              transparent
              animationType="fade"
              onRequestClose={() => setShowRoomInviteModal(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Enviar invitación a Sala</Text>
                  <Text style={[styles.mutedText, { marginTop: 4, marginBottom: 10 }]}>
                    Elige una sala de lectura para compartir con @{activeFriend?.username}:
                  </Text>
                  <ScrollView style={{ maxHeight: 260 }}>
                    {rooms.length === 0 ? (
                      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                        <Text style={[styles.mutedText, { textAlign: 'center', marginBottom: 10 }]}>
                          Aún no hay salas de lectura disponibles.
                        </Text>
                        <TouchableOpacity
                          style={styles.terracottaPillBtnSm}
                          onPress={() => {
                            setShowRoomInviteModal(false);
                            setScreen('Salas');
                          }}
                        >
                          <Text style={styles.terracottaPillBtnText}>Ir a Salas</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      rooms.map((room) => (
                        <TouchableOpacity
                          key={room.id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 8,
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                          }}
                          onPress={() => {
                            setShowRoomInviteModal(false);
                            handleSendChat({ roomId: room.id });
                          }}
                        >
                          <Image
                            source={{ uri: room.book.coverUrl }}
                            style={{ width: 38, height: 52, borderRadius: 6 }}
                          />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text
                              style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}
                              numberOfLines={1}
                            >
                              {room.name}
                            </Text>
                            <Text style={{ fontSize: 11, color: colors.muted }} numberOfLines={1}>
                              {room.book.title} • {room.isPrivate ? 'Privada' : 'Pública'}
                            </Text>
                          </View>
                          <View style={styles.acceptPillBtn}>
                            <Text style={styles.acceptPillBtnText}>Enviar</Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    )}
                  </ScrollView>
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { marginTop: 12 }]}
                    onPress={() => setShowRoomInviteModal(false)}
                  >
                    <Text style={styles.secondaryBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* MODAL ENVIAR O GRABAR AUDIO DESDE EL CHAT */}
            <ChatAudioPickerModal
              visible={showAudioPickerModal}
              onClose={() => setShowAudioPickerModal(false)}
              onSelectAudio={(audioPayload) => {
                handleSendChat({ fileAttachment: audioPayload });
              }}
            />

            {/* MODAL EDITAR PUBLICACIÓN */}
            <Modal
              visible={Boolean(editingPost)}
              transparent
              animationType="fade"
              onRequestClose={() => {
                if (!savingPost) {
                  setEditingPost(null);
                  setEditPostError(null);
                }
              }}
            >
              <View style={styles.modalOverlay}>
                <View style={[styles.modalCard, { maxHeight: '88%' }]}>
                  <Text style={styles.subScreenSerifTitle}>Editar Publicación</Text>
                  <ScrollView
                    style={{ marginTop: 10 }}
                    showsVerticalScrollIndicator={false}
                  >
                    {editPostError ? (
                      <Text style={[styles.errorBanner, { marginBottom: 10 }]}>
                        {editPostError}
                      </Text>
                    ) : null}

                    {editPostImage ? (
                      <View style={{ position: 'relative', marginBottom: 12 }}>
                        <Image
                          source={{ uri: editPostImage }}
                          style={{ width: '100%', height: 200, borderRadius: 12 }}
                          resizeMode="cover"
                        />
                        <TouchableOpacity
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: 'rgba(15,23,42,0.72)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onPress={() => setEditPostImage(null)}
                        >
                          <Icon name="close" size={14} color={colors.white} />
                        </TouchableOpacity>
                      </View>
                    ) : null}

                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                      <TouchableOpacity
                        style={[styles.outlineTerracottaPill, { flex: 1, alignItems: 'center' }]}
                        onPress={handlePickEditPostGallery}
                        disabled={savingPost}
                      >
                        <Text style={styles.outlineTerracottaPillText}>
                          {editPostImage ? '🖼️ Cambiar foto' : '🖼️ Añadir foto'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.outlineTerracottaPill, { flex: 1, alignItems: 'center' }]}
                        onPress={handlePickEditPostCamera}
                        disabled={savingPost}
                      >
                        <Text style={styles.outlineTerracottaPillText}>📷 Cámara</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.authFieldLabel}>Texto de la publicación</Text>
                    <TextInput
                      style={[
                        styles.authInputWhite,
                        { minHeight: 92, textAlignVertical: 'top', paddingTop: 10 },
                      ]}
                      multiline
                      value={editPostContent}
                      onChangeText={setEditPostContent}
                      placeholder="Escribe tu opinión o comentario..."
                      placeholderTextColor={colors.placeholder}
                    />
                  </ScrollView>

                  <View style={[styles.modalActionsRow, { marginTop: 14 }]}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, styles.modalHalfBtn]}
                      onPress={() => {
                        if (!savingPost) {
                          setEditingPost(null);
                          setEditPostError(null);
                        }
                      }}
                      disabled={savingPost}
                    >
                      <Text style={styles.secondaryBtnText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        styles.modalHalfBtn,
                        savingPost && { opacity: 0.7 },
                      ]}
                      onPress={handleSaveEditPost}
                      disabled={savingPost}
                    >
                      {savingPost ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Guardar</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* MODAL CONFIRMAR ELIMINAR PUBLICACIÓN */}
            <Modal
              visible={Boolean(postToDelete)}
              transparent
              animationType="fade"
              onRequestClose={() => {
                if (!deletingPost) {
                  setPostToDelete(null);
                  setDeletePostError(null);
                }
              }}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Eliminar Publicación</Text>
                  <Text style={[styles.mutedText, { marginVertical: 12, textAlign: 'center' }]}>
                    ¿Seguro que quieres eliminar esta publicación? Esta acción no se puede deshacer.
                  </Text>
                  {deletePostError ? (
                    <Text style={[styles.errorBanner, { marginBottom: 10 }]}>
                      {deletePostError}
                    </Text>
                  ) : null}
                  <View style={styles.modalActionsRow}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, styles.modalHalfBtn]}
                      onPress={() => {
                        if (!deletingPost) {
                          setPostToDelete(null);
                          setDeletePostError(null);
                        }
                      }}
                      disabled={deletingPost}
                    >
                      <Text style={styles.secondaryBtnText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        styles.modalHalfBtn,
                        { backgroundColor: colors.danger },
                        deletingPost && { opacity: 0.7 },
                      ]}
                      onPress={handleConfirmDeletePost}
                      disabled={deletingPost}
                    >
                      {deletingPost ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Eliminar</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* MODAL CÁMARA EN VIVO PARA WEB (PUBLICAR, CHAT Y EDITAR PUBLICACIÓN) */}
            <WebCameraModal
              visible={webCameraTarget !== null}
              onClose={() => setWebCameraTarget(null)}
              onCapture={(dataUrl) => {
                if (webCameraTarget === 'PUBLISH') {
                  setGalleryList((prev) => [dataUrl, ...prev.filter((u) => u !== dataUrl)]);
                  setSelectedPostImg(dataUrl);
                } else if (webCameraTarget === 'CHAT') {
                  handleSendChat({ imageUrl: dataUrl });
                } else if (webCameraTarget === 'EDIT_POST') {
                  setEditPostImage(dataUrl);
                }
              }}
            />

            {/* MODAL RECUPERAR CONTRASEÑA */}
            <Modal
              visible={showForgotModal}
              transparent
              animationType="fade"
              onRequestClose={() => setShowForgotModal(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Recuperar Contraseña</Text>
                  <Text style={[styles.mutedText, { marginTop: 4, marginBottom: 10 }]}>
                    {forgotStep === 'EMAIL'
                      ? 'Te enviaremos un código de verificación desde hola@oscarmangutdev.es a tu correo.'
                      : 'Introduce el código recibido en tu correo y tu nueva contraseña.'}
                  </Text>

                  {forgotErrorMsg ? (
                    <Text style={[styles.errorBanner, { marginBottom: 8 }]}>{forgotErrorMsg}</Text>
                  ) : null}
                  {forgotStatusMsg ? (
                    <Text
                      style={[
                        styles.errorBanner,
                        { backgroundColor: colors.sageSoft, color: colors.sage, marginBottom: 8 },
                      ]}
                    >
                      {forgotStatusMsg}
                    </Text>
                  ) : null}

                  {forgotStep === 'EMAIL' ? (
                    <>
                      <Text style={styles.authFieldLabel}>Correo electrónico</Text>
                      <TextInput
                        style={styles.authInputWhite}
                        value={forgotEmail}
                        onChangeText={setForgotEmail}
                        autoCapitalize="none"
                        placeholder="tu@correo.com"
                      />
                      <View style={styles.modalActionsRow}>
                        <TouchableOpacity
                          style={[styles.secondaryBtn, styles.modalHalfBtn]}
                          onPress={() => setShowForgotModal(false)}
                        >
                          <Text style={styles.secondaryBtnText}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.primaryBtn, styles.modalHalfBtn]}
                          onPress={handleSendForgotCode}
                          disabled={forgotLoading}
                        >
                          <Text style={styles.primaryBtnText}>
                            {forgotLoading ? 'Enviando...' : 'Enviar correo'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={styles.authFieldLabel}>Código recibido (6 dígitos)</Text>
                      <TextInput
                        style={styles.authInputWhite}
                        value={resetCodeInput}
                        onChangeText={setResetCodeInput}
                        keyboardType="numeric"
                        placeholder="123456"
                      />
                      <Text style={styles.authFieldLabel}>Nueva contraseña</Text>
                      <TextInput
                        style={styles.authInputWhite}
                        value={newResetPassword}
                        onChangeText={setNewResetPassword}
                        secureTextEntry
                        placeholder="Mínimo 4 caracteres"
                      />
                      <View style={styles.modalActionsRow}>
                        <TouchableOpacity
                          style={[styles.secondaryBtn, styles.modalHalfBtn]}
                          onPress={() => setForgotStep('EMAIL')}
                        >
                          <Text style={styles.secondaryBtnText}>Volver</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.primaryBtn, styles.modalHalfBtn]}
                          onPress={handleResetPasswordSubmit}
                          disabled={forgotLoading}
                        >
                          <Text style={styles.primaryBtnText}>
                            {forgotLoading ? 'Guardando...' : 'Cambiar'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </View>
              </View>
            </Modal>

            {/* MODAL EDITAR SALA */}
            <Modal visible={Boolean(editingRoom)} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
                    <Text style={styles.subScreenSerifTitle}>Editar Sala de Lectura</Text>
                    {editRoomError ? (
                      <Text style={[styles.errorBanner, { marginTop: 10 }]}>{editRoomError}</Text>
                    ) : null}

                    <Text style={styles.authFieldLabel}>Nombre de la sala</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editRoomName}
                      onChangeText={(t) => {
                        setEditRoomName(t);
                        if (editRoomError) setEditRoomError(null);
                      }}
                      placeholder="Ej. Tertulia Rayuela"
                    />

                    <Text style={styles.authFieldLabel}>Libro asociado</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editRoomBook}
                      onChangeText={(t) => {
                        setEditRoomBook(t);
                        if (editRoomError) setEditRoomError(null);
                      }}
                      placeholder="Ej. Rayuela"
                    />

                    <Text style={styles.authFieldLabel}>Autor del libro</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editRoomAuthor}
                      onChangeText={setEditRoomAuthor}
                      placeholder="Ej. Julio Cortázar"
                    />

                    <Text style={styles.authFieldLabel}>Progreso / Capítulo</Text>
                    <TextInput
                      style={styles.authInputWhite}
                      value={editRoomChapter}
                      onChangeText={setEditRoomChapter}
                      placeholder="Ej. Lectura en curso • Capítulo 3"
                    />

                    <Text style={styles.authFieldLabel}>Descripción</Text>
                    <TextInput
                      style={[styles.authInputWhite, { minHeight: 70, textAlignVertical: 'top' }]}
                      value={editRoomDescription}
                      onChangeText={setEditRoomDescription}
                      placeholder="Describe brevemente el tema de la sala..."
                      multiline
                    />

                    <Text style={styles.authFieldLabel}>Tipo de sala</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        style={[
                          styles.filterTabPill,
                          !editRoomPrivate && styles.filterTabPillActive,
                          { flex: 1, marginRight: 0, alignItems: 'center', paddingVertical: 10 },
                        ]}
                        onPress={() => setEditRoomPrivate(false)}
                      >
                        <Text
                          style={[
                            styles.filterTabPillText,
                            !editRoomPrivate && styles.filterTabPillTextActive,
                          ]}
                        >
                          🌐 Sala Pública
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.filterTabPill,
                          editRoomPrivate && styles.filterTabPillActive,
                          { flex: 1, marginRight: 0, alignItems: 'center', paddingVertical: 10 },
                        ]}
                        onPress={() => setEditRoomPrivate(true)}
                      >
                        <Text
                          style={[
                            styles.filterTabPillText,
                            editRoomPrivate && styles.filterTabPillTextActive,
                          ]}
                        >
                          🔒 Sala Privada
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.modalActionsRow}>
                      <TouchableOpacity
                        style={[styles.secondaryBtn, styles.modalHalfBtn]}
                        onPress={() => {
                          if (!savingRoom) {
                            setEditingRoom(null);
                            setEditRoomError(null);
                          }
                        }}
                        disabled={savingRoom}
                      >
                        <Text style={styles.secondaryBtnText}>Cancelar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.primaryBtn,
                          styles.modalHalfBtn,
                          savingRoom && { opacity: 0.7 },
                        ]}
                        onPress={handleSaveEditRoom}
                        disabled={savingRoom}
                      >
                        {savingRoom ? (
                          <ActivityIndicator size="small" color={colors.white} />
                        ) : (
                          <Text style={styles.primaryBtnText}>Guardar</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                </View>
              </View>
            </Modal>

            {/* MODAL CONFIRMAR ELIMINAR SALA */}
            <Modal visible={Boolean(roomToDelete)} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Eliminar Sala</Text>
                  <Text style={[styles.mutedText, { marginVertical: 12, textAlign: 'center' }]}>
                    ¿Seguro que deseas eliminar la sala "{roomToDelete?.name}"? Esta acción no se puede deshacer.
                  </Text>
                  {deleteRoomError ? (
                    <Text style={[styles.errorBanner, { marginBottom: 10 }]}>{deleteRoomError}</Text>
                  ) : null}
                  <View style={styles.modalActionsRow}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, styles.modalHalfBtn]}
                      onPress={() => {
                        if (!deletingRoom) {
                          setRoomToDelete(null);
                          setDeleteRoomError(null);
                        }
                      }}
                      disabled={deletingRoom}
                    >
                      <Text style={styles.secondaryBtnText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        styles.modalHalfBtn,
                        { backgroundColor: colors.danger },
                        deletingRoom && { opacity: 0.7 },
                      ]}
                      onPress={handleConfirmDeleteRoom}
                      disabled={deletingRoom}
                    >
                      {deletingRoom ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Eliminar</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* MODAL INSTALAR PWA EN APPLE / iOS */}
            <Modal visible={showIosDownloadModal} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <View style={{ alignItems: 'center', marginBottom: 10 }}>
                    <View style={styles.iosModalIconBadge}>
                      <Icon name="apple" size={26} color="#FFFFFF" />
                    </View>
                    <Text style={styles.subScreenSerifTitle}>PWA para Apple (iOS)</Text>
                  </View>

                  {isStandalonePwa ? (
                    <Text style={[styles.mutedText, { textAlign: 'center', marginBottom: 14 }]}>
                      ¡Ya tienes instalada y abierta la PWA de AmigoLector en tu dispositivo!
                    </Text>
                  ) : (
                    <>
                      <Text style={[styles.mutedText, { textAlign: 'center', marginBottom: 12 }]}>
                        Instala AmigoLector como app a pantalla completa en tu iPhone o iPad sin
                        pasar por la App Store:
                      </Text>
                      <View style={styles.iosStepsBox}>
                        <Text style={styles.iosStepLine}>
                          1. Abre https://amigolector.vercel.app en Safari.
                        </Text>
                        <Text style={styles.iosStepLine}>
                          2. Toca el botón Compartir (cuadrado con flecha hacia arriba).
                        </Text>
                        <Text style={styles.iosStepLine}>
                          3. Elige «Añadir a pantalla de inicio» y pulsa Añadir.
                        </Text>
                      </View>

                      {deferredPwaPrompt ? (
                        <TouchableOpacity
                          style={[styles.primaryBtn, { marginTop: 12 }]}
                          onPress={async () => {
                            try {
                              await deferredPwaPrompt.prompt();
                              await deferredPwaPrompt.userChoice;
                            } catch {
                              // ignore
                            }
                            setDeferredPwaPrompt(null);
                            setShowIosDownloadModal(false);
                          }}
                        >
                          <Text style={styles.primaryBtnText}>Instalar PWA ahora</Text>
                        </TouchableOpacity>
                      ) : null}

                      {Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard ? (
                        <TouchableOpacity
                          style={[styles.secondaryBtn, { marginTop: 10 }]}
                          onPress={() => {
                            navigator.clipboard
                              .writeText('https://amigolector.vercel.app')
                              .then(() => setPwaLinkCopied(true))
                              .catch(() => {});
                          }}
                        >
                          <Text style={styles.secondaryBtnText}>
                            {pwaLinkCopied ? '✓ Enlace copiado para Safari' : 'Copiar enlace para Safari'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </>
                  )}

                  <TouchableOpacity
                    style={[styles.primaryBtn, { marginTop: 12 }]}
                    onPress={() => setShowIosDownloadModal(false)}
                  >
                    <Text style={styles.primaryBtnText}>Cerrar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* MODAL CONFIRMAR DARSE DE BAJA */}
            <Modal visible={showDeleteAccountConfirm} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Darme de baja</Text>
                  <Text style={[styles.mutedText, { marginVertical: 12, textAlign: 'center', lineHeight: 20 }]}>
                    ¿Seguro que quieres darte de baja en AmigoLector? Se eliminarán de forma
                    permanente tu perfil, libros, publicaciones, chats y salas creadas. Esta acción
                    no se puede deshacer.
                  </Text>
                  {deleteAccountError ? (
                    <Text style={[styles.errorBanner, { marginBottom: 10 }]}>
                      {deleteAccountError}
                    </Text>
                  ) : null}
                  <View style={styles.modalActionsRow}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, styles.modalHalfBtn]}
                      onPress={() => {
                        if (!deletingAccount) {
                          setShowDeleteAccountConfirm(false);
                          setDeleteAccountError(null);
                        }
                      }}
                      disabled={deletingAccount}
                    >
                      <Text style={styles.secondaryBtnText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        styles.modalHalfBtn,
                        { backgroundColor: colors.danger },
                        deletingAccount && { opacity: 0.7 },
                      ]}
                      onPress={handleConfirmDeleteAccount}
                      disabled={deletingAccount}
                    >
                      {deletingAccount ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Sí, darme de baja</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* MODAL CONFIRMAR CERRAR SESIÓN */}
            <Modal visible={showLogoutConfirm} transparent animationType="fade">
              <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                  <Text style={styles.subScreenSerifTitle}>Cerrar Sesión</Text>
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

            {showSplash && (
              <SplashAnimation
                isAppReady={bootReady}
                onFinish={() => setShowSplash(false)}
              />
            )}
          </View>
        </View>
      </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    ...(Platform.OS === 'web' ? ({ height: '100vh' } as any) : {}),
    backgroundColor: Platform.OS === 'web' ? '#EDE6DA' : colors.background,
    alignItems: 'center',
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : '100%',
    backgroundColor: colors.background,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  centerBox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 36,
  },

  /* Auth (01_login & 09_registro) */
  authScroll: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  loginBookLogoWrap: {
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBookLogoImg: {
    width: 86,
    height: 86,
  },
  registerBookLogoImg: {
    width: 64,
    height: 64,
  },
  brandInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallBrandLogoImg: {
    width: 24,
    height: 24,
  },
  authBrandTitle: {
    fontSize: 34,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  authBrandSub: {
    fontSize: 15,
    color: colors.inkSoft,
    marginTop: 6,
    marginBottom: 24,
  },
  authCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  authFieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 12,
    marginBottom: 6,
  },
  authInput: {
    backgroundColor: '#F4F0E8',
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: colors.ink,
  },
  authInputWhite: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 14,
    color: colors.ink,
  },
  passwordInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F0E8',
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 10,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    height: 46,
    justifyContent: 'center',
  },
  loginOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rememberCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#C5B8A5',
    backgroundColor: '#F4F0E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberCheckboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  rememberText: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: '500',
  },
  forgotText: {
    fontSize: 13,
    color: colors.ink,
  },
  authPrimaryPillBtn: {
    backgroundColor: '#B84E27',
    height: 48,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  authPrimaryPillText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    marginHorizontal: 12,
    fontSize: 13,
    color: colors.inkSoft,
  },
  googlePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    gap: 10,
  },
  googlePillText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  bottomSwitchText: {
    fontSize: 14,
    color: colors.ink,
  },
  bottomSwitchBold: {
    fontWeight: '700',
    color: colors.ink,
  },
  squareBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Headers & Typography */
  editorialTopWrap: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 8,
  },
  muroTopIconsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 16,
    marginBottom: 4,
  },
  iconHitBox: {
    padding: 4,
    position: 'relative',
  },
  bellDotBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  bellCountBadge: {
    position: 'absolute',
    top: -3,
    right: -5,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#C84B31',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  bellCountBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  displaySerifTitle: {
    fontSize: 32,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
    lineHeight: 38,
  },
  sectionHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
  },
  subScreenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  subScreenSerifTitle: {
    fontSize: 21,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  terracottaPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#B84E27',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    gap: 6,
  },
  terracottaPillBtnSm: {
    backgroundColor: '#B84E27',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  terracottaPillBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },

  /* 02_Muro Cards */
  feedCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  feedAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomEditIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomDeleteIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMd: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
  },
  feedAuthorName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  feedAuthorSub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 1,
  },
  muroBookFeatureRow: {
    flexDirection: 'row',
    marginTop: 14,
    alignItems: 'center',
  },
  muroBookCoverLg: {
    width: 100,
    height: 144,
    borderRadius: 10,
    backgroundColor: colors.surfaceSecondary,
  },
  muroBookTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.ink,
  },
  amberStarsRow: {
    fontSize: 18,
    color: '#D99B26',
    marginVertical: 6,
  },
  muroBookQuote: {
    fontSize: 15,
    color: colors.ink,
    lineHeight: 22,
  },
  muroPostCaption: {
    fontSize: 15,
    color: colors.ink,
    marginTop: 12,
    lineHeight: 22,
  },
  muroPostPhoto: {
    width: '100%',
    height: 195,
    borderRadius: 14,
    marginTop: 12,
    backgroundColor: colors.surfaceSecondary,
  },
  feedFooterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 14,
    paddingTop: 12,
  },

  /* 06_Libros */
  whiteSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 999,
    paddingLeft: 16,
    paddingRight: 6,
    height: 44,
  },
  searchPillInput: {
    flex: 1,
    marginRight: 8,
    fontSize: 14,
    color: colors.ink,
  },
  searchTriggerBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabPill: {
    backgroundColor: '#EBE4D8',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 10,
  },
  filterTabPillActive: {
    backgroundColor: '#B84E27',
  },
  filterTabPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  filterTabPillTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  bookListCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    alignItems: 'center',
  },
  bookCardCoverLg: {
    width: 82,
    height: 118,
    borderRadius: 8,
    backgroundColor: colors.surfaceSecondary,
  },
  bookCardSerifTitle: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  bookCardAuthor: {
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: 2,
  },
  bookStatusMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 10,
  },
  bookStateBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bookStateBadgeText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  bookPagesMeta: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: '500',
  },
  amberStarsSm: {
    fontSize: 16,
    color: '#D99B26',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#EBE4D8',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#B84E27',
  },

  /* 05_Publicar & Galería */
  publishHeroWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  publishHeroBox: {
    width: 240,
    height: 240,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  publishHeroImg: {
    width: '100%',
    height: '100%',
  },
  publishOverlayTopRight: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  publishOverlayBottomRight: {
    position: 'absolute',
    bottom: 10,
    right: 10,
  },
  frostedPill: {
    backgroundColor: 'rgba(250, 247, 242, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  frostedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  frostedCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(250, 247, 242, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 12,
  },
  gallerySerifHeading: {
    fontSize: 21,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  outlineTerracottaPill: {
    borderWidth: 1.5,
    borderColor: '#B84E27',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  outlineTerracottaPillText: {
    color: '#B84E27',
    fontWeight: '700',
    fontSize: 13,
  },
  roundedGrid3: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  roundedGridTile: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 5,
    position: 'relative',
  },
  dashedUploadBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#B84E27',
    backgroundColor: '#FBF9F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dashedUploadText: {
    color: '#B84E27',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  roundedGridImg: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    backgroundColor: colors.surfaceSecondary,
  },
  selectedCheckCircle: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#C85A32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBoldHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  captionCleanInput: {
    fontSize: 14,
    color: colors.ink,
    minHeight: 46,
    marginTop: 6,
  },
  cleanTagPill: {
    backgroundColor: '#F4F0E8',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 8,
  },
  cleanTagPillText: {
    fontSize: 12,
    color: colors.ink,
    fontWeight: '600',
  },

  /* 07_Amigos */
  friendsTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    gap: 12,
  },
  friendTabPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  friendTabPlainText: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '600',
  },
  smallCountPill: {
    backgroundColor: '#B84E27',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  smallCountPillText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  subSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 10,
  },
  friendCardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  avatarLgSm: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surfaceSecondary,
  },
  friendNameText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  friendSubText: {
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 2,
  },
  requestIconActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  acceptCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ignoreCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FDECEC',
    borderWidth: 1,
    borderColor: '#F5C2C2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptPillBtn: {
    backgroundColor: '#B84E27',
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 999,
    alignItems: 'center',
  },
  acceptPillBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  rejectPillBtn: {
    borderWidth: 1,
    borderColor: '#B84E27',
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
    alignItems: 'center',
  },
  rejectPillBtnText: {
    color: '#B84E27',
    fontWeight: '600',
    fontSize: 13,
  },
  friendIconCol: {
    alignItems: 'center',
    gap: 3,
  },
  friendIconLabel: {
    fontSize: 11,
    color: colors.ink,
  },

  /* 03_Salas de Lectura */
  roomFilterPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 10,
  },
  roomCardBox: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  roomBookCover: {
    width: 72,
    height: 104,
    borderRadius: 8,
    backgroundColor: colors.surfaceSecondary,
  },
  roomCardSerifTitle: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  liveSageBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#768B75',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 8,
  },
  liveSageBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  roomCardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  avatarStackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  stackAvatarMore: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  stackAvatarMoreText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  joinRoomPillBtn: {
    backgroundColor: '#B84E27',
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: 999,
  },
  joinRoomPillText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  miniChatFloatCard: {
    position: 'absolute',
    right: 16,
    bottom: 14,
    width: 220,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  miniChatDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.sage,
    marginRight: 6,
  },
  miniChatHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink,
  },
  miniBubbleDark: {
    alignSelf: 'flex-end',
    backgroundColor: colors.ink,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 6,
  },
  miniBubbleDarkText: {
    color: colors.white,
    fontSize: 10,
  },
  miniBubbleLightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniChatAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  miniBubbleLight: {
    flex: 1,
    backgroundColor: '#F4ECE1',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  miniBubbleLightText: {
    color: colors.ink,
    fontSize: 10,
  },

  /* 10_Detalle de Sala */
  roomDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  roomDetailSagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#BCC8B9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
    marginTop: 4,
  },
  roomDetailSageText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.ink,
  },
  roomBookBannerCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chapterPillBox: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F2ECE1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
    marginTop: 8,
  },
  chapterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.ink,
  },
  timelineItemRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  timelineAvatarCol: {
    alignItems: 'center',
  },
  timelineLine: {
    flex: 1,
    width: 1.5,
    backgroundColor: '#D8CFC2',
    marginTop: 6,
  },
  timelineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  timelineTime: {
    fontSize: 12,
    color: colors.muted,
  },
  timelineBubbleCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timelineMsgText: {
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  floatingComposerWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  floatingComposerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingLeft: 16,
    paddingRight: 6,
    height: 48,
    gap: 10,
  },
  floatingComposerInput: {
    flex: 1,
    fontSize: 13,
    color: colors.ink,
  },
  sendRoundBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#B84E27',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* 08_Chat */
  chatTopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chatHeaderAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  onlineGreenDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.sage,
    borderWidth: 2,
    borderColor: colors.background,
  },
  chatHeaderSerifName: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  chatHeaderSub: {
    fontSize: 13,
    color: colors.muted,
  },
  chatCleanBubble: {
    maxWidth: '82%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  chatCleanBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatCleanBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: '#B84E27',
  },
  chatCleanText: {
    fontSize: 15,
    color: colors.ink,
    lineHeight: 21,
  },
  chatInviteCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
    alignItems: 'center',
  },
  chatInviteCover: {
    width: 74,
    height: 108,
    borderRadius: 8,
  },
  chatInviteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    lineHeight: 20,
  },
  chatInviteSageBtn: {
    backgroundColor: '#566F5B',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  chatInviteSageBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  chatBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  chatPillInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 46,
    fontSize: 14,
    color: colors.ink,
  },
  chatSendCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#B84E27',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* 04_Perfil */
  perfilTopBrandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallSerifBrand: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  profileIdentityCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 52,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: 42,
    position: 'relative',
  },
  overlappingAvatarWrap: {
    position: 'absolute',
    top: -42,
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#B84E27',
    padding: 3,
    backgroundColor: colors.surface,
  },
  overlappingAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  profileTitleName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
  },
  profileSubHandle: {
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: 2,
  },
  profileCleanBio: {
    fontSize: 13,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 8,
  },
  editProfileOutlinePill: {
    borderWidth: 1.5,
    borderColor: '#B84E27',
    paddingHorizontal: 22,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 12,
  },
  editProfileOutlineText: {
    color: '#B84E27',
    fontWeight: '700',
    fontSize: 13,
  },
  unifiedStatsCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  unifiedStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  unifiedStatDivider: {
    width: 1,
    backgroundColor: colors.border,
  },
  unifiedStatNum: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
  },
  unifiedStatLabel: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  woodBookcaseOuter: {
    backgroundColor: '#A47852',
    borderRadius: 10,
    paddingTop: 14,
    paddingHorizontal: 12,
    borderWidth: 3,
    borderColor: '#8B623F',
  },
  woodBookcaseShelfRow: {
    gap: 12,
    paddingBottom: 4,
  },
  woodShelfBook: {
    width: 62,
    height: 92,
    borderRadius: 4,
  },
  woodBookcaseLedge: {
    height: 10,
    backgroundColor: '#7A5434',
    marginHorizontal: -12,
  },

  /* 11_Editar Perfil */
  editAvatarLg: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  editAvatarCameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#B84E27',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoPill: {
    marginTop: 10,
    backgroundColor: '#F4F0E8',
    borderWidth: 1,
    borderColor: '#D8CFC2',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
  },
  changePhotoPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D8CFC2',
    borderRadius: 10,
    overflow: 'hidden',
    height: 44,
  },
  stepperBtn: {
    width: 48,
    height: '100%',
    backgroundColor: '#EAE2D6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  stepperValueBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  stepperValueText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  genresWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  solidGenrePill: {
    backgroundColor: '#B84E27',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  solidGenrePillText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  addGenreOutlinePill: {
    borderWidth: 1.5,
    borderColor: '#B84E27',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addGenreOutlineText: {
    color: '#B84E27',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Bottom Navigation & Modals */
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  navItem: {
    alignItems: 'center',
    gap: 3,
  },
  navLabel: {
    fontSize: 11,
    color: colors.ink,
    fontWeight: '500',
  },
  navLabelActive: {
    color: '#B84E27',
    fontWeight: '700',
  },
  fabPlusBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#B84E27',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#B84E27',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  getAppCard: {
    marginTop: 22,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  getAppTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.ink,
    textAlign: 'center',
  },
  getAppSubtitle: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  getAppButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  storeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#111827',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  storeBtnTextCol: {
    alignItems: 'flex-start',
  },
  storeBtnOverline: {
    fontSize: 10,
    color: '#CBD5E1',
    lineHeight: 12,
  },
  storeBtnBrand: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  iosModalIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  iosStepsBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 6,
  },
  iosStepLine: {
    fontSize: 13,
    color: colors.ink,
    lineHeight: 18,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E5B8B4',
    borderRadius: radius.lg,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  deleteAccountText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  dangerLogoutBtn: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.lg,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  dangerLogoutText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: '#B84E27',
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
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: 10,
    borderRadius: radius.sm,
    fontSize: 12,
    fontWeight: '600',
  },
  mutedText: {
    fontSize: 13,
    color: colors.muted,
  },
});
