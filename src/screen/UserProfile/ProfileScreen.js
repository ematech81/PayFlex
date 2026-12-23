import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { StatusBarComponent } from 'component/StatusBar';
import { useWallet } from 'context/WalletContext';
import { formatCurrency } from 'CONSTANT/formatCurrency';
 import { useAuth } from 'context/AuthContext';

/**
 * Profile Menu Item Component
 */
const ProfileMenuItem = ({ 
  icon, 
  title, 
  subtitle, 
  onPress, 
  themeColors,
  iconColor,
  showChevron = true,
  badge,
  danger = false,
}) => (
  <TouchableOpacity
    style={[styles.menuItem, { backgroundColor: themeColors.card }]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={styles.menuItemLeft}>
      <View style={[
        styles.iconContainer, 
        { backgroundColor: iconColor ? `${iconColor}20` : `${themeColors.primary}20` }
      ]}>
        <Ionicons 
          name={icon} 
          size={22} 
          color={danger ? themeColors.destructive : (iconColor || themeColors.primary)} 
        />
      </View>
      <View style={styles.menuItemContent}>
        <Text style={[
          styles.menuItemTitle, 
          { color: danger ? themeColors.destructive : themeColors.heading }
        ]}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[styles.menuItemSubtitle, { color: themeColors.subheading }]}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
    <View style={styles.menuItemRight}>
      {badge && (
        <View style={[styles.badge, { backgroundColor: themeColors.primary }]}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      {showChevron && (
        <Ionicons 
          name="chevron-forward" 
          size={20} 
          color={themeColors.subtext} 
        />
      )}
    </View>
  </TouchableOpacity>
);

/**
 * Section Header Component
 */
const SectionHeader = ({ title, themeColors }) => (
  <Text style={[styles.sectionHeader, { color: themeColors.subheading }]}>
    {title}
  </Text>
);

/**
 * Main Profile Screen
 */
export default function ProfileScreen({ navigation }) {
  const isDarkMode = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;
  const insets = useSafeAreaInsets();

  
  // ✅ Use wallet context directly
  const { 
    wallet, 
    logout: logoutFromWallet,
    transactionStats,
    fetchTransactions,
  } = useWallet();
  
  const user = wallet?.user;
  const walletBalance = user?.walletBalance || 0;
  const transactionPinSet = wallet?.transactionPinSet || false;
  const [balanceVisible, setBalanceVisible] = useState(true);


  // ========================================
  // HANDLERS
  // ========================================
  
  const handleLogout = useCallback(() => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logoutFromWallet();
              navigation.replace('Login');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  }, [logoutFromWallet, navigation]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => navigation.navigate('DeleteAccount'),
        },
      ]
    );
  }, [navigation]);

  const handleRateApp = useCallback(() => {
    Alert.alert(
      'Rate PayFlex',
      'Would you like to rate us on the App Store?',
      [
        { text: 'Later', style: 'cancel' },
        { text: 'Rate Now', onPress: () => console.log('Open app store') },
      ]
    );
  }, []);

  
  // ========================================
  // RENDER
  // ========================================
  
  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBarComponent light />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <LinearGradient
          colors={isDarkMode ? ['#1a1a2e', '#16213e'] : ['#3023C9', '#7200E8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.headerCard, { paddingTop: insets.top + 20 }]}
        >
          <View pointerEvents="none" style={styles.glowA} />
          <View pointerEvents="none" style={styles.glowB} />
          {/* Avatar & Name */}
          <View style={styles.headerTop}>
            <View style={styles.avatarContainer}>
              {user?.profileImage ? (
                <Image 
                  source={{ uri: user.profileImage }} 
                  style={styles.avatar}
                />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
                  <Text style={styles.avatarText}>
                  {/* {user ? user.firstName : ''} */}
                    {user?.firstName?.charAt(0)?.toUpperCase() || 'E'}
                  </Text>
                </View>
              )}
              <TouchableOpacity 
                style={[styles.editAvatarButton, { backgroundColor: '#7200E8' }]}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.headerInfo}>
              <Text style={[styles.userName, { color: '#FFFFFF' }]}>
                {user?.firstName || 'Emmanuel'}
              </Text>
              <Text style={[styles.userEmail, { color: 'rgba(255,255,255,0.8)' }]}>
                {user?.email || 'user@email.com'}
              </Text>
              <TouchableOpacity
                style={[styles.verificationBadge, {
                  backgroundColor: user?.isNINVerified ? '#E6F7EC' : 'rgba(255,255,255,0.92)'
                }]}
                onPress={() => !user?.isNINVerified && navigation.navigate('VerifyNIN')}
                disabled={!!user?.isNINVerified}
              >
                <Ionicons
                  name={user?.isNINVerified ? "shield-checkmark" : "shield-outline"}
                  size={14}
                  color={user?.isNINVerified ? '#2E7D32' : '#4B2BE0'}
                />
                <Text style={[
                  styles.verificationText,
                  { color: user?.isNINVerified ? '#2E7D32' : '#4B2BE0' }
                ]}>
                  {user?.isNINVerified ? 'NIN Verified' : 'Verify NIN'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Wallet Balance */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>
                Wallet Balance
              </Text>
              <TouchableOpacity 
                onPress={() => setBalanceVisible(!balanceVisible)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons 
                  name={balanceVisible ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color="#4B2BE0" 
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.balanceAmount}>
              {balanceVisible 
                ? formatCurrency(wallet?.user?.walletBalance || 0, 'NGN')
                : '₦ ••••••'
              }
            </Text>
            <TouchableOpacity 
              style={styles.fundWalletButton}
              onPress={() => navigation.navigate('FundWallet')}
            >
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.fundWalletText}>Fund Wallet</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <TouchableOpacity 
            style={[styles.statCard, { backgroundColor: themeColors.card }]}
            onPress={() => navigation.navigate('Orders')}
          >
            <Ionicons name="receipt-outline" size={24} color="#4CAF50" />
            <Text style={[styles.statValue, { color: themeColors.heading }]}>
              {wallet?.stats?.totalTransactions || 0}
            </Text>
            <Text style={[styles.statLabel, { color: themeColors.subheading }]}>
              Transactions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.statCard, { backgroundColor: themeColors.card }]}
            onPress={() => navigation.navigate('Expenses')}
          >
            <Ionicons name="trending-down-outline" size={24} color="#FF6B6B" />
            <Text style={[styles.statValue, { color: themeColors.heading }]}>
              {formatCurrency(wallet?.stats?.totalSpent || 0, 'NGN')}
            </Text>
            <Text style={[styles.statLabel, { color: themeColors.subheading }]}>
              Total Spent
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.statCard, { backgroundColor: themeColors.card }]}
            onPress={() => navigation.navigate('Referral')}
          >
            <Ionicons name="people-outline" size={24} color="#FFA500" />
            <Text style={[styles.statValue, { color: themeColors.heading }]}>
              {user?.referralCount || 0}
            </Text>
            <Text style={[styles.statLabel, { color: themeColors.subheading }]}>
              Referrals
            </Text>
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <SectionHeader title="ACCOUNT" themeColors={themeColors} />
        
        <ProfileMenuItem
          icon="person-outline"
          title="My Profile"
          subtitle="View and edit your profile"
          onPress={() => navigation.navigate('EditProfile')}
          themeColors={themeColors}
          iconColor="#4CAF50"
        />

        <ProfileMenuItem
          icon="bar-chart-outline"
          title="Analytics & Reports"
          subtitle="View your spending insights"
          onPress={() => navigation.navigate('Analytics')}
          themeColors={themeColors}
          iconColor="#1E40AF"
        />

        <ProfileMenuItem
          icon="wallet-outline"
          title="Expenses"
          subtitle="Track your spending by service"
          onPress={() => navigation.navigate('Expenses')}
          themeColors={themeColors}
          iconColor="#FF6B6B"
        />

        <ProfileMenuItem
          icon="receipt-outline"
          title="Transaction History"
          subtitle="View all your transactions"
          onPress={() => navigation.navigate('Orders')}
          themeColors={themeColors}
          iconColor="#7C3AED"
        />

        {/* Referral & Rewards */}
        <SectionHeader title="REWARDS" themeColors={themeColors} />
        
        <ProfileMenuItem
          icon="gift-outline"
          title="Referral Program"
          subtitle="Invite friends and earn rewards"
          onPress={() => navigation.navigate('Referral')}
          themeColors={themeColors}
          iconColor="#FFA500"
          badge={user?.referralEarnings ? `₦${user.referralEarnings}` : null}
        />

        {/* Settings Section */}
        <SectionHeader title="SETTINGS" themeColors={themeColors} />
        
        <ProfileMenuItem
          icon="settings-outline"
          title="Settings"
          subtitle="Payment, login & preferences"
          onPress={() => navigation.navigate('Settings')}
          themeColors={themeColors}
          iconColor="#6B7280"
        />

        <ProfileMenuItem
          icon="notifications-outline"
          title="Notifications"
          subtitle="Manage your notifications"
          onPress={() => navigation.navigate('Notification')}
          themeColors={themeColors}
          iconColor="#8B5CF6"
        />

        {/* Support Section */}
        <SectionHeader title="SUPPORT" themeColors={themeColors} />
        
        <ProfileMenuItem
          icon="help-circle-outline"
          title="Help & Support"
          subtitle="Contact us, FAQs"
          onPress={() => navigation.navigate('HelpSupport')}
          themeColors={themeColors}
          iconColor="#10B981"
        />

        <ProfileMenuItem
          icon="star-outline"
          title="Rate Us"
          subtitle="Share your feedback"
          onPress={handleRateApp}
          themeColors={themeColors}
          iconColor="#F59E0B"
        />

        <ProfileMenuItem
          icon="information-circle-outline"
          title="About"
          subtitle="Terms, privacy & app version"
          onPress={() => navigation.navigate('About')}
          themeColors={themeColors}
          iconColor="#6366F1"
        />

        {/* Danger Zone */}
        <SectionHeader title="ACCOUNT ACTIONS" themeColors={themeColors} />
        
        <ProfileMenuItem
          icon="log-out-outline"
          title="Logout"
          onPress={handleLogout}
          themeColors={themeColors}
          iconColor="#FF6B6B"
          showChevron={false}
        />

        <ProfileMenuItem
          icon="trash-outline"
          title="Delete Account"
          subtitle="Permanently delete your account"
          onPress={handleDeleteAccount}
          themeColors={themeColors}
          danger={true}
        />

        {/* App Version */}
        <Text style={[styles.appVersion, { color: themeColors.subtext }]}>
          Version 1.0.0
        </Text>
      </ScrollView>
    </View>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // ========================================
  // HEADER CARD
  // ========================================
  headerCard: {
    marginBottom: 20,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    width: '100%',
  },
  glowA: { position: 'absolute', top: -70, right: -50, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(160,110,255,0.28)' },
  glowB: { position: 'absolute', bottom: -90, left: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(80,90,255,0.22)' },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarPlaceholder: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 8,
  },
  verificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  verificationText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ========================================
  // WALLET BALANCE CARD
  // ========================================
  balanceCard: {
    padding: 18,
    borderRadius: 24,
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    shadowColor: '#1a0a6b',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  balanceLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#5B5870',
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 14,
    letterSpacing: -0.5,
    color: '#1a1a2e',
  },
  fundWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    backgroundColor: '#4B2BE0',
  },
  fundWalletText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  // ========================================
  // QUICK STATS
  // ========================================
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#4B2BE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },

  // ========================================
  // SECTION HEADER
  // ========================================
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginLeft: 16,
    marginTop: 8,
    marginBottom: 12,
    textTransform: 'uppercase',
  },

  // ========================================
  // MENU ITEMS
  // ========================================
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 20,
    shadowColor: '#4B2BE0',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  menuItemSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // ========================================
  // APP VERSION
  // ========================================
  appVersion: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 24,
    marginBottom: 8,
  },
});