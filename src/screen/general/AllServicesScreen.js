import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Dimensions,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
  Feather,
} from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const PADDING = 16;
const COLUMNS = 4;
const TILE_W = (width - PADDING * 2 - 16) / COLUMNS;

// Each service keeps its original route. `screen: null` = coming soon.
const categories = [
  {
    title: 'Bills & Utilities',
    items: [
      { id: 'airtime',     label: 'Airtime',     lib: Ionicons,                 icon: 'call',                 screen: 'Airtime',             color: '#6D3CF0', bg: ['#EDE7FF', '#DCD0FF'] },
      { id: 'data',        label: 'Data',        lib: Ionicons,                 icon: 'wifi',                 screen: 'Data',                color: '#EC4899', bg: ['#FFE6F3', '#FFD0E8'] },
      { id: 'electricity', label: 'Electricity', lib: Ionicons,                 icon: 'flash',                screen: 'ElectricityPurchase', color: '#2B8CF0', bg: ['#E0F0FF', '#C8E4FF'] },
      { id: 'tv',          label: 'TV Subs',     lib: MaterialCommunityIcons,   icon: 'television-classic',   screen: 'TVSubscription',      color: '#DB2777', bg: ['#FFE6F1', '#FFD0E5'] },
    ],
  },
  {
    title: 'Payments & Finance',
    items: [
      { id: 'airtime-cash', label: 'Airtime to Cash', lib: FontAwesome5, icon: 'exchange-alt', screen: 'Airtime-Cash', color: '#059669', bg: ['#DDF7EA', '#C4F0DB'] },
      { id: 'betting',      label: 'Betting',         lib: Ionicons,     icon: 'football',     screen: 'Betting',      color: '#F97316', bg: ['#FFEDE0', '#FFD9C2'] },
    ],
  },
  {
    title: 'Education & Identity',
    items: [
      { id: 'jamb', label: 'JAMB', lib: Ionicons,               icon: 'school',              screen: 'EducationPurchase', color: '#2563EB', bg: ['#E3EEFF', '#CFE1FF'] },
      { id: 'waec', label: 'WAEC', lib: MaterialCommunityIcons, icon: 'card-account-details', screen: 'EducationPurchase', color: '#D97706', bg: ['#FFF1D6', '#FFE4B0'] },
      { id: 'cac',  label: 'CAC',  lib: Ionicons,               icon: 'business',            screen: 'CACHub',            color: '#0F766E', bg: ['#D9F5F1', '#BDEDE6'] },
      { id: 'nin',  label: 'NIN',  lib: Ionicons,               icon: 'finger-print',        screen: 'NINScreen',         color: '#6D4AE8', bg: ['#EAE4FF', '#D9CEFF'] },
    ],
  },
  {
    title: 'Travel & Lifestyle',
    items: [
      { id: 'bus',     label: 'Bus Tickets', lib: Ionicons, icon: 'bus',      screen: 'BusBooking', color: '#9333EA', bg: ['#F3E4FF', '#E6CCFF'] },
      { id: 'flights', label: 'Flights',     lib: Ionicons, icon: 'airplane', screen: null,         color: '#0EA5E9', bg: ['#DFF3FF', '#C7E9FD'] },
      { id: 'hotels',  label: 'Hotels',      lib: Ionicons, icon: 'bed',      screen: 'Hotels',     color: '#3B82F6', bg: ['#E2ECFF', '#CBDCFF'] },
      { id: 'events',  label: 'Events',      lib: Ionicons, icon: 'calendar', screen: 'Events',     color: '#E11D48', bg: ['#FFE4EA', '#FFCCD8'] },
      { id: 'cinema',  label: 'Cinema',      lib: Ionicons, icon: 'film',     screen: 'Cinema',     color: '#7C3AED', bg: ['#EEE5FF', '#DDCDFF'] },
    ],
  },
];

const ServiceTile = React.memo(({ service, onPress, headingColor }) => {
  const soon = !service.screen;
  const Icon = service.lib;
  return (
    <TouchableOpacity
      style={styles.tile}
      activeOpacity={0.75}
      disabled={soon}
      onPress={() => onPress(service.screen)}
      accessibilityRole="button"
      accessibilityLabel={`${service.label}${soon ? ', coming soon' : ''}`}
    >
      <View style={styles.tileIconWrap}>
        <LinearGradient
          colors={service.bg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.tileIcon, soon && { opacity: 0.55 }]}
        >
          <Icon name={service.icon} size={24} color={service.color} />
        </LinearGradient>
        {soon && (
          <View style={styles.soonBadge}>
            <Text style={styles.soonText}>SOON</Text>
          </View>
        )}
      </View>
      <Text
        style={[styles.tileLabel, { color: headingColor }, soon && { opacity: 0.55 }]}
        numberOfLines={2}
      >
        {service.label}
      </Text>
    </TouchableOpacity>
  );
});

const AllServicesScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const isDarkMode = useThem();
  const tc = isDarkMode ? colors.dark : colors.light;
  const [query, setQuery] = useState('');

  const handlePress = useCallback(
    (screen) => {
      if (screen) navigation.navigate(screen);
    },
    [navigation]
  );

  const total = useMemo(() => categories.reduce((n, c) => n + c.items.length, 0), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories
      .map((c) => ({ ...c, items: c.items.filter((s) => s.label.toLowerCase().includes(q)) }))
      .filter((c) => c.items.length > 0);
  }, [query]);

  return (
    <View style={[styles.root, { backgroundColor: tc.background }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <LinearGradient
        colors={isDarkMode ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 12 }]}
      >
        <View pointerEvents="none" style={styles.glowA} />
        <View pointerEvents="none" style={styles.glowB} />

        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.title}>All Services</Text>
            <Text style={styles.subtitle}>{total} services at your fingertips</Text>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#7A6FD6" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search services"
            placeholderTextColor="#9A93C9"
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={20} color="#9A93C9" />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* Body */}
      <View style={[styles.body, { backgroundColor: tc.background }]}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {filtered.map((cat) => (
            <View key={cat.title}>
              <Text style={[styles.catTitle, { color: tc.heading }]}>{cat.title}</Text>
              <View style={[styles.card, { backgroundColor: tc.card }]}>
                {cat.items.map((s) => (
                  <ServiceTile key={s.id} service={s} onPress={handlePress} headingColor={tc.heading} />
                ))}
              </View>
            </View>
          ))}

          {filtered.length === 0 && (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Feather name="search" size={30} color="#7A6FD6" />
              </View>
              <Text style={[styles.emptyTitle, { color: tc.heading }]}>No services found</Text>
              <Text style={[styles.emptySub, { color: tc.subheading }]}>
                Try a different name, like "airtime" or "tv".
              </Text>
            </View>
          )}

          {filtered.length > 0 && !query && (
            <View style={[styles.tip, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#EEEAFE' }]}>
              <Feather name="info" size={18} color="#4B2BE0" />
              <Text style={[styles.tipText, { color: tc.heading }]}>
                Services marked SOON are coming in a future update.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

export default AllServicesScreen;

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: { paddingHorizontal: PADDING, paddingBottom: 34, overflow: 'hidden' },
  glowA: {
    position: 'absolute', top: -70, right: -50, width: 240, height: 240,
    borderRadius: 120, backgroundColor: 'rgba(160,110,255,0.28)',
  },
  glowB: {
    position: 'absolute', top: 30, left: -100, width: 220, height: 220,
    borderRadius: 110, backgroundColor: 'rgba(80,90,255,0.22)',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerText: { marginLeft: 14, flex: 1 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  subtitle: { marginTop: 2, fontSize: 14, color: 'rgba(255,255,255,0.8)' },

  searchBox: {
    marginTop: 20, height: 52, borderRadius: 18, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10,
    shadowColor: '#14005e', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18, shadowRadius: 12, elevation: 6,
  },
  searchInput: { flex: 1, fontSize: 16, color: '#1a1a2e', paddingVertical: 0 },

  body: { flex: 1, marginTop: -16, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  scroll: { paddingHorizontal: PADDING, paddingTop: 8, paddingBottom: 48 },

  catTitle: { fontSize: 18, fontWeight: '800', marginTop: 18, marginBottom: 12, paddingHorizontal: 2 },
  card: {
    flexDirection: 'row', flexWrap: 'wrap',
    borderRadius: 24, paddingHorizontal: 8, paddingTop: 18, paddingBottom: 4,
    shadowColor: '#4B2BE0', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 12, elevation: 3,
  },

  tile: { width: TILE_W, alignItems: 'center', marginBottom: 16 },
  tileIconWrap: { marginBottom: 8 },
  tileIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 12.5, fontWeight: '600', textAlign: 'center', lineHeight: 16, paddingHorizontal: 2 },
  soonBadge: {
    position: 'absolute', top: -6, right: -8, backgroundColor: '#7200E8',
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8,
  },
  soonText: { color: '#fff', fontSize: 8.5, fontWeight: '800', letterSpacing: 0.5 },

  tip: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginTop: 22, padding: 14, borderRadius: 16,
  },
  tipText: { flex: 1, fontSize: 13, lineHeight: 18 },

  empty: { alignItems: 'center', paddingTop: 70 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: '#EEEAFE',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { marginTop: 4, fontSize: 14 },
});
