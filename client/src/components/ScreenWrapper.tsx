import React from 'react';
import { View, StyleSheet, SafeAreaView, Platform, StatusBar } from 'react-native';
import { colors } from '../theme/colors';

interface ScreenWrapperProps {
  children: React.ReactNode;
  style?: any;
  contentStyle?: any;
}

export default function ScreenWrapper({ children, style, contentStyle }: ScreenWrapperProps) {
  return (
    <SafeAreaView style={[styles.root, style]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.outerContainer}>
        <View style={[styles.innerAppContainer, contentStyle]}>
          {children}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  outerContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    backgroundColor: Platform.OS === 'web' ? '#F2ECE1' : colors.background,
  },
  innerAppContainer: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 560 : '100%',
    backgroundColor: colors.background,
    ...(Platform.OS === 'web'
      ? {
          shadowColor: '#1E293B',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.08,
          shadowRadius: 24,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: colors.glassBorder,
        }
      : {}),
  },
});
