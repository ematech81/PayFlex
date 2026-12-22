// components/shared/layout/ScreenHeader.jsx
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useThem } from 'constants/useTheme';

/**
 * Screen Header Component
 * Gradient header with a circular back button and an optional right action.
 * Props are unchanged: title, onBackPress, rightComponent, rightText,
 * onRightPress, showBack.
 */
export default function ScreenHeader({
  title,
  onBackPress,
  rightComponent,
  rightText,
  onRightPress,
  showBack = true,
}) {
  const isDarkMode = useThem();

  return (
    <LinearGradient
      colors={isDarkMode ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View pointerEvents="none" style={styles.glowA} />
      <View pointerEvents="none" style={styles.glowB} />

      <View style={styles.leftContainer}>
        {showBack && onBackPress && (
          <TouchableOpacity
            onPress={onBackPress}
            style={styles.backButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.rightContainer}>
        {rightComponent || (
          rightText && onRightPress ? (
            <TouchableOpacity
              onPress={onRightPress}
              style={styles.rightPill}
              accessibilityLabel={rightText}
              accessibilityRole="button"
            >
              <Text style={styles.rightText}>{rightText}</Text>
            </TouchableOpacity>
          ) : null
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 16,
    paddingBottom: 20,
    paddingHorizontal: 14,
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
  leftContainer: {
    width: 90,
    alignItems: 'flex-start',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  rightContainer: {
    width: 90,
    alignItems: 'flex-end',
  },
  rightPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  rightText: {
    fontWeight: '700',
    fontSize: 13,
    color: '#fff',
  },
});
