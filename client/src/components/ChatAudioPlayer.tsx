import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { File as ExpoFile, Paths } from 'expo-file-system';
import { colors } from '../theme/theme';

interface ChatAudioPlayerProps {
  name: string;
  size: string;
  dataUrl?: string;
  durationSec?: number;
  isMine: boolean;
}

function formatSec(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ChatAudioPlayer({
  name,
  size,
  dataUrl,
  durationSec,
  isMine,
}: ChatAudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const playerRef = useRef<AudioPlayer | null>(null);
  const cachedUriRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.pause();
        playerRef.current?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : colors.surface,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.emoji}>🎧</Text>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isMine ? colors.white : colors.ink }]}
              numberOfLines={1}
            >
              {name}
            </Text>
            <Text
              style={[
                styles.meta,
                { color: isMine ? 'rgba(255,255,255,0.82)' : colors.muted },
              ]}
            >
              {size}
              {durationSec ? ` • ${formatSec(durationSec)}` : ''} • Audio
            </Text>
          </View>
        </View>
        {dataUrl ? (
          <View style={{ marginTop: 8, width: '100%' }}>
            {React.createElement('audio', {
              controls: true,
              src: dataUrl,
              preload: 'metadata',
              style: { width: '100%', height: 34, borderRadius: 8 },
            })}
          </View>
        ) : null}
      </View>
    );
  }

  const handleTogglePlay = async () => {
    if (!dataUrl || loading) return;
    try {
      if (playing && playerRef.current) {
        playerRef.current.pause();
        setPlaying(false);
        return;
      }

      setLoading(true);
      if (!cachedUriRef.current) {
        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
        const safeName = (name || 'audio.m4a').replace(/[^a-zA-Z0-9._-]/g, '_');
        const tempFile = new ExpoFile(Paths.cache, `play_${Date.now()}_${safeName}`);
        await tempFile.write(base64, { encoding: 'base64' });
        cachedUriRef.current = tempFile.uri;
      }

      if (!playerRef.current) {
        const player = createAudioPlayer(cachedUriRef.current);
        player.addListener('playbackStatusUpdate', (status: any) => {
          if (status?.didJustFinish) {
            setPlaying(false);
            try {
              player.seekTo(0);
            } catch {
              // ignore
            }
          }
        });
        playerRef.current = player;
      }

      playerRef.current.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handleTogglePlay}
      style={[
        styles.card,
        {
          backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : colors.surface,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.playBtn,
            { backgroundColor: isMine ? colors.white : colors.primary },
          ]}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: '800',
              color: isMine ? colors.primary : colors.white,
            }}
          >
            {loading ? '…' : playing ? '❚❚' : '▶'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[styles.title, { color: isMine ? colors.white : colors.ink }]}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text
            style={[
              styles.meta,
              { color: isMine ? 'rgba(255,255,255,0.82)' : colors.muted },
            ]}
          >
            {playing ? 'Reproduciendo...' : `${size}${durationSec ? ` • ${formatSec(durationSec)}` : ''} • Toca para reproducir`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 10,
    borderRadius: 12,
    marginBottom: 6,
    minWidth: 205,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emoji: {
    fontSize: 22,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  meta: {
    fontSize: 11,
    marginTop: 2,
  },
});
