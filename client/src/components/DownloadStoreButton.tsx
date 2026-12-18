import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from './Icon';

interface DownloadStoreButtonProps {
  platform: 'android' | 'apple';
  overline: string;
  brand: string;
  loadingLabel: string;
  doneLabel: string;
  fillColor: string;
  onStart?: () => void;
  onComplete?: () => void;
}

export function DownloadStoreButton({
  platform,
  overline,
  brand,
  loadingLabel,
  doneLabel,
  fillColor,
  onStart,
  onComplete,
}: DownloadStoreButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'filling' | 'done'>('idle');
  const [percent, setPercent] = useState(0);
  const fillAnim = useRef(new Animated.Value(0)).current;
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const listenerId = fillAnim.addListener(({ value }) => {
      setPercent(Math.round(value * 100));
    });
    return () => {
      fillAnim.removeListener(listenerId);
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, [fillAnim]);

  const handlePress = () => {
    if (phase === 'filling') return;
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    setPhase('filling');
    setPercent(0);
    fillAnim.setValue(0);

    // Disparar descarga/acción inmediatamente dentro del gesto del usuario
    if (onStart) {
      onStart();
    }

    Animated.sequence([
      Animated.timing(fillAnim, {
        toValue: 0.72,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(fillAnim, {
        toValue: 1,
        duration: 460,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (!finished) return;
      setPhase('done');
      if (onComplete) {
        onComplete();
      }
      resetTimerRef.current = setTimeout(() => {
        fillAnim.setValue(0);
        setPercent(0);
        setPhase('idle');
      }, 1500);
    });
  };

  const fillWidth = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const isActive = phase !== 'idle';

  return (
    <TouchableOpacity
      style={styles.button}
      activeOpacity={0.88}
      onPress={handlePress}
      disabled={phase === 'filling'}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fillLayer,
          {
            width: fillWidth,
            backgroundColor: fillColor,
          },
        ]}
      />

      <View style={styles.contentRow}>
        {platform === 'android' ? (
          <Icon name="android" size={24} />
        ) : (
          <Icon name="apple" size={22} color="#FFFFFF" />
        )}

        <View style={styles.textCol}>
          <Text style={[styles.overline, isActive && styles.overlineActive]} numberOfLines={1}>
            {phase === 'filling'
              ? loadingLabel
              : phase === 'done'
                ? '✓ Completado'
                : overline}
          </Text>
          <Text style={styles.brand} numberOfLines={1}>
            {phase === 'filling'
              ? `${percent}%`
              : phase === 'done'
                ? doneLabel
                : brand}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#111827',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  fillLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    borderRadius: 14,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 1,
  },
  textCol: {
    alignItems: 'flex-start',
  },
  overline: {
    fontSize: 10,
    color: '#CBD5E1',
    lineHeight: 12,
  },
  overlineActive: {
    color: 'rgba(255, 255, 255, 0.92)',
  },
  brand: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
});
