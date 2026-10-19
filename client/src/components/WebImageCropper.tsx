import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';

// Only import react-easy-crop on the web platform
let Cropper: any;
if (Platform.OS === 'web') {
  try {
    Cropper = require('react-easy-crop').default;
  } catch (e) {
    console.warn('react-easy-crop no está disponible');
  }
}

interface WebImageCropperProps {
  imageUri: string | null;
  onCropComplete: (base64Image: string) => void;
  onCancel: () => void;
}

const getCroppedImgBase64 = async (imageSrc: string, pixelCrop: any): Promise<string> => {
  if (Platform.OS !== 'web') return '';
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous'; // En caso de CORS
    image.src = imageSrc;
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('No se pudo crear canvas');

      canvas.width = pixelCrop.width;
      canvas.height = pixelCrop.height;

      ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
      );

      const base64 = canvas.toDataURL('image/jpeg', 0.8);
      resolve(base64);
    };
    image.onerror = (e) => reject(e);
  });
};

export default function WebImageCropper({ imageUri, onCropComplete, onCancel }: WebImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropCompleteInternal = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!imageUri || !croppedAreaPixels) return;
    try {
      const base64 = await getCroppedImgBase64(imageUri, croppedAreaPixels);
      onCropComplete(base64);
    } catch (e) {
      console.error('Error al recortar:', e);
      onCancel();
    }
  };

  if (!imageUri || Platform.OS !== 'web' || !Cropper) return null;

  return (
    <Modal visible={true} transparent={false} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.container}>
        <View style={styles.cropperContainer}>
          <Cropper
            image={imageUri}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onCropComplete={onCropCompleteInternal}
            onZoomChange={setZoom}
            showGrid={true}
          />
        </View>
        <View style={styles.controls}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Recortar y Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1C',
  },
  cropperContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    paddingBottom: 40,
    backgroundColor: '#1E1E1C',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  saveBtn: {
    backgroundColor: '#EAE3D2',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelBtn: {
    backgroundColor: '#333333',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
