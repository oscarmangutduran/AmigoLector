import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, fonts, radius } from '../theme/theme';

interface WebCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

export function WebCameraModal({ visible, onClose, onCapture }: WebCameraModalProps) {
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    } catch {
      // ignore
    }
    streamRef.current = null;
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch {
        // ignore
      }
    }
    setStreamReady(false);
  };

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') {
      stopCamera();
      setErrorMsg(null);
      setStarting(false);
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      stopCamera();
      setErrorMsg(null);
      setStarting(true);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setErrorMsg(
          'Tu navegador no permite acceso directo a la cámara. Comprueba que estás en HTTPS.'
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false,
          });
        } catch {
          // Fallback sin facingMode (por ejemplo webcams de portátil que no soportan 'environment')
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const attachVideo = () => {
          const el = videoRef.current;
          if (!el) return;
          el.srcObject = stream;
          el.play()
            .then(() => {
              if (!cancelled) {
                setStreamReady(true);
                setStarting(false);
              }
            })
            .catch(() => {
              if (!cancelled) {
                setStreamReady(true);
                setStarting(false);
              }
            });
        };

        // Asegurar que el elemento <video> ya está montado en el DOM
        setTimeout(attachVideo, 60);
      } catch (err: any) {
        if (cancelled) return;
        setStarting(false);
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg('Permiso de cámara denegado. Permite el acceso a la cámara en tu navegador.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg('No se ha detectado ninguna cámara conectada en este dispositivo.');
        } else {
          setErrorMsg('No se pudo abrir la cámara. Comprueba que ninguna otra app la esté usando.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [visible, facingMode]);

  const handleTakePhoto = () => {
    const video = videoRef.current;
    if (!video || typeof document === 'undefined') return;

    const rawW = video.videoWidth || 1280;
    const rawH = video.videoHeight || 720;
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
    const w = Math.max(1, Math.round(rawW * scale));
    const h = Math.max(1, Math.round(rawH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

    stopCamera();
    onCapture(dataUrl);
    onClose();
  };

  if (Platform.OS !== 'web') return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Cámara</Text>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => {
                stopCamera();
                onClose();
              }}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : (
            <View style={styles.previewWrap}>
              {React.createElement('video', {
                ref: videoRef,
                autoPlay: true,
                playsInline: true,
                muted: true,
                style: {
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: 14,
                  backgroundColor: '#0F172A',
                },
              })}
              {starting && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={colors.white} />
                  <Text style={styles.loadingText}>Abriendo cámara...</Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              disabled={starting}
            >
              <Text style={styles.switchBtnText}>🔄 Girar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.shutterBtn,
                (!streamReady || Boolean(errorMsg)) && { opacity: 0.5 },
              ]}
              onPress={handleTakePhoto}
              disabled={!streamReady || Boolean(errorMsg)}
            >
              <Text style={styles.shutterBtnText}>📸 Hacer foto</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.ink,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  previewWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    padding: 18,
    marginVertical: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  switchBtn: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchBtnText: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  shutterBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
