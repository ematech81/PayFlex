// src/components/AuthHeader.js
import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { customImages } from 'constants/serviceImages';

export default function AuthHeader({ title, subtitle, showBack, onBack }) {
  const isDark = useThem();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={isDark ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + 24 }]}
    >
      <View pointerEvents="none" style={styles.glowA} />
      <View pointerEvents="none" style={styles.glowB} />

      {showBack && (
        <TouchableOpacity
          onPress={onBack}
          style={[styles.backBtn, { top: insets.top + 12 }]}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
      )}

      <View style={styles.logoRing}>
        <View style={styles.logoCircle}>
          <Image source={customImages.AppLogo} resizeMode="contain" style={styles.logo} />
        </View>
      </View>
      <Text style={styles.appName}>PAYFLEX</Text>
      {!!title && <Text style={styles.title}>{title}</Text>}
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingBottom: 34,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  glowA: {
    position: 'absolute', top: -70, right: -50, width: 240, height: 240,
    borderRadius: 120, backgroundColor: 'rgba(160,110,255,0.28)',
  },
  glowB: {
    position: 'absolute', bottom: -90, left: -80, width: 220, height: 220,
    borderRadius: 110, backgroundColor: 'rgba(80,90,255,0.22)',
  },
  backBtn: {
    position: 'absolute', left: 20, width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center', zIndex: 2,
  },
  logoRing: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  logoCircle: {
    width: 74, height: 74, borderRadius: 37, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#14005e', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
  },
  logo: { width: 46, height: 46, borderRadius: 10 },
  appName: { marginTop: 12, fontSize: 18, fontWeight: '800', color: '#fff', letterSpacing: 4 },
  title: { marginTop: 10, fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.3, textAlign: 'center' },
  subtitle: { marginTop: 4, fontSize: 15, color: 'rgba(255,255,255,0.82)', textAlign: 'center' },
});
