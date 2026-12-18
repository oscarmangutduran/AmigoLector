import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme/theme';

const APP_LOGO_IMAGE = require('../../assets/logo.png');

interface SplashAnimationProps {
  isAppReady: boolean;
  onFinish: () => void;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function SplashAnimation({ isAppReady, onFinish }: SplashAnimationProps) {
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;

  const badgeScale = useRef(new Animated.Value(0.55)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const badgeRotate = useRef(new Animated.Value(0)).current;

  const ring1Scale = useRef(new Animated.Value(0.6)).current;
  const ring1Opacity = useRef(new Animated.Value(0.55)).current;
  const ring2Scale = useRef(new Animated.Value(0.5)).current;
  const ring2Opacity = useRef(new Animated.Value(0.4)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(18)).current;
  const lineScaleX = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleTranslateY = useRef(new Animated.Value(10)).current;

  const dot1Y = useRef(new Animated.Value(12)).current;
  const dot1Opacity = useRef(new Animated.Value(0)).current;
  const dot2Y = useRef(new Animated.Value(14)).current;
  const dot2Opacity = useRef(new Animated.Value(0)).current;
  const dot3Y = useRef(new Animated.Value(10)).current;
  const dot3Opacity = useRef(new Animated.Value(0)).current;

  const barScaleX = useRef(new Animated.Value(0.08)).current;

  const introDoneRef = useRef(false);
  const exitedRef = useRef(false);
  const appReadyRef = useRef(isAppReady);
  appReadyRef.current = isAppReady;

  const triggerExit = useRef(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(containerScale, {
        toValue: 1.05,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      onFinish();
    });
  }).current;

  useEffect(() => {
    const entrance = Animated.sequence([
      Animated.parallel([
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 6,
          tension: 75,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(badgeOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(badgeRotate, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ring1Scale, {
          toValue: 1.55,
          duration: 1050,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ring1Opacity, {
          toValue: 0,
          duration: 1050,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(180),
          Animated.parallel([
            Animated.timing(ring2Scale, {
              toValue: 1.85,
              duration: 1050,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(ring2Opacity, {
              toValue: 0,
              duration: 1050,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(240),
          Animated.parallel([
            Animated.timing(titleOpacity, {
              toValue: 1,
              duration: 420,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(titleTranslateY, {
              toValue: 0,
              duration: 460,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(460),
          Animated.timing(lineScaleX, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.sequence([
          Animated.delay(560),
          Animated.parallel([
            Animated.timing(subtitleOpacity, {
              toValue: 1,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(subtitleTranslateY, {
              toValue: 0,
              duration: 420,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(260),
          Animated.parallel([
            Animated.timing(dot1Opacity, {
              toValue: 0.9,
              duration: 380,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(dot1Y, {
              toValue: -18,
              duration: 1200,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(dot2Opacity, {
              toValue: 0.75,
              duration: 420,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(dot2Y, {
              toValue: -24,
              duration: 1300,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(dot3Opacity, {
              toValue: 0.8,
              duration: 460,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(dot3Y, {
              toValue: -16,
              duration: 1250,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
        Animated.timing(barScaleX, {
          toValue: 1,
          duration: 1450,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.delay(220),
    ]);

    entrance.start(() => {
      introDoneRef.current = true;
      if (appReadyRef.current) {
        triggerExit();
      }
    });

    // Garantiza salida máxima en caso de red lenta
    const maxTimer = setTimeout(() => {
      introDoneRef.current = true;
      if (appReadyRef.current) {
        triggerExit();
      }
    }, 2200);

    return () => {
      clearTimeout(maxTimer);
    };
  }, [
    badgeOpacity,
    badgeRotate,
    badgeScale,
    barScaleX,
    dot1Opacity,
    dot1Y,
    dot2Opacity,
    dot2Y,
    dot3Opacity,
    dot3Y,
    lineScaleX,
    ring1Opacity,
    ring1Scale,
    ring2Opacity,
    ring2Scale,
    subtitleOpacity,
    subtitleTranslateY,
    titleOpacity,
    titleTranslateY,
    triggerExit,
  ]);

  useEffect(() => {
    if (isAppReady && introDoneRef.current) {
      triggerExit();
    }
  }, [isAppReady, triggerExit]);

  const spin = badgeRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-10deg', '0deg'],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
    >
      <View style={styles.centerContent}>
        <View style={styles.emblemStage}>
          <Animated.View
            style={[
              styles.haloRing,
              {
                opacity: ring1Opacity,
                transform: [{ scale: ring1Scale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.haloRingSecondary,
              {
                opacity: ring2Opacity,
                transform: [{ scale: ring2Scale }],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.sparkDot,
              styles.sparkDot1,
              { opacity: dot1Opacity, transform: [{ translateY: dot1Y }] },
            ]}
          />
          <Animated.View
            style={[
              styles.sparkDot,
              styles.sparkDot2,
              { opacity: dot2Opacity, transform: [{ translateY: dot2Y }] },
            ]}
          />
          <Animated.View
            style={[
              styles.sparkDot,
              styles.sparkDot3,
              { opacity: dot3Opacity, transform: [{ translateY: dot3Y }] },
            ]}
          />

          <Animated.View
            style={[
              styles.logoBadge,
              {
                opacity: badgeOpacity,
                transform: [{ scale: badgeScale }, { rotate: spin }],
              },
            ]}
          >
            <Image source={APP_LOGO_IMAGE} style={styles.logoImage} resizeMode="contain" />
          </Animated.View>
        </View>

        <Animated.Text
          style={[
            styles.brandTitle,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            },
          ]}
        >
          AmigoLector
        </Animated.Text>

        <Animated.View
          style={[
            styles.accentLine,
            {
              transform: [{ scaleX: lineScaleX }],
            },
          ]}
        />

        <Animated.Text
          style={[
            styles.brandSubtitle,
            {
              opacity: subtitleOpacity,
              transform: [{ translateY: subtitleTranslateY }],
            },
          ]}
        >
          Tu comunidad de lectura
        </Animated.Text>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                transform: [{ scaleX: barScaleX }],
              },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emblemStage: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  haloRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  haloRingSecondary: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1.5,
    borderColor: colors.sage,
    backgroundColor: colors.sageSoft,
  },
  logoBadge: {
    width: 108,
    height: 108,
    borderRadius: 30,
    backgroundColor: '#F9F9F7',
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5A3C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 6,
  },
  logoImage: {
    width: 78,
    height: 78,
  },
  sparkDot: {
    position: 'absolute',
    borderRadius: 999,
  },
  sparkDot1: {
    width: 8,
    height: 8,
    backgroundColor: colors.primary,
    top: 22,
    right: 18,
  },
  sparkDot2: {
    width: 6,
    height: 6,
    backgroundColor: colors.sage,
    top: 30,
    left: 16,
  },
  sparkDot3: {
    width: 7,
    height: 7,
    backgroundColor: '#D99B26',
    bottom: 24,
    right: 12,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  accentLine: {
    width: 68,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
    marginTop: 12,
    marginBottom: 12,
  },
  brandSubtitle: {
    fontSize: 15,
    color: colors.muted,
    letterSpacing: 0.3,
  },
  progressTrack: {
    width: 132,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.surfaceSecondary,
    overflow: 'hidden',
    marginTop: 28,
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
});
