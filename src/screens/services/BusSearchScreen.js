import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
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
import { merpiGetBusOperators, merpiGetOperatorRoutes, merpiGetCities, merpiGetRoutes } from 'AuthFunction/paymentService';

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

// ─── Data helpers ─────────────────────────────────────────────────────────────
// General endpoints answer { success, data: <MERPI body> } and the MERPI body is { data: { <key>: [...], next_page } }.
const unwrap = (r, key) => {
  const d = r?.data?.data ?? r?.data ?? r;
  return { list: Array.isArray(d?.[key]) ? d[key] : [], next: d?.next_page ?? null };
};
const isNoRoutes = (e) => /no routes?|not found|404/i.test(e?.message || '');
const placeText = (p) => [p?.city?.state?.name, p?.city?.name].filter(Boolean).join(' - ') || p?.address || '';
const serviceFeeOf = (r) => (Number(r?.price_breakdown?.convenience_fee) || 0) + (Number(r?.price_breakdown?.merchant_commission) || 0);
const ticketOf = (r) => Number(r?.price_breakdown?.ticket_price) || 0;
const SEARCH_PAGES_MAX = 5;
const OP_PAGE = 20;

function RouteCard({ route, onPress, tc }) {
  const biz = route.business || {};
  const hasFee = ticketOf(route) > 0;
  return (
    <TouchableOpacity style={[ss.routeCard, { backgroundColor: tc.card }]} onPress={onPress} activeOpacity={0.88}>
      {/* Operator + price */}
      <View style={ss.cardTop}>
        <OperatorAvatar operator={{ name: biz.name || '?', photo: biz.photo }} size={36} tc={tc} />
        <Text style={[ss.operatorName, { color: tc.heading }]} numberOfLines={1}>{biz.name || 'Transporter'}</Text>
        <View style={[ss.priceBadge, { backgroundColor: tc.primary }]}>
          <Text style={ss.priceAmount}>{formatCurrency(route.price, 'NGN')}</Text>
          <Text style={ss.priceSub}>per seat</Text>
        </View>
      </View>

      {/* Full departure and destination, never cut off */}
      <View style={ss.journey}>
        <View style={ss.timeline}>
          <View style={[ss.dot, { borderColor: tc.primary }]} />
          <View style={[ss.line, { backgroundColor: tc.border || '#E5E5EA' }]} />
          <View style={[ss.dot, { backgroundColor: '#10B981', borderColor: '#10B981' }]} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[ss.placeLabel, { color: tc.subtext }]}>FROM</Text>
          <Text style={[ss.placeName, { color: tc.heading }]}>{placeText(route.from)}</Text>
          <Text style={[ss.placeLabel, { color: tc.subtext, marginTop: 10 }]}>TO</Text>
          <Text style={[ss.placeName, { color: tc.heading }]}>{placeText(route.to)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={tc.subtext} />
      </View>

      {hasFee ? (
        <Text style={[ss.feeText, { color: tc.subtext, borderTopColor: tc.border || '#EEE' }]}>
          Ticket {formatCurrency(ticketOf(route), 'NGN')} + service fee {formatCurrency(serviceFeeOf(route), 'NGN')}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
// Three ways to book:  1) pick a transporter   2) pick departure + destination   3) choose from the suggested list.
// A transporter narrows (1) the pickers and (3) the list to that operator.
export default function BusSearchScreen({ navigation }) {
  const dark = useThem();
  const tc = dark ? colors.dark : colors.light;
  const insets = useSafeAreaInsets();

  const [operators, setOperators]   = useState([]);
  const [opsLoading, setOpsLoading] = useState(true);
  const [opsError, setOpsError]     = useState(null);
  const [operator, setOperator]     = useState(null);

  const [catalog, setCatalog]       = useState(null); // operator only: { routes, departures }
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError]     = useState(null);
  const [visible, setVisible]       = useState(OP_PAGE);

  const [cities, setCities]         = useState([]);
  const [citiesError, setCitiesError] = useState(null);

  const [suggested, setSuggested]   = useState({ routes: [], next: null, loading: true, more: false, error: null });
  const [search, setSearch]         = useState({ routes: [], loading: false, error: null, tick: 0 });

  const [fromId, setFromId] = useState(null);
  const [toId, setToId]     = useState(null);
  const [date, setDate]     = useState(() => addDays(startOfToday(), 1));
  const [showPicker, setShowPicker] = useState(false);
  const [sheet, setSheet]   = useState(null); // 'from' | 'to' | null

  // ── loaders ──
  const loadOperators = useCallback(async () => {
    setOpsLoading(true); setOpsError(null);
    try {
      const r = await merpiGetBusOperators();
      const list = r?.data?.operators ?? r?.operators ?? [];
      setOperators(Array.isArray(list) ? list : []);
    } catch (e) { setOpsError(e.message || 'Could not load transporters.'); }
    finally { setOpsLoading(false); }
  }, []);

  const loadCities = useCallback(async () => {
    setCitiesError(null);
    try {
      let all = []; let page = 1;
      for (let g = 0; g < 30; g += 1) {
        const r = await merpiGetCities({ per_page: 200, page });
        const { list, next } = unwrap(r, 'cities');
        all = all.concat(list);
        if (!next || !list.length || Number(next) <= page) break;
        page = Number(next);
      }
      setCities(all);
    } catch (e) { setCitiesError(e.message || 'Could not load cities.'); }
  }, []);

  const loadSuggested = useCallback(async () => {
    setSuggested((s) => ({ ...s, loading: true, error: null }));
    try {
      const { list, next } = unwrap(await merpiGetRoutes({ page: 1 }), 'routes');
      setSuggested({ routes: list, next, loading: false, more: false, error: null });
    } catch (e) {
      setSuggested((s) => ({ ...s, loading: false, error: isNoRoutes(e) ? null : (e.message || 'Could not load routes.') }));
    }
  }, []);

  const loadMoreSuggested = async () => {
    if (!suggested.next || suggested.more) return;
    setSuggested((s) => ({ ...s, more: true }));
    try {
      const { list, next } = unwrap(await merpiGetRoutes({ page: suggested.next }), 'routes');
      setSuggested((s) => ({ ...s, routes: [...s.routes, ...list], next, more: false }));
    } catch { setSuggested((s) => ({ ...s, more: false })); }
  };

  useEffect(() => { loadOperators(); loadCities(); loadSuggested(); }, [loadOperators, loadCities, loadSuggested]);

  const loadCatalog = useCallback(async (op) => {
    setCatLoading(true); setCatError(null); setCatalog(null);
    try {
      const r = await merpiGetOperatorRoutes(op.id);
      const data = r?.data ?? r;
      setCatalog({ routes: data?.routes || [], departures: data?.departures || [] });
    } catch (e) { setCatError(e.message || 'Could not load routes.'); }
    finally { setCatLoading(false); }
  }, []);

  const chooseOperator = (op) => {
    if ((operator?.id || null) === (op?.id || null)) return;
    setOperator(op); setFromId(null); setToId(null); setVisible(OP_PAGE);
    if (op) loadCatalog(op); else setCatalog(null);
  };

  // Departure + destination across ALL transporters: ask MERPI directly (it filters by city ids).
  useEffect(() => {
    if (operator || fromId == null || toId == null) return undefined;
    let cancelled = false;
    (async () => {
      setSearch((s) => ({ ...s, routes: [], loading: true, error: null }));
      try {
        let all = []; let page = 1;
        for (let g = 0; g < SEARCH_PAGES_MAX; g += 1) {
          const { list, next } = unwrap(await merpiGetRoutes({ from_city_id: fromId, to_city_id: toId, page }), 'routes');
          all = all.concat(list);
          if (!next || !list.length || Number(next) <= page) break;
          page = Number(next);
        }
        if (!cancelled) setSearch((s) => ({ ...s, routes: all.filter((r) => String(r.from?.city?.id) === String(fromId) && String(r.to?.city?.id) === String(toId)), loading: false }));
      } catch (e) {
        if (!cancelled) setSearch((s) => ({ ...s, routes: [], loading: false, error: isNoRoutes(e) ? null : (e.message || 'Could not search routes.') }));
      }
    })();
    return () => { cancelled = true; };
  }, [operator, fromId, toId, search.tick]);

  // ── picker sources ──
  const cityOptions = useMemo(() => cities
    .map((c) => ({ value: c.id, label: [c.state?.name, c.name].filter(Boolean).join(' - ') }))
    .sort((a, b) => a.label.localeCompare(b.label)), [cities]);

  const departures   = catalog?.departures || [];
  const fromEntry    = operator ? departures.find((d) => d.cityId === fromId) || null : null;
  const fromOptions  = operator ? departures.map((d) => ({ value: d.cityId, label: d.label })) : cityOptions;
  const toOptions    = operator ? (fromEntry?.destinations || []).map((d) => ({ value: d.cityId, label: d.label })) : cityOptions.filter((o) => o.value !== fromId);
  const fromLabel    = fromOptions.find((o) => o.value === fromId)?.label;
  const toLabel      = toOptions.find((o) => o.value === toId)?.label;

  // ── what the list shows ──
  const mode = operator ? 'operator' : (fromId != null && toId != null ? 'search' : 'suggested');
  const operatorRoutes = useMemo(() => {
    if (!operator || !catalog) return [];
    return catalog.routes
      .filter((r) => (fromId == null || r.from.cityId === fromId) && (toId == null || r.to.cityId === toId))
      .map((r) => toLegacyRoute(r, operator));
  }, [operator, catalog, fromId, toId]);

  const list = mode === 'operator' ? operatorRoutes.slice(0, visible) : mode === 'search' ? search.routes : suggested.routes;
  const listTitle = mode === 'operator' ? `${operator.name} routes` : mode === 'search' ? 'Available routes' : 'Suggested routes';
  const listLoading = mode === 'operator' ? catLoading : mode === 'search' ? search.loading : suggested.loading;
  const listError = mode === 'operator' ? catError : mode === 'search' ? search.error : suggested.error;
  const retryList = () => (mode === 'operator' ? loadCatalog(operator) : mode === 'search' ? setSearch((s) => ({ ...s, tick: s.tick + 1 })) : loadSuggested());

  const openTrips = (route) => {
    navigation.navigate('ScheduleAndBus', {
      route,
      depDate: toYMD(date),
      fromCity: route.from?.city || {},
      toCity: route.to?.city || {},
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

  const hasSelection = fromId != null || toId != null;
  const pickersBlocked = operator ? (catLoading || !!catError || departures.length === 0) : (cities.length === 0);

  return (
    <View style={[ss.container, { backgroundColor: tc.background }]}>
      <StatusBarComponent light />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Header: full width, runs under the status bar */}
        <LinearGradient colors={['#1E3A8A', '#4F46E5', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ss.hero, { paddingTop: insets.top + 14 }]}>
          <View style={ss.heroBubbleA} /><View style={ss.heroBubbleB} />
          <View style={ss.heroTop}>
            <TouchableOpacity style={ss.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="arrow-back" size={20} color="#FFF" />
            </TouchableOpacity>
            <View style={ss.heroBadge}><Ionicons name="bus" size={14} color="#FFF" /><Text style={ss.heroBadgeText}>Bus Tickets</Text></View>
          </View>
          <Text style={ss.heroTitle}>Where are you{'\n'}travelling to?</Text>
          <Text style={ss.heroSub}>Search a trip, pick a transporter, or choose a suggested route</Text>
        </LinearGradient>

        {/* Search card overlaps the header */}
        <View style={[ss.searchCard, { backgroundColor: tc.card }]}>
          <View style={ss.cardHead}>
            <Text style={[ss.cardTitle, { color: tc.heading }]}>Find your trip</Text>
            {hasSelection && (
              <TouchableOpacity onPress={() => { setFromId(null); setToId(null); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={[ss.resetText, { color: tc.primary }]}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>
          {operator && (
            <View style={[ss.scopeTag, { backgroundColor: `${tc.primary}14` }]}>
              <Ionicons name="bus-outline" size={14} color={tc.primary} />
              <Text style={[ss.scopeText, { color: tc.primary }]} numberOfLines={1}>Only {operator.name}</Text>
              <TouchableOpacity onPress={() => chooseOperator(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color={tc.primary} />
              </TouchableOpacity>
            </View>
          )}
          <SelectPill label="DEPARTURE" value={fromLabel} placeholder={pickersBlocked ? 'Loading…' : 'Select departure'} accent={tc.primary} tc={tc} disabled={pickersBlocked} onPress={() => setSheet('from')} />
          <View style={{ height: 10 }} />
          <SelectPill label="DESTINATION" value={toLabel} placeholder={fromId == null ? 'Choose departure first' : 'Select destination'} accent="#10B981" tc={tc} disabled={fromId == null || pickersBlocked} onPress={() => setSheet('to')} />
          <View style={{ height: 10 }} />
          <TouchableOpacity style={[ss.pill, { backgroundColor: tc.background, borderColor: tc.border || '#E5E5EA' }]} onPress={() => setShowPicker(true)} activeOpacity={0.82}>
            <View style={{ flex: 1 }}>
              <Text style={[ss.pillLabel, { color: tc.subtext }]}>DEPARTURE DATE</Text>
              <Text style={[ss.pillValue, { color: tc.heading }]}>{fmtDay(date)}</Text>
            </View>
            <Ionicons name="calendar-outline" size={18} color={tc.primary} />
          </TouchableOpacity>
          {citiesError && !operator ? <Text style={[ss.errorText, { marginTop: 10, marginBottom: 0 }]}>{citiesError}</Text> : null}
        </View>

        {/* Transporters */}
        <Text style={[ss.sectionTitle, { color: tc.heading }]}>Choose a transporter</Text>
        {opsLoading ? (
          <ActivityIndicator style={{ marginVertical: 24 }} color={tc.primary} />
        ) : opsError ? (
          <View style={[ss.card, { backgroundColor: tc.card }]}>
            <Text style={ss.errorText}>{opsError}</Text>
            <TouchableOpacity style={[ss.retryBtn, { backgroundColor: tc.primary }]} onPress={loadOperators}><Text style={ss.retryText}>Retry</Text></TouchableOpacity>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.opRow}>
            {[{ id: null, name: 'All transporters' }, ...operators].map((op) => {
              const sel = (operator?.id || null) === op.id;
              return (
                <TouchableOpacity
                  key={op.id || 'all'}
                  style={[ss.opChip, { backgroundColor: sel ? `${tc.primary}14` : tc.card, borderColor: sel ? tc.primary : tc.border || '#E5E5EA' }]}
                  onPress={() => chooseOperator(op.id ? op : null)}
                  activeOpacity={0.85}
                >
                  {op.id ? <OperatorAvatar operator={op} size={44} tc={tc} /> : (
                    <View style={[ss.allIcon, { backgroundColor: `${tc.primary}18` }]}><Ionicons name="apps" size={22} color={tc.primary} /></View>
                  )}
                  <Text style={[ss.opName, { color: sel ? tc.primary : tc.heading }]} numberOfLines={2}>{op.name}</Text>
                  {sel && <Ionicons name="checkmark-circle" size={16} color={tc.primary} style={ss.opCheck} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Routes */}
        <Text style={[ss.sectionTitle, { color: tc.heading }]}>{listTitle}</Text>
        {listLoading ? (
          <View style={[ss.card, { backgroundColor: tc.card, alignItems: 'center' }]}>
            <ActivityIndicator color={tc.primary} />
            <Text style={[ss.emptyText, { color: tc.subtext, marginTop: 10 }]}>Loading routes…</Text>
          </View>
        ) : listError ? (
          <View style={[ss.card, { backgroundColor: tc.card }]}>
            <Text style={ss.errorText}>{listError}</Text>
            <TouchableOpacity style={[ss.retryBtn, { backgroundColor: tc.primary }]} onPress={retryList}><Text style={ss.retryText}>Retry</Text></TouchableOpacity>
          </View>
        ) : list.length === 0 ? (
          <View style={[ss.card, { backgroundColor: tc.card }]}>
            <Text style={[ss.emptyText, { color: tc.subtext }]}>
              {mode === 'search' ? 'No routes found for this trip. Try a different departure or destination.'
                : mode === 'operator' ? `${operator.name} has no routes for this selection.`
                : 'No routes are available right now. Please try again later.'}
            </Text>
          </View>
        ) : (
          <>
            {list.map((r) => <RouteCard key={`${r.id}-${r.business?.id || ''}`} route={r} tc={tc} onPress={() => openTrips(r)} />)}
            {mode === 'operator' && operatorRoutes.length > visible ? (
              <TouchableOpacity style={[ss.moreBtn, { borderColor: tc.primary }]} onPress={() => setVisible((v) => v + OP_PAGE)}>
                <Text style={[ss.moreText, { color: tc.primary }]}>Show more routes</Text>
              </TouchableOpacity>
            ) : null}
            {mode === 'suggested' && suggested.next ? (
              <TouchableOpacity style={[ss.moreBtn, { borderColor: tc.primary }]} onPress={loadMoreSuggested} disabled={suggested.more}>
                {suggested.more ? <ActivityIndicator color={tc.primary} /> : <Text style={[ss.moreText, { color: tc.primary }]}>Show more routes</Text>}
              </TouchableOpacity>
            ) : null}
            <Text style={[ss.note, { color: tc.subtext }]}>The price shown is the total you pay per seat, including the service fee.</Text>
          </>
        )}
      </ScrollView>

      {showPicker && (
        <DateTimePicker value={date} mode="date" minimumDate={today} maximumDate={addDays(today, 120)} display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onDateChange} />
      )}

      <PickerSheet
        visible={sheet === 'from'}
        title="Select departure"
        options={fromOptions}
        onSelect={(o) => { setFromId(o.value); setToId(null); }}
        onClose={() => setSheet(null)}
        tc={tc}
        bottomInset={insets.bottom}
      />
      <PickerSheet
        visible={sheet === 'to'}
        title="Select destination"
        options={toOptions}
        onSelect={(o) => setToId(o.value)}
        onClose={() => setSheet(null)}
        tc={tc}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },
  hero: { paddingHorizontal: 22, paddingBottom: 74, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  heroBubbleA: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -50 },
  heroBubbleB: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.06)', bottom: 10, left: -50 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14 },
  heroBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFF', fontSize: 28, fontWeight: '800', lineHeight: 35 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 8, lineHeight: 19 },
  searchCard: { marginHorizontal: 16, marginTop: -48, borderRadius: 24, padding: 16, shadowColor: '#1E1B4B', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  resetText: { fontSize: 13, fontWeight: '700' },
  scopeTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, marginBottom: 12, maxWidth: '100%' },
  scopeText: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginHorizontal: 20, marginTop: 24, marginBottom: 10 },
  card: { marginHorizontal: 16, borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  opRow: { paddingHorizontal: 16, gap: 10 },
  opChip: { width: 112, borderWidth: 1.5, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 8 },
  allIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  opName: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  opCheck: { position: 'absolute', top: 6, right: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  pillLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 3 },
  pillValue: { fontSize: 15, fontWeight: '700' },
  routeCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: 20, padding: 14, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  operatorName: { flex: 1, fontSize: 14, fontWeight: '800' },
  journey: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  timeline: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 6, marginRight: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5 },
  line: { flex: 1, width: 2, marginVertical: 3, borderRadius: 1 },
  placeLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  placeName: { fontSize: 15, fontWeight: '800', marginTop: 2, lineHeight: 20 },
  feeText: { fontSize: 11, fontWeight: '500', marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  priceBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' },
  priceAmount: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  priceSub: { color: 'rgba(255,255,255,0.8)', fontSize: 9, fontWeight: '600', marginTop: 1 },
  moreBtn: { alignSelf: 'center', borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 26, paddingVertical: 11, marginTop: 4, marginBottom: 8, minWidth: 170, alignItems: 'center' },
  moreText: { fontSize: 13, fontWeight: '800' },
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
