import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File as ExpoFile, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export interface ChatFilePayload {
  name: string;
  size: string;
  dataUrl: string;
  mimeType?: string;
  kind: 'document' | 'audio';
  durationSec?: number;
}

export const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3 MB (~4 MB en base64, compatible con Vercel)

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '1 KB';
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsDataURL(blob);
  });
}

function compressWebImage(file: globalThis.File, maxDim = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl || typeof document === 'undefined') {
        resolve(rawUrl);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function pickWebInputFile(accept: string, capture?: 'environment' | 'user'): Promise<globalThis.File | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    if (capture) {
      input.setAttribute('capture', capture);
    }
    let settled = false;
    const finish = (file: globalThis.File | null) => {
      if (settled) return;
      settled = true;
      resolve(file);
    };
    input.onchange = () => {
      finish(input.files?.[0] || null);
    };
    input.oncancel = () => finish(null);
    input.click();
  });
}

export async function pickImageFromCamera(): Promise<{ dataUrl: string; name: string } | null> {
  if (Platform.OS === 'web') {
    const file = await pickWebInputFile('image/*', 'environment');
    if (!file) return null;
    const dataUrl = await compressWebImage(file);
    return { dataUrl, name: file.name || 'camara.jpg' };
  }

  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permiso de cámara denegado. Actívalo en los ajustes del dispositivo.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.65,
    base64: true,
    allowsEditing: false,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const mime = asset.mimeType || 'image/jpeg';
  let base64 = asset.base64;
  if (!base64 && asset.uri) {
    base64 = await new ExpoFile(asset.uri).base64();
  }
  if (!base64) {
    throw new Error('No se pudo procesar la foto de la cámara');
  }
  return {
    dataUrl: `data:${mime};base64,${base64}`,
    name: asset.fileName || `camara_${Date.now()}.jpg`,
  };
}

export async function pickImageFromGallery(): Promise<{ dataUrl: string; name: string } | null> {
  if (Platform.OS === 'web') {
    const file = await pickWebInputFile('image/*');
    if (!file) return null;
    const dataUrl = await compressWebImage(file);
    return { dataUrl, name: file.name || 'galeria.jpg' };
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permiso de galería denegado. Actívalo en los ajustes del dispositivo.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.65,
    base64: true,
    allowsEditing: false,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const mime = asset.mimeType || 'image/jpeg';
  let base64 = asset.base64;
  if (!base64 && asset.uri) {
    base64 = await new ExpoFile(asset.uri).base64();
  }
  if (!base64) {
    throw new Error('No se pudo leer la imagen seleccionada');
  }
  return {
    dataUrl: `data:${mime};base64,${base64}`,
    name: asset.fileName || `galeria_${Date.now()}.jpg`,
  };
}

export async function pickMultipleImagesFromGallery(): Promise<Array<{ dataUrl: string; name: string }>> {
  if (Platform.OS === 'web') {
    if (typeof document === 'undefined') return [];
    const files = await new Promise<globalThis.File[]>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = true;
      let settled = false;
      const finish = (list: globalThis.File[]) => {
        if (settled) return;
        settled = true;
        resolve(list);
      };
      input.onchange = () => finish(Array.from(input.files || []));
      input.oncancel = () => finish([]);
      input.click();
    });
    if (files.length === 0) return [];
    const results: Array<{ dataUrl: string; name: string }> = [];
    for (const file of files.slice(0, 12)) {
      const dataUrl = await compressWebImage(file);
      if (dataUrl) {
        results.push({ dataUrl, name: file.name || 'galeria.jpg' });
      }
    }
    return results;
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permiso de galería denegado. Actívalo en los ajustes del dispositivo.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.65,
    base64: true,
    allowsMultipleSelection: true,
    selectionLimit: 12,
  });

  if (result.canceled || !result.assets?.length) return [];
  const picked: Array<{ dataUrl: string; name: string }> = [];
  for (const asset of result.assets) {
    const mime = asset.mimeType || 'image/jpeg';
    let base64 = asset.base64;
    if (!base64 && asset.uri) {
      base64 = await new ExpoFile(asset.uri).base64();
    }
    if (base64) {
      picked.push({
        dataUrl: `data:${mime};base64,${base64}`,
        name: asset.fileName || `galeria_${Date.now()}.jpg`,
      });
    }
  }
  return picked;
}

export async function pickDocumentFile(): Promise<ChatFilePayload | null> {
  if (Platform.OS === 'web') {
    const file = await pickWebInputFile('.pdf,.epub,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,application/*,text/*');
    if (!file) return null;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new Error('El documento supera el tamaño máximo permitido (3 MB).');
    }
    const dataUrl = await readBlobAsDataUrl(file);
    return {
      name: file.name,
      size: formatBytes(file.size),
      dataUrl,
      mimeType: file.type || 'application/octet-stream',
      kind: 'document',
    };
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/epub+zip',
      'text/*',
      '*/*',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const fileObj = new ExpoFile(asset.uri);
  const byteSize = asset.size || fileObj.size || 0;
  if (byteSize > MAX_ATTACHMENT_BYTES) {
    throw new Error('El documento supera el tamaño máximo permitido (3 MB).');
  }

  const base64 = await fileObj.base64();
  const mime = asset.mimeType || 'application/octet-stream';
  return {
    name: asset.name || 'documento.pdf',
    size: formatBytes(byteSize || Math.round((base64.length * 3) / 4)),
    dataUrl: `data:${mime};base64,${base64}`,
    mimeType: mime,
    kind: 'document',
  };
}

export async function pickAudioFile(): Promise<ChatFilePayload | null> {
  if (Platform.OS === 'web') {
    const file = await pickWebInputFile('audio/*');
    if (!file) return null;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new Error('El archivo de audio supera el tamaño máximo permitido (3 MB).');
    }
    const dataUrl = await readBlobAsDataUrl(file);
    return {
      name: file.name,
      size: formatBytes(file.size),
      dataUrl,
      mimeType: file.type || 'audio/mpeg',
      kind: 'audio',
    };
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: ['audio/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const fileObj = new ExpoFile(asset.uri);
  const byteSize = asset.size || fileObj.size || 0;
  if (byteSize > MAX_ATTACHMENT_BYTES) {
    throw new Error('El archivo de audio supera el tamaño máximo permitido (3 MB).');
  }

  const base64 = await fileObj.base64();
  const mime = asset.mimeType || 'audio/mpeg';
  return {
    name: asset.name || 'audio.mp3',
    size: formatBytes(byteSize || Math.round((base64.length * 3) / 4)),
    dataUrl: `data:${mime};base64,${base64}`,
    mimeType: mime,
    kind: 'audio',
  };
}

export async function encodeNativeAudioUri(
  uri: string,
  durationSec?: number
): Promise<ChatFilePayload> {
  const fileObj = new ExpoFile(uri);
  const base64 = await fileObj.base64();
  const approxBytes = Math.round((base64.length * 3) / 4);
  if (approxBytes > MAX_ATTACHMENT_BYTES) {
    throw new Error('La nota de voz es demasiado larga (máximo 3 MB).');
  }
  const ext = uri.toLowerCase().endsWith('.wav')
    ? 'wav'
    : uri.toLowerCase().endsWith('.webm')
      ? 'webm'
      : 'm4a';
  const mime = ext === 'wav' ? 'audio/wav' : ext === 'webm' ? 'audio/webm' : 'audio/mp4';
  return {
    name: `Nota de voz.${ext}`,
    size: formatBytes(approxBytes),
    dataUrl: `data:${mime};base64,${base64}`,
    mimeType: mime,
    kind: 'audio',
    durationSec,
  };
}

export async function encodeWebAudioBlob(
  blob: Blob,
  durationSec?: number
): Promise<ChatFilePayload> {
  if (blob.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('La nota de voz es demasiado larga (máximo 3 MB).');
  }
  const dataUrl = await readBlobAsDataUrl(blob);
  const mime = blob.type || 'audio/webm';
  const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
  return {
    name: `Nota de voz.${ext}`,
    size: formatBytes(blob.size),
    dataUrl,
    mimeType: mime,
    kind: 'audio',
    durationSec,
  };
}

export async function openOrDownloadAttachment(attachment: {
  name: string;
  dataUrl?: string;
  mimeType?: string;
}): Promise<void> {
  if (!attachment.dataUrl) return;

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = attachment.dataUrl;
    link.setAttribute('download', attachment.name || 'documento');
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // En Android/iOS escribimos el archivo base64 en caché y abrimos vista previa / compartir
  const commaIdx = attachment.dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? attachment.dataUrl.slice(commaIdx + 1) : attachment.dataUrl;
  const safeName = (attachment.name || 'documento.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
  const targetFile = new ExpoFile(Paths.cache, `chat_${Date.now()}_${safeName}`);
  await targetFile.write(base64, { encoding: 'base64' });

  try {
    const canPrev = await targetFile.canPreview();
    if (canPrev) {
      await targetFile.preview({ title: attachment.name, mimeType: attachment.mimeType });
      return;
    }
  } catch {
    // Fallback a Sharing
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(targetFile.uri, {
      mimeType: attachment.mimeType,
      dialogTitle: attachment.name,
    });
  }
}
