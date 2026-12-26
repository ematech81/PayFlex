import 'react-native-gesture-handler';
import React, { useState, useEffect, useRef } from 'react';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  useNavigation,
} from '@react-navigation/native';
import { View, ActivityIndicator } from 'react-native';
import { StatusBarComponent } from 'component/StatusBar';
import ServiceHeader from 'component/ServiceHeader';
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { STORAGE_KEYS } from 'utility/authService';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Ionicons } from '@expo/vector-icons';
import { PaperProvider } from 'react-native-paper';
import { Keyboard, Dimensions, StyleSheet, Platform } from 'react-native';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { useWallet, WalletProvider } from 'context/WalletContext';

// Screens
import HomeScreen from './src/screen/general/HomeScreen';
import OrdersScreen from './src/screen/general/OrdersScreen';
import WalletsScreen from './src/screen/WalletsScreen';
import ProfileScreen from './src/screen/UserProfile/ProfileScreen';
import LoginScreen from './src/screen/auth/LoginScreen';
import SignUpScreen from './src/screen/auth/SignUpScreen';
import VerifyCodeScreen from './src/screen/auth/VerifyCodeScreen';
import DataPurchaseScreen from './src/screen/general/DataPurchaseScreen';
import TVSubscriptionScreen from './src/screen/general/TVSubscriptionScreen';
import ElectricityPurchaseScreen from './src/screen/general/ElectricityPurchaseScreen';
import AirtimeScreen from './src/screen/general/AirtimeScreen';
import CustomerTabScreen from './src/screen/invoice/CustomerTabScreen';
import CustomerRegistrationScreen from './src/screen/invoice/CustomerRegistrationScreen';
import InvoiceTabScreen from './src/screen/invoice/InvoiceTabScreen';
import InvoiceCreationScreen from './src/screen/invoice/InvoiceCreationScreen';
import InvoiceDetailsScreen from 'screen/invoice/InvoiceDetailsScreen';
import TransactionDetailsScreen from 'screen/general/TransactionDetailsScreen';
import SetTransactionPinScreen from 'screen/auth/SetTransactionPinScreen';
import ResetPinScreen from 'screen/auth/ResetPinScreen';
import SetLoginPINScreen from 'screen/auth/SetLoginPinScreen';
import { STORAGE_KEYS } from 'utility/storageKeys';
import ShareReceiptScreen from 'screen/general/ShareReceiptScreen';
import OnboardingScreen from 'screen/auth/OnboardingScreen';
import EducationPurchaseScreen from 'screen/general/EducationPurchaseScreen';
import AllServicesScreen from 'screen/general/AllServicesScreen';
import AirtimeToCashScreen from 'screen/general/Airtime-CashScreen';
import BettingScreen from 'screen/general/BettingScreen';
import EditProfileScreen from 'screen/UserProfile/EditProfileScreen';
import VerifyNINScreen from 'screen/UserProfile/VerifyNINScreen';
import FundWalletBalance from 'screen/UserProfile/FundWalletBalance';
import ExpensesScreen from 'screen/UserProfile/ExpensesScreen';
import ReferralScreen from 'screen/UserProfile/ReferralScreen';
import Analytics from 'screen/UserProfile/Analytics';
import Settings from 'screen/UserProfile/Settings';
import NotificationSettings from 'screen/UserProfile/NotificationSettings';
import HelpSupport from 'screen/UserProfile/HelpSupport';
import About from 'screen/UserProfile/About';
import { AuthProvider } from 'context/AuthContext';
import PaymentSettings from 'screen/Settings/PaymentSettings';
import LoginSettingsScreen from 'screen/Settings/LoginSettingsScreen';
import ChangeLoginScreen from 'screen/Settings/ChangeLoginScreen';
import NINScreen from 'screen/general/NINScreen';
import CACScreen from 'screen/general/CACScreen';
import CACHubScreen from 'screen/general/CACHubScreen';
import CACLLCScreen from 'screen/general/CACLLCScreen';
import TransferScreen    from 'screens/wallet/TransferScreen';
import VtuTransferScreen from 'screens/wallet/VtuTransferScreen';
import CACStatusScreen from 'screens/services/CACStatusScreen';
// Old national route list kept at screens/services/BusBookingScreen.js; the transporter-first flow replaces it
import BusBookingScreen from 'screens/services/BusSearchScreen';
import BusTicketConfirmationScreen from 'screens/services/BusTicketConfirmationScreen';
import ScheduleAndBusScreen from 'screens/services/bus/ScheduleAndBusScreen';
import TripDetailScreen from 'screens/services/bus/TripDetailScreen';
import PassengerFormScreen from 'screens/services/bus/PassengerFormScreen';
import BusSeatSelectionScreen from 'screens/services/bus/SeatSelectionScreen';
import BookingSummaryScreen from 'screens/services/bus/BookingSummaryScreen';
import EventsScreen from 'screens/services/EventsScreen';
import EventDetailScreen from 'screens/services/EventDetailScreen';
import EventTicketConfirmationScreen from 'screens/services/EventTicketConfirmationScreen';
import CinemaScreen from 'screens/services/CinemaScreen';
import CinemaDetailScreen from 'screens/services/CinemaDetailScreen';
import CinemaTicketConfirmationScreen from 'screens/services/CinemaTicketConfirmationScreen';
import HotelsScreen from 'screens/services/HotelsScreen';
import HotelDetailScreen from 'screens/services/HotelDetailScreen';
import HotelBookingConfirmationScreen from 'screens/services/HotelBookingConfirmationScreen';
import DeleteAccountScreen from 'screen/UserProfile/DeleteAccountScreen';
import NotificationsInboxScreen from 'screen/general/NotificationsInboxScreen';
import IssueReportScreen from 'screen/general/IssueReportScreen';
import { NotificationProvider } from 'context/NotificationContext';
import { registerForPushNotifications, clearPushToken } from 'utility/pushNotifications';
import * as Notifications from 'expo-notifications';
// import CategoriesScreen from 'screen/CategoriesScreen';
import { ThemeProvider } from 'context/ThemeContext';
import ThemeSettings from 'screen/Settings/ThemeSettings';
import TransportScreen from 'screen/transport/TransportScreen';
import TransportResultsScreen from 'screen/transport/TransportResultsScreen';
import SeatSelectionScreen from 'screen/transport/SeatSellectionScreen';
import PassengerDetailsScreen from 'screen/transport/PassengerDetailsScreen';
import PaymentScreen from 'screen/transport/Payment';
import ReceiptScreen from 'screen/transport/ReceiptScreen';
import BookingHistoryScreen from 'screen/transport/BookingHistoryScreen';
import FlightResultsScreen from 'screen/flight/FlightResultScreen';
import FlightPassengerDetailsScreen from 'screen/flight/flightSearchScreen';
import FlightSeatSelectionScreen from 'screen/flight/FlightSeatSelectionScreen';

// // import TransportResultsScreen from 'screen/TransportResultsScreen';


// 👇 Keep splash screen visible until resources load
// SplashScreen.preventAutoHideAsync();

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const TopTab = createMaterialTopTabNavigator();

function InvoiceTabs() {
  const isDarkMode = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;
  return (
    <View style={{ flex: 1, backgroundColor: themeColors.background }}>
      <StatusBarComponent light />
      <ServiceHeader title="Invoices" subtitle="Create and manage your invoices" hideBack />
      <TopTab.Navigator
        initialRouteName="InvoiceList"
        screenOptions={{
          tabBarStyle: {
            backgroundColor: themeColors.card,
            marginHorizontal: 16,
            marginTop: 14,
            borderRadius: 16,
            elevation: 2,
            shadowColor: '#1E1B4B',
            shadowOpacity: 0.06,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
          },
          tabBarLabelStyle: { fontWeight: '800', fontSize: 13, textTransform: 'none' },
          tabBarActiveTintColor: themeColors.primary,
          tabBarInactiveTintColor: themeColors.subheading,
          tabBarIndicatorStyle: {
            backgroundColor: themeColors.primary,
            height: 3,
            borderRadius: 3,
          },
        }}
      >
        <TopTab.Screen
          name="InvoiceList"
          component={InvoiceTabScreen}
          options={{ title: 'Invoices' }}
        />
        <TopTab.Screen name="Customers" component={CustomerTabScreen} />
      </TopTab.Navigator>
    </View>
  );
}

function BottomTabs() {
  const { height } = Dimensions.get('window');
  const tabBarHeight = height > 800 ? 70 : 60;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const isDarkMode = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;

  useEffect(() => {
    const keyboardDidShow = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardDidHide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });
    return () => {
      keyboardDidShow.remove();
      keyboardDidHide.remove();
    };
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Referral') {
            iconName = focused ? 'gift' : 'gift-outline';
          } else if (route.name === 'Wallet') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'Invoices') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          }
          // The pill is drawn BEHIND the icon with negative offsets, so the icon's own
          // box keeps its exact size (a bigger wrapper collapsed inside the tab item).
          return (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              {focused && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute', left: -18, right: -18, top: -5, bottom: -5, borderRadius: 16,
                    backgroundColor: isDarkMode ? 'rgba(139,92,246,0.18)' : '#EDE7FF',
                  }}
                />
              )}
              <Ionicons name={iconName} size={22} color={color} />
            </View>
          );
        },
        tabBarActiveTintColor: isDarkMode ? '#B79CFF' : '#4B2BE0',
        tabBarInactiveTintColor: isDarkMode ? '#8C97A6' : '#7B7A8E',
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginBottom: 2 },
        tabBarItemStyle: { marginTop: 8, marginBottom: 4 },
        tabBarStyle: {
          height: tabBarHeight + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 5,
          paddingTop: 0,
          paddingHorizontal: 6,
          backgroundColor: themeColors.card,
          borderTopWidth: 0,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          shadowColor: '#4B2BE0',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 16,
          display: keyboardVisible && Platform.OS === 'android' ? 'none' : 'flex',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Referral" component={ReferralScreen} />
      <Tab.Screen name="Wallet" component={WalletsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="Invoices" component={InvoiceTabs} />
    </Tab.Navigator>
  );
}





export default function App() {

  const [isLoading, setIsLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState(null);
  const [appIsReady, setAppIsReady] = useState(false);
 
  const navigationRef = useRef(); 
  const [routeName, setRouteName] = useState(null); // ← Track target route


  
  // ✅ Check auth ONCE on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);


  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
      const userStr = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      const requirePinStr = await AsyncStorage.getItem(STORAGE_KEYS.REQUIRE_PIN);
      const hasSeenOnboarding = await AsyncStorage.getItem(STORAGE_KEYS.HAS_SEEN_ONBOARDING); // ✅ New
  
      console.log('🔍 Auth Check:', {
        hasToken: !!token,
        hasUser: !!userStr,
        hasSeenOnboarding: hasSeenOnboarding === 'true',
      });
  
      // ✅ CASE 1: First-time user (never seen onboarding)
      if (!hasSeenOnboarding) {
        console.log('👋 First time user → Show Onboarding');
        setInitialRoute('Onboarding');
        return;
      }
  
      // ✅ CASE 2: User is logged in
      if (token && userStr) {
        const requirePin = requirePinStr !== 'false';
        
        console.log('📊 RequirePin Status:', {
          raw: requirePinStr,
          parsed: requirePin,
        });
  
        if (requirePin) {
          console.log('🔐 RequirePin ON → Starting at Login');
          setInitialRoute('Login');
        } else {
          console.log('🏠 RequirePin OFF → Starting at MainTabs');
          setInitialRoute('MainTabs');
        }
      } 
      // ✅ CASE 3: Returning user but not logged in
      else {
        console.log('🔓 Has seen onboarding but not logged in → Starting at Login');
        setInitialRoute('Login');
      }
  
    } catch (error) {
      console.error('❌ Error checking auth:', error);
      setInitialRoute('Onboarding'); // ✅ Safe fallback
    } finally {
      setIsLoading(false);
    }
  };


  //  useEffect(() => {
  //     const clearAllStorage = async () => {
  //       try {
  //         await AsyncStorage.clear();
  //         console.log('🧹 All AsyncStorage cleared');
  //       } catch (error) {
  //         console.error('❌ Error clearing storage:', error);
  //       }
  //     };
    
  //     clearAllStorage();
  //   }, []); // Empty dependency array = runs once on mount

  
  // === 2. Prepare app (fonts, splash, etc.) ===
  useEffect(() => {
    async function prepare() {
      try {
        // Preload fonts, native modules, etc.
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
        SplashScreen.hideAsync();
      }
    }

    prepare();
  }, []);




  // Show splash screen until app is ready
  if (!appIsReady) {
    return null;
  }

  // Show loading while checking auth
  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }



  // ✅ Wrap everything in ThemeProvider FIRST
  return (
    <ThemeProvider>
      <AppContent initialRoute={initialRoute} navigationRef={navigationRef} />
    </ThemeProvider>
  );
}

// ✅ NEW: Separate component that can use theme
function AppContent({ initialRoute, navigationRef }) {
  const isDarkMode = useThem(); // ✅ Now safe to use

  // ── Push notifications setup ────────────────────────────────────────────
  useEffect(() => {
    // Register on mount — safe to call every time, skips if token unchanged
    registerForPushNotifications().catch(() => {});

    // Handle notification tapped while app is backgrounded/closed
    const tapSub = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data || {};
      if (data.reference && navigationRef?.current) {
        navigationRef.current.navigate('TransactionDetails', { reference: data.reference });
      }
    });

    return () => tapSub.remove();
  }, []);

  return (
    <ThemeProvider>
    <WalletProvider>
    <NotificationProvider>
    <AuthProvider>
      <PaperProvider theme={isDarkMode ? DarkTheme : DefaultTheme}>
        <SafeAreaProvider>
          <NavigationContainer
            theme={isDarkMode ? DarkTheme : DefaultTheme}
            ref={navigationRef}
          >
            <Stack.Navigator
             screenOptions={{ headerShown: false }}
             initialRouteName={initialRoute} 
            >
               <Stack.Screen name="Onboarding" component={OnboardingScreen} />
     

               {/* =====authentication screens======= */}
               <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="SignUp" component={SignUpScreen} />
              <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
              <Stack.Screen name="LoginPinScreen" component={SetLoginPINScreen} /> 
              <Stack.Screen
                name="SetTransactionPin"
                component={SetTransactionPinScreen}
              />
              <Stack.Screen name="ResetPin" component={ResetPinScreen} />

               {/* =====home and service screens======= */}

              <Stack.Screen name="MainTabs" component={BottomTabs} />
              <Stack.Screen name="Orders" component={OrdersScreen} />
              <Stack.Screen name="Data" component={DataPurchaseScreen} />
              <Stack.Screen name="Airtime" component={AirtimeScreen} />
             
              <Stack.Screen
                name="TVSubscription"
                component={TVSubscriptionScreen}
              />
              <Stack.Screen
                name="ElectricityPurchase"
                component={ElectricityPurchaseScreen}
              />
              <Stack.Screen
                name="EducationPurchase"
                component={EducationPurchaseScreen}
              />
              <Stack.Screen
                name="AllServices"
                component={AllServicesScreen}
              />
              <Stack.Screen
                name="Airtime-Cash"
                component={AirtimeToCashScreen}
              />
              <Stack.Screen
                name="Betting"
                component={BettingScreen}
              />
              <Stack.Screen
                name="NINScreen"
                component={NINScreen}
              />
              <Stack.Screen
                name="CACHub"
                component={CACHubScreen}
              />
              <Stack.Screen
                name="CACScreen"
                component={CACScreen}
              />
              <Stack.Screen
                name="CACLLCScreen"
                component={CACLLCScreen}
              />
              <Stack.Screen
                name="CACStatus"
                component={CACStatusScreen}
              />
              <Stack.Screen name="TransferScreen"    component={TransferScreen} />
              <Stack.Screen name="VtuTransferScreen" component={VtuTransferScreen} />
              {/* ── MERPI / Syticks ── */}
              <Stack.Screen name="BusBooking"           component={BusBookingScreen} />
              <Stack.Screen name="BusTicketConfirmation" component={BusTicketConfirmationScreen} options={{ gestureEnabled: false }} />
              <Stack.Screen name="ScheduleAndBus"       component={ScheduleAndBusScreen} />
              <Stack.Screen name="TripDetail"           component={TripDetailScreen} />
              <Stack.Screen name="PassengerForm"        component={PassengerFormScreen} />
              <Stack.Screen name="BusSeatSelection"     component={BusSeatSelectionScreen} />
              <Stack.Screen name="BookingSummary"       component={BookingSummaryScreen} />
              <Stack.Screen name="Events"               component={EventsScreen} />
              <Stack.Screen name="EventDetail"          component={EventDetailScreen} />
              <Stack.Screen name="EventTicketConfirmation" component={EventTicketConfirmationScreen} options={{ gestureEnabled: false }} />
              <Stack.Screen name="Cinema"               component={CinemaScreen} />
              <Stack.Screen name="CinemaDetail"              component={CinemaDetailScreen} />
              <Stack.Screen name="CinemaTicketConfirmation" component={CinemaTicketConfirmationScreen} options={{ gestureEnabled: false }} />
              <Stack.Screen name="Hotels"               component={HotelsScreen} />
              <Stack.Screen name="HotelDetail"               component={HotelDetailScreen} />
              <Stack.Screen name="HotelBookingConfirmation" component={HotelBookingConfirmationScreen} options={{ gestureEnabled: false }} />
            
              <Stack.Screen
                name="TransportScreen"
                component={TransportScreen}
              />
            
              <Stack.Screen
                name="TransportResults"
                component={TransportResultsScreen}
              />
              <Stack.Screen 
               name="SeatSelection" 
               component={SeatSelectionScreen}
                
               />
              <Stack.Screen 
               name="PassengerDetails" 
               component={PassengerDetailsScreen}

               />
               <Stack.Screen 
  name="PaymentScreen" 
  component={PaymentScreen}
/>
<Stack.Screen 
  name="Receipt" 
  component={ReceiptScreen}
  options={{gestureEnabled: false }}
/>
<Stack.Screen 
  name="BookingHistory" 
  component={BookingHistoryScreen}
  options={{ headerShown: false }}
/>
<Stack.Screen 
  name="FlightPassengerDetails" 
  component={FlightPassengerDetailsScreen}
  options={{ headerShown: false }}
/>
<Stack.Screen 
  name="FlightResults" 
  component={FlightResultsScreen}
  options={{ headerShown: false }}
/>
<Stack.Screen 
  name="FlightSeatSelection" 
  component={FlightSeatSelectionScreen}
  options={{ headerShown: false }}
/>



{/* =====user profile and related screens======= */}

              <Stack.Screen
                name="EditProfile"
                component={EditProfileScreen}
              />
              <Stack.Screen
                name="VerifyNIN"
                component={VerifyNINScreen}
              />
              <Stack.Screen
                name="FundWallet"
                component={FundWalletBalance}
              />
              <Stack.Screen
                name="Expenses"
                component={ExpensesScreen}
              />

              <Stack.Screen
                name="Referral"
                component={ReferralScreen}
              />

              {/* <Stack.Screen
                name="MyProfile"
                component={MyProfile}
              /> */}
              <Stack.Screen
                name="Analytics"
                component={Analytics}
              />
              <Stack.Screen
                name="Settings"
                component={Settings}
              />
              <Stack.Screen
                name="Notification"
                component={NotificationSettings}
              />
              <Stack.Screen
                name="HelpSupport"
                component={HelpSupport}
              />
              <Stack.Screen
                name="About"
                component={About}
              />
              <Stack.Screen
                name="DeleteAccount"
                component={DeleteAccountScreen}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsInboxScreen}
              />
              <Stack.Screen
                name="IssueReport"
                component={IssueReportScreen}
              />


{/* =====settings and related screens======= */}
               
              <Stack.Screen
                name="LoginSettings"
                component={LoginSettingsScreen}
              />
              <Stack.Screen
                name="PaymentSettings"
                component={PaymentSettings}
              />
             
              <Stack.Screen
                name="ChangeLogin"
                component={ChangeLoginScreen}
              />
              <Stack.Screen
                name="ThemeSettings"
                component={ThemeSettings}
              />

{/* =====invoice and related screens======= */}
              
              <Stack.Screen
                name="CustomerRegistration"
                component={CustomerRegistrationScreen}
              />
              <Stack.Screen
                name="InvoiceCreation"
                component={InvoiceCreationScreen}
              />
              <Stack.Screen
                name="InvoiceDetails"
                component={InvoiceDetailsScreen}
              />
              <Stack.Screen
                name="InvoiceProcessing"
                component={InvoiceDetailsScreen}
              />

{/* =====other screens======= */}
               <Stack.Screen name="TransactionDetails" component={TransactionDetailsScreen} />
              <Stack.Screen name="ShareReceipt" component={ShareReceiptScreen} />
              <Stack.Screen
                name="TranactionDetails"
                component={TransactionDetailsScreen}
              />
             
            </Stack.Navigator>
          </NavigationContainer>
        </SafeAreaProvider>
      </PaperProvider>
    </AuthProvider>
    </NotificationProvider>
    </WalletProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
