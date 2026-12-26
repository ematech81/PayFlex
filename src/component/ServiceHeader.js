// Shared gradient header for service / purchase screens
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';

export default function ServiceHeader({
  title,
  subtitle,
  onBack,
  rightIcon = 'time-outline',
  rightLabel = 'History',
  onRightPress,
  hideBack = false,
}) {
  const isDark = useThem();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={isDark ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + 10 }]}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View pointerEvents="none" style={styles.glowA} />
      <View pointerEvents="none" style={styles.glowB} />

      <View style={styles.row}>
        {hideBack ? (
          <View style={{ width: 44 }} />
        ) : (
        <TouchableOpacity
            style={styles.iconBtn}
            onPress={onBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
        )}

        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>

        {onRightPress ? (
          <TouchableOpacity
            style={styles.rightBtn}
            onPress={onRightPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={rightLabel}
          >
            <Ionicons name={rightIcon} size={17} color="#fff" />
            {!!rightLabel && <Text style={styles.rightText}>{rightLabel}</Text>}
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  glowA: {
    position: 'absolute', top: -70, right: -50, width: 220, height: 220,
    borderRadius: 110, backgroundColor: 'rgba(160,110,255,0.28)',
  },
  glowB: {
    position: 'absolute', bottom: -90, left: -80, width: 200, height: 200,
    borderRadius: 100, backgroundColor: 'rgba(80,90,255,0.22)',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
  },
  titleWrap: { flex: 1, marginHorizontal: 12 },
  title: { fontSize: 22, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  subtitle: { marginTop: 2, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  rightBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
  },
  rightText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
