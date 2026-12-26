import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { StatusBarComponent } from 'component/StatusBar';
import ServiceHeader from 'component/ServiceHeader';
import { useNotifications } from 'context/NotificationContext';
import { formatCurrency } from 'CONSTANT/formatCurrency';

// ─── Notification type config ────────────────────────────────────────────────
const TYPE_CONFIG = {
  success:  { icon: 'checkmark-circle',    color: '#4CAF50', bg: '#4CAF5015' },
  failed:   { icon: 'close-circle',        color: '#FF6B6B', bg: '#FF6B6B15' },
  topup:    { icon: 'wallet',              color: '#3498DB', bg: '#3498DB15' },
  referral: { icon: 'gift',               color: '#FFA500', bg: '#FFA50015' },
  info:     { icon: 'information-circle',  color: '#8B5CF6', bg: '#8B5CF615' },
};

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

function NotificationItem({ item, themeColors, onPress }) {
  const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.info;
  return (
    <TouchableOpacity
      style={[
        styles.item,
        { backgroundColor: themeColors.card },
        !item.read && { borderWidth: 1, borderColor: `${cfg.color}55` },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.8}
    >
      <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
        <Ionicons name={cfg.icon} size={22} color={cfg.color} />
      </View>
      <View style={styles.itemBody}>
        <View style={styles.itemTop}>
          <Text style={[styles.itemTitle, { color: themeColors.heading }, !item.read && styles.unread]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.itemTime, { color: themeColors.subtext }]}>{timeAgo(item.timestamp)}</Text>
        </View>
        <Text style={[styles.itemBody2, { color: themeColors.subheading }]} numberOfLines={2}>
          {item.body}
        </Text>
      </View>
      {!item.read && <View style={[styles.unreadDot, { backgroundColor: cfg.color }]} />}
    </TouchableOpacity>
  );
}

export default function NotificationsInboxScreen({ navigation }) {
  const isDarkMode = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;
  const insets = useSafeAreaInsets();
  const { notifications, unreadCount, markRead, markAllRead, clearAll } = useNotifications();

  const handlePress = useCallback((item) => {
    markRead(item.id);
    if (item.reference) {
      navigation.navigate('TransactionDetails', { reference: item.reference });
    }
  }, [markRead, navigation]);

  const handleClearAll = () => {
    Alert.alert('Clear all notifications', 'This will delete your entire notification history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: clearAll },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBarComponent light />

      <ServiceHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
        onBack={() => navigation.goBack()}
        rightIcon="checkmark-done-outline"
        rightLabel="Mark all read"
        onRightPress={unreadCount > 0 ? markAllRead : undefined}
      />

      {notifications.length > 0 && (
        <View style={styles.subRow}>
          <Text style={[styles.subRowText, { color: themeColors.subheading }]}>
            {notifications.length} notification{notifications.length === 1 ? '' : 's'}
          </Text>
          <TouchableOpacity onPress={handleClearAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={15} color="#EF4444" />
            <Text style={styles.clearText}>Clear all</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={notifications}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <NotificationItem item={item} themeColors={themeColors} onPress={handlePress} />
        )}
        contentContainerStyle={notifications.length === 0 ? styles.emptyContainer : styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="notifications-off-outline" size={56} color={themeColors.subtext} />
            <Text style={[styles.emptyTitle, { color: themeColors.heading }]}>No notifications yet</Text>
            <Text style={[styles.emptyBody, { color: themeColors.subheading }]}>
              Notifications for your transactions and account activity will appear here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  subRowText: { fontSize: 13, fontWeight: '600' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  clearText: { color: '#EF4444', fontSize: 13, fontWeight: '700' },
  listContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 },
  emptyContainer: { flex: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
    borderRadius: 18,
    marginBottom: 10,
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  iconCircle: { width: 44, height: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  itemBody: { flex: 1 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  itemTitle: { fontSize: 14, fontWeight: '600', flex: 1, marginRight: 8 },
  unread: { fontWeight: '800' },
  itemTime: { fontSize: 11, flexShrink: 0 },
  itemBody2: { fontSize: 13, lineHeight: 18 },
  unreadDot: { width: 9, height: 9, borderRadius: 5, marginTop: 4, flexShrink: 0 },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyBody: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
