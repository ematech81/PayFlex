import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { useWallet } from 'context/WalletContext';
import { formatCurrency } from 'CONSTANT/formatCurrency';
import { StatusBarComponent } from 'component/StatusBar';
import { STORAGE_KEYS } from 'utility/storageKeys';
import { PayStackApiIPAddress } from 'utility/apiIPAdress';

const TOPUP_URL  = `${PayStackApiIPAddress}/history`;
const CARD_COLOR = '#4B2BE0'; // brand purple

const QUICK_ACTIONS = [
  { label: 'Airtime',        icon: 'call',              screen: 'Airtime',        color: '#6D3CF0', bg: ['#EDE7FF', '#DCD0FF'] },
  { label: 'Data',           icon: 'wifi',              screen: 'Data',           color: '#EC4899', bg: ['#FFE6F3', '#FFD0E8'] },
  { label: 'TV',             icon: 'tv',                screen: 'TVSubscription', color: '#DB2777', bg: ['#FFE6F1', '#FFD0E5'] },
  { label: 'Airtime to Cash', icon: 'swap-horizontal',  screen: 'Airtime-Cash',   color: '#059669', bg: ['#DDF7EA', '#C4F0DB'] },
];

const TX_LABELS = {
  wallet_topup:       'Wallet Top-up',
  airtime:            'Airtime Recharge',
  data:               'Data Bundle',
  electricity:        'Electricity',
  tv:                 'TV Subscription',
  education:          'Exam Pin',
  referral_bonus:     'Referral Bonus',
  transport_booking:  'Bus Booking',
  airtime_conversion: 'Airtime to Cash',
  betting:            'Betting Wallet',
};

function TxRow({ tx, themeColors }) {
  const isCredit  = tx.type === 'wallet_topup' || tx.type === 'referral_bonus';
  const isSuccess = tx.status === 'success' || tx.status === 'completed';
  const label     = TX_LABELS[tx.type] || tx.type;
  const date      = tx.createdAt
    ? new Date(tx.createdAt).toLocaleDateString('en-US', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : '';

  return (
    <View style={[styles.txRow, { borderBottomColor: themeColors.border }]}>
      <View style={[styles.txIconWrap, { backgroundColor: isCredit ? '#EAF4FF' : '#F3F0FF' }]}>
        <Ionicons
          name={isCredit ? 'arrow-down-outline' : 'arrow-up-outline'}
          size={20}
          color={isCredit ? '#1565C0' : CARD_COLOR}
        />
      </View>
      <View style={styles.txMid}>
        <Text style={[styles.txLabel, { color: themeColors.heading }]} numberOfLines={1}>{label}</Text>
        <Text style={[styles.txDate,  { color: themeColors.subheading }]}>{date}</Text>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color: isCredit ? '#2E7D32' : themeColors.heading }]}>
          {isCredit ? '+' : '-'}{formatCurrency(tx.amount, 'NGN')}
        </Text>
        <View style={[
          styles.statusPill,
          { backgroundColor: isSuccess ? '#E8F5E9' : '#FFF3E0' },
        ]}>
          <Text style={[styles.statusText, { color: isSuccess ? '#2E7D32' : '#E65100' }]}>
            {isSuccess ? (isCredit ? 'RECEIVED' : 'SENT') : tx.status.toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function WalletsScreen() {
  const navigation  = useNavigation();
  const insets      = useSafeAreaInsets();
  const isDarkMode  = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;
  const { wallet, refreshWallet } = useWallet();

  const [balanceVisible, setBalanceVisible] = useState(true);
  const [topups, setTopups]     = useState([]);
  const [loading, setLoading]   = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const user    = wallet?.user;
  const balance = Number(user?.walletBalance ?? 0);
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : 'U';

  const fetchTopups = async () => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
      if (!token) return;
      const res  = await fetch(TOPUP_URL, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setTopups(data.data?.transactions ?? []);
    } catch { /* silent fail */ }
  };

  const refreshWalletRef = useRef(refreshWallet);
  refreshWalletRef.current = refreshWallet;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        setLoading(true);
        await Promise.all([refreshWalletRef.current(), fetchTopups()]);
        if (active) setLoading(false);
      }
      load();
      return () => { active = false; };
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshWalletRef.current(), fetchTopups()]);
    setRefreshing(false);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: isDarkMode ? '#0f0f1a' : '#F6F4FF' }]}>
      <StatusBarComponent light />

      <LinearGradient
        colors={isDarkMode ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 8 }]}
      >
        <View pointerEvents="none" style={styles.glowA} />
        <View pointerEvents="none" style={styles.glowB} />

        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.appName}>My Wallet</Text>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate('Notifications')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="notifications-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ── Balance card ── */}
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardLabel}>Total Balance</Text>
            <TouchableOpacity
              style={styles.cardIconBtn}
              onPress={() => setBalanceVisible(v => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name={balanceVisible ? 'eye-outline' : 'eye-off-outline'} size={18} color="#4B2BE0" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={CARD_COLOR} size="large" style={{ marginVertical: 14 }} />
          ) : (
            <Text style={styles.cardBalance}>
              {balanceVisible ? formatCurrency(balance, 'NGN') : '₦ ••••••'}
            </Text>
          )}

          <View style={styles.cardBtns}>
            <TouchableOpacity
              style={styles.addMoneyBtn}
              onPress={() => navigation.navigate('FundWallet')}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#6B3DF5', '#3A1FC4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addMoneyGrad}>
                <Ionicons name="add-circle-outline" size={22} color="#fff" />
                <Text style={styles.addMoneyText}>Add Money</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.historyCardBtn}
              onPress={() => navigation.navigate('Orders')}
              activeOpacity={0.85}
            >
              <Ionicons name="time-outline" size={20} color="#3A1FC4" />
              <Text style={styles.historyCardText}>History</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={CARD_COLOR} colors={[CARD_COLOR]} />
        }
      >
        {/* ── Quick actions ── */}
        <View style={[styles.quickRow, { backgroundColor: isDarkMode ? '#1a1a2e' : '#fff' }]}>
          {QUICK_ACTIONS.map((a) => (
            <TouchableOpacity
              key={a.label}
              style={styles.quickItem}
              onPress={() => navigation.navigate(a.screen)}
              activeOpacity={0.75}
            >
              <LinearGradient colors={a.bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quickIconWrap}>
                <Ionicons name={a.icon} size={24} color={a.color} />
              </LinearGradient>
              <Text style={[styles.quickLabel, { color: themeColors.heading }]} numberOfLines={2}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Kora Pay info row ── */}
        <TouchableOpacity
          style={[styles.infoRow, { backgroundColor: isDarkMode ? '#1a1a2e' : '#fff' }]}
          onPress={() => navigation.navigate('FundWallet')}
          activeOpacity={0.85}
        >
          <View style={styles.infoIconWrap}>
            <MaterialCommunityIcons name="shield-check-outline" size={22} color={CARD_COLOR} />
            <View style={styles.infoOnline} />
          </View>
          <View style={styles.infoText}>
            <Text style={[styles.infoTitle, { color: themeColors.heading }]}>Secure Payments</Text>
            <Text style={[styles.infoSub,   { color: themeColors.subheading }]}>Powered by Kora Pay</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={themeColors.subheading} />
        </TouchableOpacity>

        {/* ── Recent transactions ── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: themeColors.heading }]}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
            <Text style={[styles.seeAll, { color: CARD_COLOR }]}>See All</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.txList, { backgroundColor: isDarkMode ? '#1a1a2e' : '#fff' }]}>
          {topups.length === 0 && !loading ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="wallet-outline" size={40} color={themeColors.subheading} />
              <Text style={[styles.emptyTitle, { color: themeColors.heading }]}>No transactions yet</Text>
              <Text style={[styles.emptyMsg,   { color: themeColors.subheading }]}>
                Tap Add Money to fund your wallet.
              </Text>
              <TouchableOpacity
                style={[styles.emptyBtn, { backgroundColor: CARD_COLOR }]}
                onPress={() => navigation.navigate('FundWallet')}
              >
                <Text style={styles.emptyBtnText}>Add Money</Text>
              </TouchableOpacity>
            </View>
          ) : (
            topups.slice(0, 10).map((tx, i) => (
              <TxRow key={tx._id || i} tx={tx} themeColors={themeColors} />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:  { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 18 },

  // Header
  header: { paddingBottom: 30, overflow: 'hidden' },
  glowA: { position: 'absolute', top: -60, right: -40, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(160,110,255,0.28)' },
  glowB: { position: 'absolute', top: 60, left: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(80,90,255,0.22)' },

  // Top bar
  topBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 16,
  },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText:  { color: '#fff', fontSize: 15, fontWeight: '800' },
  appName:     { flex: 1, fontSize: 22, fontWeight: '800', color: '#fff' },
  bellBtn: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center',
  },

  // Balance card
  card: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 28, padding: 20, marginHorizontal: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)',
    shadowColor: '#1a0a6b', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  cardTop:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel:  { color: '#5B5870', fontSize: 16, fontWeight: '500' },
  cardIconBtn:{ width: 36, height: 36, borderRadius: 12, backgroundColor: '#EDE7FF', alignItems: 'center', justifyContent: 'center' },
  cardBalance:{ color: '#1a1a2e', fontSize: 36, fontWeight: '800', letterSpacing: -0.5, marginVertical: 16, textAlign: 'center' },
  cardBtns:   { flexDirection: 'row', gap: 12 },
  addMoneyBtn:{ flex: 1, borderRadius: 18, overflow: 'hidden' },
  addMoneyGrad:{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15 },
  addMoneyText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  historyCardBtn:{
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#EDE7FF', borderRadius: 18, paddingVertical: 15,
  },
  historyCardText: { color: '#3A1FC4', fontSize: 17, fontWeight: '700' },

  // Quick actions
  quickRow: {
    flexDirection: 'row', borderRadius: 24,
    paddingVertical: 18, marginBottom: 14,
    shadowColor: '#4B2BE0', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 3,
  },
  quickItem:    { flex: 1, alignItems: 'center', gap: 8 },
  quickIconWrap:{
    width: 56, height: 56, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  quickLabel: { fontSize: 12.5, fontWeight: '600', textAlign: 'center' },

  // Info row
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, borderRadius: 20, marginBottom: 20, gap: 14,
  },
  infoIconWrap: { position: 'relative' },
  infoOnline:   {
    position: 'absolute', top: 0, right: 0,
    width: 9, height: 9, borderRadius: 5,
    backgroundColor: '#4CAF50', borderWidth: 1.5, borderColor: '#fff',
  },
  infoText:  { flex: 1 },
  infoTitle: { fontSize: 14, fontWeight: '700' },
  infoSub:   { fontSize: 12, marginTop: 2 },

  // Section header
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle:  { fontSize: 20, fontWeight: '800' },
  seeAll:        { fontSize: 14, fontWeight: '700' },

  // Tx list
  txList: { borderRadius: 24, overflow: 'hidden', marginBottom: 16, shadowColor: '#4B2BE0', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 3 },
  txRow:  { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  txIconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  txMid:   { flex: 1 },
  txLabel: { fontSize: 14, fontWeight: '600' },
  txDate:  { fontSize: 12, marginTop: 2 },
  txRight: { alignItems: 'flex-end', gap: 5 },
  txAmount:{ fontSize: 14, fontWeight: '700' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '700' },

  // Empty state
  emptyWrap: { alignItems: 'center', padding: 32, gap: 8 },
  emptyTitle:{ fontSize: 16, fontWeight: '700', marginTop: 4 },
  emptyMsg:  { fontSize: 13, textAlign: 'center' },
  emptyBtn:  { marginTop: 12, paddingHorizontal: 28, paddingVertical: 13, borderRadius: 16 },
  emptyBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
