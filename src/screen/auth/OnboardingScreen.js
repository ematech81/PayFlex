import { Image, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { customImages } from 'constants/serviceImages';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from 'utility/storageKeys';

const features = [
  { icon: 'call', label: 'Airtime' },
  { icon: 'wifi', label: 'Data' },
  { icon: 'flash', label: 'Electricity' },
  { icon: 'tv', label: 'TV' },
];

const trust = [
  { icon: 'shield-checkmark', label: 'Secure' },
  { icon: 'flash', label: 'Instant' },
  { icon: 'time', label: '24/7' },
];

const OnboardingScreen = ({ navigation }) => {
  const handleGetStarted = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'true');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
    }
    navigation.navigate('Login');
  };

  return (
    <LinearGradient
      colors={['#3023C9', '#5A12DE', '#7200E8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Abstract lighting */}
      <View pointerEvents="none" style={styles.glowA} />
      <View pointerEvents="none" style={styles.glowB} />

      <SafeAreaView style={styles.safe}>
        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.ringOuter}>
            <View style={styles.ringInner}>
              <View style={styles.logoCircle}>
                <Image source={customImages.AppLogo} resizeMode="contain" style={styles.logo} />
              </View>
            </View>
          </View>
          <Text style={styles.appTitle}>PAYFLEX</Text>
          <Text style={styles.tagline}>Payments made simple</Text>
        </View>

        {/* Feature chips */}
        <View style={styles.chips}>
          {features.map((f) => (
            <View key={f.label} style={styles.chip}>
              <Ionicons name={f.icon} size={14} color="#fff" />
              <Text style={styles.chipText}>{f.label}</Text>
            </View>
          ))}
        </View>

        {/* Bottom sheet-style content */}
        <View style={styles.bottom}>
          <Text style={styles.welcome}>Welcome!</Text>
          <Text style={styles.subtitle}>
            Pay bills, buy airtime, and manage your wallet — all in one place.
          </Text>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleGetStarted}
            style={styles.button}
            accessibilityRole="button"
            accessibilityLabel="Get Started"
          >
            <Text style={styles.buttonText}>Get Started</Text>
            <View style={styles.arrowWrap}>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={styles.trustRow}>
            {trust.map((t) => (
              <View key={t.label} style={styles.trustItem}>
                <Ionicons name={t.icon} size={14} color="rgba(255,255,255,0.75)" />
                <Text style={styles.trustText}>{t.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 24 },

  glowA: {
    position: 'absolute', top: -80, right: -70, width: 300, height: 300,
    borderRadius: 150, backgroundColor: 'rgba(170,120,255,0.28)',
  },
  glowB: {
    position: 'absolute', bottom: 120, left: -120, width: 280, height: 280,
    borderRadius: 140, backgroundColor: 'rgba(70,90,255,0.25)',
  },

  brand: { alignItems: 'center', marginTop: 48 },
  ringOuter: {
    width: 190, height: 190, borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
  },
  ringInner: {
    width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  logoCircle: {
    width: 112, height: 112, borderRadius: 56, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#14005e', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35, shadowRadius: 18, elevation: 12,
  },
  logo: { width: 68, height: 68, borderRadius: 14 },
  appTitle: {
    marginTop: 24, fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: 5,
  },
  tagline: {
    marginTop: 6, fontSize: 15, color: 'rgba(255,255,255,0.78)', letterSpacing: 0.5,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
  },
  chipText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  bottom: { paddingBottom: 20 },
  welcome: { fontSize: 34, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  subtitle: {
    marginTop: 10, fontSize: 17, lineHeight: 25, color: 'rgba(255,255,255,0.85)',
  },
  button: {
    marginTop: 32, height: 58, borderRadius: 20, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    shadowColor: '#14005e', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 10,
  },
  buttonText: { fontSize: 18, fontWeight: '700', color: '#3A1FC4' },
  arrowWrap: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: '#4B2BE0',
    alignItems: 'center', justifyContent: 'center',
  },
  trustRow: {
    marginTop: 22, flexDirection: 'row', justifyContent: 'center', gap: 22,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },
});
