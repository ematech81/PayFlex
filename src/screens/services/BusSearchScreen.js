import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image,
  ActivityIndicator, Platform, Modal, FlatList, TextInput, Alert, KeyboardAvoidingView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { StatusBarComponent } from 'component/StatusBar';
import { formatCurrency } from 'CONSTANT/formatCurrency';
import { merpiGetBusOperators, merpiGetOperatorRoutes } from 'AuthFunction/paymentService';

// ─── Helpers ──────────────────────────────────────────────────────────────────
// Local calendar date as YYYY-MM-DD (toISOString would shift the day for Nigerian evenings).
const toYMD = (d) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const fmtDay = (d) => d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// The trip screens that follow were built around MERPI's raw route object, so hand them that shape.
const toLegacyRoute = (r, operator) => ({
  id: r.id,
  price: r.price,
  schedule_type: r.scheduleType,
  price_breakdown: { ticket_price: r.ticketPrice, convenience_fee: r.convenienceFee, merchant_commission: r.commission },
  from: { address: r.from.address, city: { id: r.from.cityId, name: r.from.city, state: { id: r.from.stateId, name: r.from.state } } },
  to:   { address: r.to.address,   city: { id: r.to.cityId,   name: r.to.city,   state: { id: r.to.stateId,   name: r.to.state } } },
  terminal: r.terminal,
  business: { id: operator.id, name: operator.name, photo: operator.photo, slug: operator.slug, type: 'bus' },
});

const serviceFee = (r) => (Number(r.convenienceFee) || 0) + (Number(r.commission) || 0);
const hasBreakdown = (r) => r.ticketPrice != null && r.ticketPrice > 0;

// ─── Small pieces ─────────────────────────────────────────────────────────────
function OperatorAvatar({ operator, size, tc }) {
  const [failed, setFailed] = useState(false);
  if (operator.photo && !failed) {
    return <Image source={{ uri: operator.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} onError={() => setFailed(true)} />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `${tc.primary}18`, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: tc.primary, fontWeight: '800', fontSize: size * 0.4 }}>{operator.name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

function PickerSheet({ visible, title, options, onSelect, onClose, tc, bottomInset }) {
  const [q, setQ] = useState('');
  useEffect(() => { if (visible) setQ(''); }, [visible]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => o.label.toLowerCase().includes(s)) : options;
  }, [q, options]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={ss.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[ss.sheet, { backgroundColor: tc.card, paddingBottom: Math.max(bottomInset, 12) }]}>
          <View style={ss.sheetHandle} />
          <Text style={[ss.sheetTitle, { color: tc.heading }]}>{title}</Text>
          <View style={[ss.searchBox, { backgroundColor: tc.background, borderColor: tc.border || '#E5E5EA' }]}>
            <Ionicons name="search" size={16} color={tc.subtext} />
            <TextInput
              style={[ss.searchInput, { color: tc.heading }]}
              placeholder="Search"
              placeholderTextColor={tc.subtext}
              value={q}
              onChangeText={setQ}
              autoCorrect={false}
            />
          </View>
          <FlatList
            data={list}
            keyExtractor={(o) => String(o.value)}
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 380 }}
            ListEmptyComponent={<Text style={[ss.emptyText, { color: tc.subtext }]}>No match</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity style={[ss.optionRow, { borderBottomColor: tc.border || '#E5E5EA' }]} onPress={() => { onSelect(item); onClose(); }}>
                <Text style={[ss.optionText, { color: tc.heading }]}>{item.label}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SelectPill({ label, value, placeholder, onPress, disabled, tc, accent }) {
  return (
    <TouchableOpacity
      style={[ss.pill, { backgroundColor: tc.background, borderColor: value ? accent : tc.border || '#E5E5EA', opacity: disabled ? 0.5 : 1 }]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.82}
    >
      <View style={{ flex: 1 }}>
        <Text style={[ss.pillLabel, { color: tc.subtext }]}>{label}</Text>
        <Text style={[ss.pillValue, { color: value ? tc.heading : tc.subtext }]} numberOfLines={1}>{value || placeholder}</Text>
      </View>
      <Ionicons name="chevron-down" size={16} color={tc.subtext} />
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function BusSearchScreen({ navigation }) {
  const dark = useThem();
  const tc = dark ? colors.dark : colors.light;
  const insets = useSafeAreaInsets();

  const [operators, setOperators]   = useState([]);
  const [opsLoading, setOpsLoading] = useState(true);
  const [opsError, setOpsError]     = useState(null);
  const [operator, setOperator]     = useState(null);

  const [catalog, setCatalog]       = useState(null); // { routes, departures }
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError]     = useState(null);

  const [fromId, setFromId] = useState(null);
  const [toId, setToId]     = useState(null);
  const [date, setDate]     = useState(() => addDays(startOfToday(), 1));
  const [showPicker, setShowPicker] = useState(false);
  const [sheet, setSheet]   = useState(null); // 'from' | 'to' | null

  const loadOperators = useCallback(async () => {
    setOpsLoading(true); setOpsError(null);
    try {
      const r = await merpiGetBusOperators();
      const list = r?.data?.operators ?? r?.operators ?? [];
      setOperators(Array.isArray(list) ? list : []);
    } catch (e) {
      setOpsError(e.message || 'Could not load transporters.');
    } finally { setOpsLoading(false); }
  }, []);
  useEffect(() => { loadOperators(); }, [loadOperators]);

  const loadCatalog = useCallback(async (op) => {
    setCatLoading(true); setCatError(null); setCatalog(null);
    try {
      const r = await merpiGetOperatorRoutes(op.id);
      const data = r?.data ?? r;
      setCatalog({ routes: data?.routes || [], departures: data?.departures || [] });
    } catch (e) {
      setCatError(e.message || 'Could not load routes.');
    } finally { setCatLoading(false); }
  }, []);

  const chooseOperator = (op) => {
    if (operator?.id === op.id) return;
    setOperator(op); setFromId(null); setToId(null);
    loadCatalog(op);
  };

  const departures   = catalog?.departures || [];
  const fromEntry    = departures.find((d) => d.cityId === fromId) || null;
  const destinations = fromEntry?.destinations || [];
  const toEntry      = destinations.find((d) => d.cityId === toId) || null;

  const matching = useMemo(() => {
    if (!catalog || fromId == null || toId == null) return [];
    return catalog.routes.filter((r) => r.from.cityId === fromId && r.to.cityId === toId);
  }, [catalog, fromId, toId]);

  const openTrips = (r) => {
    const legacy = toLegacyRoute(r, operator);
    navigation.navigate('ScheduleAndBus', {
      route: legacy,
      depDate: toYMD(date),
      fromCity: { id: r.from.cityId, name: r.from.city },
      toCity:   { id: r.to.cityId,   name: r.to.city },
    });
  };

  const today = startOfToday();
  const onDateChange = (event, picked) => {
    setShowPicker(Platform.OS === 'ios');
    if (event?.type === 'dismissed' || !picked) return;
    const d = new Date(picked); d.setHours(0, 0, 0, 0);
    if (d < today) { Alert.alert('Pick a future date', 'Departure date cannot be in the past.'); return; }
    setDate(d);
  };

  return (
    <SafeAreaView style={[ss.container, { backgroundColor: tc.background }]}>
      <StatusBarComponent />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={['#1E3A8A', '#4F46E5', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ss.hero}>
          <View style={ss.heroBadge}><Ionicons name="bus" size={14} color="#FFF" /><Text style={ss.heroBadgeText}>Bus Tickets</Text></View>
          <Text style={ss.heroTitle}>Where are you{'\n'}travelling to?</Text>
          <Text style={ss.heroSub}>Choose your transporter, then your trip</Text>
        </LinearGradient>

        {/* 1 · Transporter */}
        <Text style={[ss.sectionTitle, { color: tc.heading }]}>1 · Choose a transporter</Text>
        {opsLoading ? (
          <ActivityIndicator style={{ marginVertical: 24 }} color={tc.primary} />
        ) : opsError ? (
          <View style={[ss.card, { backgroundColor: tc.card }]}>
            <Text style={[ss.errorText]}>{opsError}</Text>
            <TouchableOpacity style={[ss.retryBtn, { backgroundColor: tc.primary }]} onPress={loadOperators}><Text style={ss.retryText}>Retry</Text></TouchableOpacity>
          </View>
        ) : operators.length === 0 ? (
          <View style={[ss.card, { backgroundColor: tc.card }]}>
            <Text style={[ss.emptyText, { color: tc.subtext }]}>No transporters are available right now. Please try again later.</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.opRow}>
            {operators.map((op) => {
              const sel = operator?.id === op.id;
              return (
                <TouchableOpacity
                  key={op.id}
                  style={[ss.opChip, { backgroundColor: sel ? `${tc.primary}14` : tc.card, borderColor: sel ? tc.primary : tc.border || '#E5E5EA' }]}
                  onPress={() => chooseOperator(op)}
                  activeOpacity={0.85}
                >
                  <OperatorAvatar operator={op} size={44} tc={tc} />
                  <Text style={[ss.opName, { color: sel ? tc.primary : tc.heading }]} numberOfLines={2}>{op.name}</Text>
                  {sel && <Ionicons name="checkmark-circle" size={16} color={tc.primary} style={ss.opCheck} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* 2 · Trip */}
        {operator && (
          <>
            <Text style={[ss.sectionTitle, { color: tc.heading }]}>2 · Your trip with {operator.name}</Text>
            {catLoading ? (
              <View style={[ss.card, { backgroundColor: tc.card, alignItems: 'center' }]}>
                <ActivityIndicator color={tc.primary} />
                <Text style={[ss.emptyText, { color: tc.subtext, marginTop: 10 }]}>Loading routes…</Text>
              </View>
            ) : catError ? (
              <View style={[ss.card, { backgroundColor: tc.card }]}>
                <Text style={ss.errorText}>{catError}</Text>
                <TouchableOpacity style={[ss.retryBtn, { backgroundColor: tc.primary }]} onPress={() => loadCatalog(operator)}><Text style={ss.retryText}>Retry</Text></TouchableOpacity>
              </View>
            ) : departures.length === 0 ? (
              <View style={[ss.card, { backgroundColor: tc.card }]}>
                <Text style={[ss.emptyText, { color: tc.subtext }]}>{operator.name} has no routes available right now. Try another transporter.</Text>
              </View>
            ) : (
              <View style={[ss.card, { backgroundColor: tc.card }]}>
                <SelectPill label="DEPARTURE" value={fromEntry?.label} placeholder="Select departure" accent={tc.primary} tc={tc} onPress={() => setSheet('from')} />
                <View style={{ height: 10 }} />
                <SelectPill label="DESTINATION" value={toEntry?.label} placeholder={fromEntry ? 'Select destination' : 'Choose departure first'} accent="#10B981" tc={tc} disabled={!fromEntry} onPress={() => setSheet('to')} />
                <View style={{ height: 10 }} />
                <TouchableOpacity
                  style={[ss.pill, { backgroundColor: tc.background, borderColor: tc.border || '#E5E5EA' }]}
                  onPress={() => setShowPicker(true)}
                  activeOpacity={0.82}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[ss.pillLabel, { color: tc.subtext }]}>DEPARTURE DATE</Text>
                    <Text style={[ss.pillValue, { color: tc.heading }]}>{fmtDay(date)}</Text>
                  </View>
                  <Ionicons name="calendar-outline" size={18} color={tc.primary} />
                </TouchableOpacity>
              </View>
            )}

            {/* 3 · Matching routes */}
            {fromEntry && toEntry && (
              <>
                <Text style={[ss.sectionTitle, { color: tc.heading }]}>3 · Available routes</Text>
                {matching.length === 0 ? (
                  <View style={[ss.card, { backgroundColor: tc.card }]}>
                    <Text style={[ss.emptyText, { color: tc.subtext }]}>No route found for this trip.</Text>
                  </View>
                ) : matching.map((r) => (
                  <TouchableOpacity key={r.id} style={[ss.routeCard, { backgroundColor: tc.card }]} onPress={() => openTrips(r)} activeOpacity={0.88}>
                    <View style={{ flex: 1 }}>
                      <Text style={[ss.routeTitle, { color: tc.heading }]} numberOfLines={1}>{fromEntry.label} → {toEntry.label}</Text>
                      {r.terminal?.name ? <Text style={[ss.routeSub, { color: tc.subtext }]} numberOfLines={1}>Terminal: {r.terminal.name}</Text> : null}
                      {hasBreakdown(r) ? (
                        <Text style={[ss.routeSub, { color: tc.subtext }]}>
                          Ticket {formatCurrency(r.ticketPrice, 'NGN')} + service fee {formatCurrency(serviceFee(r), 'NGN')}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[ss.priceBadge, { backgroundColor: tc.primary }]}>
                      <Text style={ss.priceAmount}>{formatCurrency(r.price, 'NGN')}</Text>
                      <Text style={ss.priceSub}>per seat</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={tc.subtext} style={{ marginLeft: 8 }} />
                  </TouchableOpacity>
                ))}
                <Text style={[ss.note, { color: tc.subtext }]}>The price shown is the total you pay per seat, including the service fee.</Text>
              </>
            )}
          </>
        )}
      </ScrollView>

      {showPicker && (
        <DateTimePicker value={date} mode="date" minimumDate={today} maximumDate={addDays(today, 120)} display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onDateChange} />
      )}

      <PickerSheet
        visible={sheet === 'from'}
        title="Select departure"
        options={departures.map((d) => ({ value: d.cityId, label: d.label }))}
        onSelect={(o) => { setFromId(o.value); setToId(null); }}
        onClose={() => setSheet(null)}
        tc={tc}
        bottomInset={insets.bottom}
      />
      <PickerSheet
        visible={sheet === 'to'}
        title="Select destination"
        options={destinations.map((d) => ({ value: d.cityId, label: d.label }))}
        onSelect={(o) => setToId(o.value)}
        onClose={() => setSheet(null)}
        tc={tc}
        bottomInset={insets.bottom}
      />
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },
  hero: { marginHorizontal: 16, marginTop: 12, borderRadius: 24, padding: 22 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, marginBottom: 14 },
  heroBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFF', fontSize: 26, fontWeight: '800', lineHeight: 32 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginHorizontal: 20, marginTop: 22, marginBottom: 10 },
  card: { marginHorizontal: 16, borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  opRow: { paddingHorizontal: 16, gap: 10 },
  opChip: { width: 112, borderWidth: 1.5, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 8 },
  opName: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  opCheck: { position: 'absolute', top: 6, right: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  pillLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 3 },
  pillValue: { fontSize: 15, fontWeight: '700' },
  routeCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 10, borderRadius: 18, padding: 14, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  routeTitle: { fontSize: 14, fontWeight: '800' },
  routeSub: { fontSize: 11, marginTop: 3, fontWeight: '500' },
  priceBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', marginLeft: 10 },
  priceAmount: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  priceSub: { color: 'rgba(255,255,255,0.8)', fontSize: 9, fontWeight: '600', marginTop: 1 },
  note: { fontSize: 11, marginHorizontal: 20, marginTop: 4 },
  emptyText: { fontSize: 13, textAlign: 'center', paddingVertical: 8 },
  errorText: { color: '#EF4444', fontSize: 13, textAlign: 'center', marginBottom: 12 },
  retryBtn: { alignSelf: 'center', paddingHorizontal: 28, paddingVertical: 10, borderRadius: 12 },
  retryText: { color: '#FFF', fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 10 },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#C7C7CC', marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: '800', marginBottom: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, marginBottom: 8 },
  searchInput: { flex: 1, paddingVertical: Platform.OS === 'ios' ? 12 : 8, fontSize: 14 },
  optionRow: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  optionText: { fontSize: 15, fontWeight: '600' },
});
