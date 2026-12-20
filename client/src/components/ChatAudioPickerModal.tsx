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
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { colors, fonts, radius } from '../theme/theme';
import {
  ChatFilePayload,
  encodeNativeAudioUri,
  encodeWebAudioBlob,
  pickAudioFile,
} from '../services/chatMedia';

interface ChatAudioPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAudio: (payload: ChatFilePayload) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ChatAudioPickerModal({
  visible,
  onClose,
  onSelectAudio,
}: ChatAudioPickerModalProps) {
  const nativeRecorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const webRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const webStreamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);
  secondsRef.current = seconds;

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cleanupWebTracks = () => {
    try {
      webStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {
      // ignore
    }
    webStreamRef.current = null;
    webRecorderRef.current = null;
    webChunksRef.current = [];
  };

  useEffect(() => {
    if (!visible) {
      stopTimer();
      cleanupWebTracks();
      setRecording(false);
      setSeconds(0);
      setBusy(false);
      setErrorMsg(null);
    }
    return () => {
      stopTimer();
      cleanupWebTracks();
    };
  }, [visible]);

  const handleStartRecording = async () => {
    setErrorMsg(null);
    if (Platform.OS === 'web') {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setErrorMsg('Tu navegador no soporta grabación de audio. Puedes elegir un archivo de audio.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        webStreamRef.current = stream;
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
        const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        webChunksRef.current = [];
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            webChunksRef.current.push(ev.data);
          }
        };
        rec.start();
        webRecorderRef.current = rec;
        setSeconds(0);
        setRecording(true);
        stopTimer();
        timerRef.current = setInterval(() => {
          setSeconds((prev) => prev + 1);
        }, 1000);
      } catch {
        setErrorMsg('No se concedió permiso de micrófono en el navegador.');
      }
      return;
    }

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg('Permiso de micrófono denegado. Actívalo en los ajustes del dispositivo.');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await nativeRecorder.prepareToRecordAsync();
      nativeRecorder.record();
      setSeconds(0);
      setRecording(true);
      stopTimer();
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (e: any) {
      setErrorMsg(e?.message || 'No se pudo iniciar la grabación de audio.');
    }
  };

  const handleCancelRecording = async () => {
    stopTimer();
    setRecording(false);
    setSeconds(0);
    if (Platform.OS === 'web') {
      try {
        if (webRecorderRef.current && webRecorderRef.current.state !== 'inactive') {
          webRecorderRef.current.onstop = null;
          webRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      cleanupWebTracks();
      return;
    }
    try {
      await nativeRecorder.stop();
    } catch {
      // ignore
    }
  };

  const handleStopAndSend = async () => {
    stopTimer();
    const recordedDuration = Math.max(1, secondsRef.current);
    setBusy(true);
    setErrorMsg(null);

    if (Platform.OS === 'web') {
      const rec = webRecorderRef.current;
      if (!rec) {
        setBusy(false);
        setRecording(false);
        return;
      }
      rec.onstop = async () => {
        try {
          const blob = new Blob(webChunksRef.current, { type: rec.mimeType || 'audio/webm' });
          cleanupWebTracks();
          const payload = await encodeWebAudioBlob(blob, recordedDuration);
          setRecording(false);
          setBusy(false);
          onSelectAudio(payload);
          onClose();
        } catch (e: any) {
          setBusy(false);
          setRecording(false);
          setErrorMsg(e?.message || 'Error al procesar el audio grabado.');
        }
      };
      try {
        rec.stop();
      } catch {
        cleanupWebTracks();
        setBusy(false);
        setRecording(false);
      }
      return;
    }

    try {
      await nativeRecorder.stop();
      const uri = nativeRecorder.uri;
      if (!uri) {
        throw new Error('No se encontró el archivo de audio grabado.');
      }
      const payload = await encodeNativeAudioUri(uri, recordedDuration);
      setRecording(false);
      setBusy(false);
      onSelectAudio(payload);
      onClose();
    } catch (e: any) {
      setBusy(false);
      setRecording(false);
      setErrorMsg(e?.message || 'Error al guardar la nota de voz.');
    }
  };

  const handlePickAudioFile = async () => {
    try {
      setBusy(true);
      setErrorMsg(null);
      const picked = await pickAudioFile();
      setBusy(false);
      if (picked) {
        onSelectAudio(picked);
        onClose();
      }
    } catch (e: any) {
      setBusy(false);
      setErrorMsg(e?.message || 'No se pudo cargar el archivo de audio.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Enviar audio</Text>
          <Text style={styles.subtitle}>
            Graba una nota de voz con tu micrófono o selecciona un archivo de audio del dispositivo.
          </Text>

          {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}

          {recording ? (
            <View style={styles.recordingBox}>
              <View style={styles.recordingDotRow}>
                <View style={styles.redDot} />
                <Text style={styles.recordingText}>Grabando nota de voz</Text>
              </View>
              <Text style={styles.timerText}>{formatTimer(seconds)}</Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1 }]}
                  onPress={handleCancelRecording}
                  disabled={busy}
                >
                  <Text style={styles.secondaryBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1 }, busy && { opacity: 0.7 }]}
                  onPress={handleStopAndSend}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Enviar audio</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={{ gap: 10, marginTop: 6 }}>
              <TouchableOpacity
                style={[styles.primaryBtn, busy && { opacity: 0.7 }]}
                onPress={handleStartRecording}
                disabled={busy}
              >
                <Text style={styles.primaryBtnText}>🎙️ Grabar nota de voz</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, busy && { opacity: 0.7 }]}
                onPress={handlePickAudioFile}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={colors.ink} />
                ) : (
                  <Text style={styles.secondaryBtnText}>🎵 Elegir archivo de audio</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelLink}
                onPress={onClose}
                disabled={busy}
              >
                <Text style={styles.cancelLinkText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: fonts.serif,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: 10,
    borderRadius: 10,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
  },
  recordingBox: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
  },
  recordingDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  recordingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  timerText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: 12,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  primaryBtn: {
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  cancelLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  cancelLinkText: {
    color: colors.muted,
    fontWeight: '600',
    fontSize: 13,
  },
});
