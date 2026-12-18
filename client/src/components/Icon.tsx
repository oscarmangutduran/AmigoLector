import React from 'react';
import { Image, Platform, Text } from 'react-native';

const GOOGLE_LOGO_IMAGE = require('../../assets/google-logo.png');
const ANDROID_LOGO_IMAGE = require('../../assets/android-logo.png');
const APPLE_LOGO_IMAGE = require('../../assets/apple-logo.png');

export type IconName =
  | 'book-logo'
  | 'search'
  | 'bell'
  | 'heart'
  | 'comment'
  | 'bookmark'
  | 'dots'
  | 'camera'
  | 'layers'
  | 'crop'
  | 'check'
  | 'close'
  | 'plus'
  | 'send'
  | 'gear'
  | 'eye'
  | 'eye-off'
  | 'arrow-left'
  | 'chevron-left'
  | 'lock'
  | 'quote'
  | 'home'
  | 'book'
  | 'users'
  | 'rooms'
  | 'user'
  | 'logout'
  | 'edit'
  | 'trash'
  | 'google'
  | 'android'
  | 'apple';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}

export function Icon({ name, size = 20, color = '#1E293B', filled = false }: IconProps) {
  if (Platform.OS === 'web') {
    const strokeWidth = 1.8;
    const fillVal = filled ? color : 'none';
    let paths: React.ReactNode = null;

    switch (name) {
      case 'book-logo':
        paths = (
          <>
            <path d="M12 6.5V20" />
            <path d="M12 6.5L4 3.5V17L12 20L20 17V3.5L12 6.5Z" />
            <path d="M12 6.5L7.5 2L6 3.5" />
            <path d="M12 6.5L16.5 2L18 3.5" />
          </>
        );
        break;
      case 'search':
        paths = (
          <>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20L16.2 16.2" />
          </>
        );
        break;
      case 'bell':
        paths = (
          <>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </>
        );
        break;
      case 'heart':
        paths = (
          <path
            fill={fillVal}
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
          />
        );
        break;
      case 'comment':
        paths = (
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        );
        break;
      case 'bookmark':
        paths = (
          <path
            fill={fillVal}
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
          />
        );
        break;
      case 'dots':
        paths = (
          <>
            <circle cx="5" cy="12" r="1.5" fill={color} />
            <circle cx="12" cy="12" r="1.5" fill={color} />
            <circle cx="19" cy="12" r="1.5" fill={color} />
          </>
        );
        break;
      case 'camera':
        paths = (
          <>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </>
        );
        break;
      case 'layers':
        paths = (
          <>
            <rect x="8" y="8" width="12" height="12" rx="2" />
            <path d="M4 16V6a2 2 0 0 1 2-2h10" />
          </>
        );
        break;
      case 'crop':
        paths = (
          <>
            <path d="M6 2v14a2 2 0 0 0 2 2h14" />
            <path d="M18 22V8a2 2 0 0 0-2-2H2" />
          </>
        );
        break;
      case 'check':
        paths = <path d="M20 6L9 17l-5-5" strokeWidth={2.5} />;
        break;
      case 'plus':
        paths = (
          <>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </>
        );
        break;
      case 'send':
        paths = (
          <>
            <path d="M22 2L11 13" />
            <path d="M22 2L15 22L11 13L2 9L22 2Z" />
          </>
        );
        break;
      case 'gear':
        paths = (
          <>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </>
        );
        break;
      case 'eye':
        paths = (
          <>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </>
        );
        break;
      case 'eye-off':
        paths = (
          <>
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </>
        );
        break;
      case 'arrow-left':
        paths = (
          <>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </>
        );
        break;
      case 'chevron-left':
        paths = <polyline points="15 18 9 12 15 6" />;
        break;
      case 'lock':
        paths = (
          <>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </>
        );
        break;
      case 'quote':
        paths = (
          <>
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
          </>
        );
        break;
      case 'home':
        paths = (
          <>
            <path
              fill={fillVal}
              d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z"
            />
          </>
        );
        break;
      case 'book':
        paths = (
          <>
            <path
              fill={fillVal}
              d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2V4z"
            />
            <path
              fill={fillVal}
              d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8V4z"
            />
          </>
        );
        break;
      case 'users':
        paths = (
          <>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" fill={fillVal} />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </>
        );
        break;
      case 'rooms':
        paths = (
          <>
            <rect x="3" y="6" width="18" height="14" rx="2" fill={fillVal} />
            <path d="M7 6V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v2" />
          </>
        );
        break;
      case 'user':
        paths = (
          <>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" fill={fillVal} />
          </>
        );
        break;
      case 'logout':
        paths = (
          <>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </>
        );
        break;
      case 'edit':
        paths = (
          <>
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </>
        );
        break;
      case 'trash':
        paths = (
          <>
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </>
        );
        break;
      case 'close':
        paths = (
          <>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </>
        );
        break;
      case 'google':
        return (
          <svg width={size} height={size} viewBox="0 0 48 48">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
        );
      case 'android':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <path
              fill="#3DDC84"
              d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 0 0-8.94 0L5.65 5.67c-.19-.29-.58-.38-.87-.2-.28.18-.37.54-.22.83L6.4 9.48A10.78 10.78 0 0 0 1 18h22a10.78 10.78 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"
            />
          </svg>
        );
      case 'apple':
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <path
              fill={color}
              d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83zM15.96 5.42c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.48-.63.72-1.18 1.89-1.03 3.01 1.09.08 2.21-.53 2.89-1.36z"
            />
          </svg>
        );
    }

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths}
      </svg>
    );
  }

  const nativeGlyphMap: Record<IconName, string> = {
    'book-logo': '📖',
    search: '🔍',
    bell: '🔔',
    heart: filled ? '♥' : '♡',
    comment: '💬',
    bookmark: filled ? '🔖' : '🏷',
    dots: '⋯',
    camera: '📷',
    layers: '🗂',
    crop: '✂',
    check: '✓',
    close: '✕',
    plus: '+',
    send: '➤',
    gear: '⚙',
    eye: '👁',
    'eye-off': '🙈',
    'arrow-left': '←',
    'chevron-left': '‹',
    lock: '🔒',
    quote: '❝',
    home: '⌂',
    book: '📚',
    users: '👥',
    rooms: '🏛',
    user: '👤',
    logout: '↪',
    edit: '✎',
    trash: '🗑',
    google: 'G',
    android: '🤖',
    apple: '',
  };

  if (name === 'google') {
    return (
      <Image
        source={GOOGLE_LOGO_IMAGE}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }

  if (name === 'android') {
    return (
      <Image
        source={ANDROID_LOGO_IMAGE}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }

  if (name === 'apple') {
    return (
      <Image
        source={APPLE_LOGO_IMAGE}
        style={{ width: size, height: size, tintColor: color }}
        resizeMode="contain"
      />
    );
  }

  return (
    <Text
      style={{
        fontSize: size * 0.88,
        color,
        fontWeight: name === 'plus' || name === 'check' || name === 'arrow-left' ? '700' : '500',
        lineHeight: size * 1.05,
      }}
    >
      {nativeGlyphMap[name] || '•'}
    </Text>
  );
}
