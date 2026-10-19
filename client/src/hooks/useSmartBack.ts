import { useCallback, useEffect } from 'react';
import { Platform, BackHandler } from 'react-native';

/**
 * Función utilitaria para navegar hacia atrás de forma segura en cualquier plataforma (Web, iOS, Android).
 * Si hay historial en el Stack Navigator, hace goBack().
 * Si no hay historial (por recarga en Web, enlace directo o reseteo de Stack), navega a la ruta de respaldo (fallbackRoute).
 */
export function smartGoBack(navigation: any, fallbackRoute: string = 'MainTabs', fallbackParams?: any) {
  if (!navigation) return;

  if (typeof navigation.canGoBack === 'function' && navigation.canGoBack()) {
    navigation.goBack();
    return;
  }

  const parent = typeof navigation.getParent === 'function' ? navigation.getParent() : null;
  if (parent && typeof parent.canGoBack === 'function' && parent.canGoBack()) {
    parent.goBack();
    return;
  }

  if (navigation.navigate) {
    if (fallbackParams) {
      navigation.navigate(fallbackRoute, fallbackParams);
    } else {
      navigation.navigate(fallbackRoute);
    }
  }
}

/**
 * Hook para gestionar el botón de volver de forma reactiva y soportar el botón físico de Android.
 */
export function useSmartBack(navigation: any, fallbackRoute: string = 'MainTabs', fallbackParams?: any) {
  const goBack = useCallback(() => {
    smartGoBack(navigation, fallbackRoute, fallbackParams);
  }, [navigation, fallbackRoute, fallbackParams]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const onHardwareBack = () => {
        goBack();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
      return () => subscription.remove();
    }
  }, [goBack]);

  return goBack;
}
