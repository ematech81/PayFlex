import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { StatusBarComponent } from 'component/StatusBar';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
  FontAwesome6,
  FontAwesome,
  Entypo,
  Feather,
} from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { useWalletBalance } from 'HOOKS';
import { PromoCard } from 'component/SHARED';
import { formatCurrency } from 'CONSTANT/formatCurrency';
import { useWallet } from 'context/WalletContext';
import { useNotifications } from 'context/NotificationContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AddWalletFund from 'component/AddWalletFund';
import { useFeatureFlags } from 'utility/featureFlags';

const { width } = Dimensions.get('window');
const CARD_PADDING = 16;
const ICON_SIZE = 19;

const services = [
  { id: 'betting',   label: 'Betting',        icon: <Ionicons name="football" size={ICON_SIZE} />,                    screen: 'Betting',            color: '#F97316', bg: ['#FFEDE0', '#FFD9C2'] },
  { id: 'jamb',      label: 'JAMB',           icon: <Ionicons name="school" size={ICON_SIZE} />,                      screen: 'EducationPurchase',  color: '#2563EB', bg: ['#E3EEFF', '#CFE1FF'] },
  { id: 'atc',       label: 'Airtime to Cash', icon: <FontAwesome5 name="exchange-alt" size={ICON_SIZE - 3} />,       screen: 'Airtime-Cash',       color: '#059669', bg: ['#DDF7EA', '#C4F0DB'] },
  { id: 'tv',        label: 'TV Subs',        icon: <MaterialCommunityIcons name="television-classic" size={ICON_SIZE + 2} />, screen: 'TVSubscription', color: '#DB2777', bg: ['#FFE6F1', '#FFD0E5'] },
  { id: 'cac',       label: 'CAC',            icon: <Ionicons name="business" size={ICON_SIZE} />,                    screen: 'CACHub',             color: '#0F766E', bg: ['#D9F5F1', '#BDEDE6'] },
  { id: 'nin',       label: 'NIN',            icon: <Ionicons name="finger-print" size={ICON_SIZE} />,                screen: 'NINScreen',          color: '#6D4AE8', bg: ['#EAE4FF', '#D9CEFF'] },
  { id: 'transport', label: 'Transport',      icon: <Ionicons name="bus" size={ICON_SIZE} />,                         screen: 'Transport',          color: '#16A34A', bg: ['#DEF7E5', '#C6F0D3'] },
  { id: 'more',      label: 'More',           icon: <Feather name="more-horizontal" size={ICON_SIZE} />,              screen: 'AllServices',        color: '#4F46E5', bg: ['#E6E8FF', '#D3D6FF'] },
];

const quickActions = [
  { label: 'Airtime',     icon: 'call',          color: '#6D3CF0', bg: ['#EDE7FF', '#DCD0FF'], screen: 'Airtime' },
  { label: 'Data',        icon: 'wifi',          color: '#EC4899', bg: ['#FFE6F3', '#FFD0E8'], screen: 'Data' },
  { label: 'Electricity', icon: 'flash',         color: '#2B8CF0', bg: ['#E0F0FF', '#C8E4FF'], screen: 'ElectricityPurchase' },
  { label: 'Invoice',     icon: 'document-text-outline', color: '#16A34A', bg: ['#DDF7EA', '#C4F0DB'], screen: 'Invoices' },
];

const ServiceCard = React.memo(({ service, onPress, themeColors }) => (
  <TouchableOpacity
    style={ss.serviceCard}
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityLabel={`${service.label} service`}
    accessibilityRole="button"
  >
    <LinearGradient
      colors={service.bg}
      style={ss.iconCircle}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {React.cloneElement(service.icon, { color: service.color })}
    </LinearGradient>
    <Text style={[ss.serviceLabel, { color: themeColors.heading }]} numberOfLines={2}>
      {service.label}
    </Text>
  </TouchableOpacity>
));

const QuickActionItem = React.memo(({ action, onPress, textColor }) => (
  <TouchableOpacity style={ss.qaItem} onPress={onPress} activeOpacity={0.75}>
    <LinearGradient colors={action.bg} style={ss.qaIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <Ionicons name={action.icon} size={20} color={action.color} />
    </LinearGradient>
    <Text style={[ss.qaText, { color: textColor }]}>{action.label}</Text>
  </TouchableOpacity>
));

export default function HomeScreen({ route }) {
  const navigation  = useNavigation();
  const isDarkMode  = useThem();
  const features    = useFeatureFlags();
  const tc          = isDarkMode ? colors.dark : colors.light;
  const { wallet, refreshWallet, transactions, fetchTransactions } = useWallet();
  const { unreadCount } = useNotifications();
  const [user, setUser]             = useState(null);
  const [isRefreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState(null);

  const { formattedBalance, isVisible: balanceVisible, toggleVisibility } = useWalletBalance();

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('light-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor('transparent');
        StatusBar.setTranslucent(true);
      }
      refreshWallet();
      fetchTransactions({ limit: 5, page: 1 }).catch(() => {});
    }, [])
  );

  useEffect(() => {
    if (route.params?.user) {
      setUser(route.params.user);
    } else {
      AsyncStorage.getItem('user')
        .then(s => s && setUser(JSON.parse(s)))
        .catch(() => {});
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      await Promise.all([
        refreshWallet(),
        fetchTransactions({ limit: 5, page: 1 }).catch(() => {}),
      ]);
    } catch {
      setError('Failed to refresh. Please try again.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const formatTxDate = (d) => {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const txLabel = (type) => ({
    airtime: 'Airtime Recharge', data: 'Data Bundle', electricity: 'Electricity',
    tv: 'TV Subscription', education: 'Exam Pin', wallet_topup: 'Wallet Top-up',
    referral_bonus: 'Referral Bonus', transport_booking: 'Bus Booking',
  }[type] || type);

  const txColor = (status) =>
    ['success', 'successful', 'completed', 'confirmed'].includes(status) ? tc.success
    : ['pending', 'processing'].includes(status) ? tc.warning
    : tc.error;

  return (
    <SafeAreaView style={[ss.root, { backgroundColor: tc.background }]}>
      <StatusBarComponent light />
      {/* ── Header gradient ── */}
      <LinearGradient
        colors={isDarkMode ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
        style={ss.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View pointerEvents="none" style={ss.glowA} />
        <View pointerEvents="none" style={ss.glowB} />
        {/* Top bar */}
        <View style={ss.topBar}>
          <View>
            <Text style={ss.greetTxt}>{greeting()}</Text>
            <Text style={ss.nameTxt}>{user?.firstName || wallet?.user?.firstName || 'Welcome'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={ss.bellWrap}>
            <Ionicons name="notifications-outline" size={22} color="#fff" />
            {unreadCount > 0 && (
              <View style={ss.badge}>
                <Text style={ss.badgeTxt}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Wallet card */}
        <View style={ss.cardWrap}>
          <BlurView intensity={20} tint={isDarkMode ? 'dark' : 'light'} style={ss.blur}>
            <LinearGradient
              colors={isDarkMode ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'] : ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
              style={ss.cardGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Balance row */}
              <View style={ss.balRow}>
                <View style={ss.balLeft}>
                  <Text style={[ss.balLabel, { color: isDarkMode ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)' }]}>Wallet Balance</Text>
                  <TouchableOpacity onPress={toggleVisibility} style={ss.eyeBtn}>
                    <Entypo name={balanceVisible ? 'eye' : 'eye-with-line'} size={14} color={isDarkMode ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)'} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate('Orders')} style={ss.histBtn}>
                  <Ionicons name="time-outline" size={13} color={isDarkMode ? 'rgba(255,255,255,0.8)' : '#4B2BE0'} />
                  <Text style={[ss.histTxt, { color: isDarkMode ? 'rgba(255,255,255,0.8)' : '#4B2BE0' }]}>History</Text>
                </TouchableOpacity>
              </View>

              {/* Amount */}
              <Text style={[ss.amount, { color: isDarkMode ? '#fff' : '#1a1a2e' }]}>{formattedBalance}</Text>

              {/* Action buttons */}
              <View style={ss.actRow}>
                <TouchableOpacity style={ss.actBtn} onPress={() => navigation.navigate('Wallet')} activeOpacity={0.85}>
                  <LinearGradient colors={['#6B3DF5', '#3A1FC4']} style={ss.actGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="add-circle-outline" size={20} color="#fff" />
                    <Text style={ss.actTxt}>Top up</Text>
                  </LinearGradient>
                </TouchableOpacity>
                {features.transfers && (
                  <TouchableOpacity style={[ss.actBtn, ss.secBtn, isDarkMode && ss.secBtnDark]} onPress={() => navigation.navigate('VtuTransferScreen')} activeOpacity={0.85}>
                    <View style={ss.actGrad}>
                      <Ionicons name="swap-horizontal" size={18} color={isDarkMode ? '#fff' : '#3A1FC4'} />
                      <Text style={[ss.secTxt, { color: isDarkMode ? '#fff' : '#1a1a2e' }]}>Transfer</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </LinearGradient>
          </BlurView>
        </View>
      </LinearGradient>

      {/* ── Body ── */}
      <View style={[ss.body, { backgroundColor: tc.background }]}>
        <ScrollView
          contentContainerStyle={ss.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={tc.primary} colors={[tc.primary]} />}
        >
          {error && (
            <View style={ss.errBanner}>
              <Ionicons name="alert-circle" size={18} color="#EF4444" />
              <Text style={ss.errTxt}>{error}</Text>
              <TouchableOpacity onPress={() => setError(null)}><Ionicons name="close" size={18} color="#EF4444" /></TouchableOpacity>
            </View>
          )}

          {/* Quick actions */}
          <View style={ss.secHead}>
            <Text style={[ss.secTitle, { color: tc.heading }]}>Quick Actions</Text>
          </View>
          <View style={[ss.qaRow, { backgroundColor: tc.card }]}>
            {quickActions.map((a, i) => (
              <QuickActionItem key={i} action={a} textColor={tc.heading} onPress={() => navigation.navigate(a.screen)} />
            ))}
          </View>

          {/* Services grid */}
          <View style={ss.secHead}>
            <Text style={[ss.secTitle, { color: tc.heading }]}>Our Services</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AllServices')}>
              <Text style={ss.viewAll}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={[ss.gridWrap, { backgroundColor: tc.card }]}>
            <View style={ss.grid}>
              {services.map(s => (
                <ServiceCard key={s.id} service={s} onPress={() => navigation.navigate(s.screen)} themeColors={tc} />
              ))}
            </View>
          </View>

          {/* Promo */}
          <PromoCard
            title="🎉 Refer And Win"
            subtitle="Invite your Friends and earn up to ₦10,000"
            buttonText="Refer Now"
            onPress={() => navigation.navigate('Referral')}
            gradientColors={['#FA8BFF', '#2BD2FF', '#2BFF88']}
          />

          {/* Recent transactions */}
          <View style={ss.secHead}>
            <Text style={[ss.secTitle, { color: tc.heading }]}>Recent Transactions</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
              <Text style={ss.viewAll}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={[ss.txWrap, { backgroundColor: tc.card }]}>
            {transactions.length > 0 ? transactions.slice(0, 3).map((tx, i) => (
              <TouchableOpacity
                key={tx._id || i}
                style={[ss.txRow, { borderBottomColor: tc.border }]}
                onPress={() => navigation.navigate('TransactionDetails', { reference: tx.reference })}
              >
                <View style={ss.txLeft}>
                  <LinearGradient colors={[tc.gradientStart || '#667EEA', tc.gradientEnd || '#764BA2']} style={ss.txIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="receipt-outline" size={20} color="#fff" />
                  </LinearGradient>
                  <View>
                    <Text style={[ss.txTitle, { color: tc.heading }]}>{txLabel(tx.type)}</Text>
                    <Text style={[ss.txDate, { color: tc.subheading }]}>{formatTxDate(tx.createdAt)}</Text>
                  </View>
                </View>
                <View style={ss.txRight}>
                  <Text style={[ss.txAmt, { color: txColor(tx.status) }]}>{formatCurrency(tx.amount, 'NGN')}</Text>
                  <View style={[ss.statusBadge, { backgroundColor: `${txColor(tx.status)}20` }]}>
                    <Text style={[ss.statusTxt, { color: txColor(tx.status) }]}>{tx.status}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )) : (
              <View style={ss.emptyTx}>
                <LinearGradient colors={['#F3F4F6', '#E5E7EB']} style={ss.emptyIcon}>
                  <Ionicons name="receipt-outline" size={36} color="#9CA3AF" />
                </LinearGradient>
                <Text style={[ss.emptyTxt, { color: tc.subheading }]}>No recent transactions</Text>
                <Text style={[ss.emptySub, { color: tc.subtext }]}>Your transaction history will appear here</Text>
              </View>
            )}
          </View>

          {__DEV__ && <AddWalletFund />}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  root:     { flex: 1 },
  // ── Header ──
  header: {
    overflow: 'hidden',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 10,
    paddingBottom: 34,
  },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: CARD_PADDING, marginBottom: 20,
  },
  greetTxt: { fontSize: 14, fontWeight: '400', color: 'rgba(255,255,255,0.85)', marginBottom: 2 },
  nameTxt:  { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  glowA: { position: 'absolute', top: -60, right: -40, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(160,110,255,0.28)' },
  glowB: { position: 'absolute', top: 40, left: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(80,90,255,0.22)' },
  bellWrap: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', top: 2, right: 2,
    backgroundColor: '#EF4444', minWidth: 16, height: 16,
    borderRadius: 8, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff',
  },
  badgeTxt: { color: '#fff', fontSize: 9, fontWeight: '700' },
  // ── Wallet card ──
  cardWrap: { marginHorizontal: CARD_PADDING },
  blur:     { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  cardGrad: {
    borderRadius: 24, padding: 16,
    shadowColor: '#1a0a6b', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  balRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  balLeft:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  balLabel: { fontSize: 13, fontWeight: '500' },
  eyeBtn:   { padding: 4 },
  histBtn:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10 },
  histTxt:  { fontWeight: '700', fontSize: 13 },
  amount:   { fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginVertical: 10, textAlign: 'center' },
  actRow:   { flexDirection: 'row', gap: 12, marginTop: 6 },
  actBtn:   { flex: 1, borderRadius: 20, overflow: 'hidden' },
  actGrad:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 6 },
  actTxt:   { color: '#fff', fontWeight: '700', fontSize: 16 },
  secBtn:   { backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(150,140,220,0.35)' },
  secBtnDark: { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' },
  secTxt:   { fontWeight: '600', fontSize: 14 },
  // ── Body ──
  body:   { flex: 1, marginTop: -16, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  scroll: { paddingHorizontal: CARD_PADDING, paddingTop: 18, paddingBottom: 100 },
  errBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 14, borderRadius: 14, marginBottom: 14, backgroundColor: '#FEE2E2',
  },
  errTxt: { flex: 1, fontSize: 12, fontWeight: '600', color: '#EF4444' },
  // ── Section headers ──
  secHead:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 2 },
  secTitle: { fontSize: 18, fontWeight: '800' },
  viewAll:  { fontSize: 13, fontWeight: '700', color: '#4B2BE0' },
  // ── Quick actions ──
  qaRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    borderRadius: 24, paddingVertical: 14, paddingHorizontal: 12,
    marginBottom: 4,
    shadowColor: '#4B2BE0', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 3,
  },
  qaItem: { alignItems: 'center', width: '23%' },
  qaIcon: {
    width: 46, height: 46, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  qaText: { fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  // ── Services grid ──
  gridWrap: {
    borderRadius: 24, marginBottom: 4,
    shadowColor: '#4B2BE0', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 3,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingTop: 18, paddingBottom: 6 },
  serviceCard: {
    width: (width - CARD_PADDING * 2 - 16) / 4,
    alignItems: 'center', marginBottom: 16,
  },
  iconCircle: {
    width: 46, height: 46, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  serviceLabel: { fontSize: 11.5, fontWeight: '600', textAlign: 'center', lineHeight: 15 },
  // ── Transactions ──
  txWrap: {
    borderRadius: 20, overflow: 'hidden', marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  txRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: CARD_PADDING, borderBottomWidth: 1 },
  txLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  txIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txTitle:{ fontSize: 13, fontWeight: '600', marginBottom: 3 },
  txDate: { fontSize: 11 },
  txRight:{ alignItems: 'flex-end' },
  txAmt:  { fontSize: 14, fontWeight: '700', marginBottom: 5 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  statusTxt:   { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  emptyTx:   { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTxt:  { fontSize: 14, fontWeight: '600', marginBottom: 5 },
  emptySub:  { fontSize: 12 },
});
