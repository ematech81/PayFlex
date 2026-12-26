import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Alert,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThem } from 'constants/useTheme';
import { colors } from 'constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBarComponent } from 'component/StatusBar';
import ServiceHeader from 'component/ServiceHeader';
import { useWallet } from 'context/WalletContext';
import { updateProfile, uploadProfilePhoto } from 'AuthFunction/authService';

const Field = ({ label, icon, value, onChangeText, placeholder, keyboardType, themeColors, error }) => (
  <View style={styles.fieldContainer}>
    <Text style={[styles.label, { color: themeColors.subheading }]}>{label}</Text>
    <View
      style={[
        styles.inputRow,
        { backgroundColor: themeColors.background, borderColor: error ? '#EF4444' : themeColors.border || '#E6E2F8' },
      ]}
    >
      <Ionicons name={icon} size={18} color={error ? '#EF4444' : themeColors.primary} />
      <TextInput
        style={[styles.input, { color: themeColors.heading }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={themeColors.subtext}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
      />
    </View>
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

export default function EditProfileScreen({ navigation }) {
  const isDarkMode = useThem();
  const themeColors = isDarkMode ? colors.dark : colors.light;
  const insets = useSafeAreaInsets();
  const { wallet, refreshWallet } = useWallet();
  const user = wallet?.user;

  const [firstName, setFirstName]   = useState(user?.firstName || '');
  const [lastName, setLastName]     = useState(user?.lastName || '');
  const [email, setEmail]           = useState(user?.email || '');
  const [loading, setLoading]       = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [localPhoto, setLocalPhoto] = useState(null);
  const [errors, setErrors]         = useState({});

  const currentPhoto = localPhoto || user?.profileImage || null;

  // ── Image picker ────────────────────────────────────────────────────────────
  const handlePickPhoto = async () => {
    // No permission prompt needed: the system photo picker only exposes the photo the user chooses.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert('Error', 'Could not read image. Please try again.');
      return;
    }

    const base64Uri = `data:image/jpeg;base64,${asset.base64}`;
    setLocalPhoto(asset.uri);

    try {
      setPhotoLoading(true);
      const res = await uploadProfilePhoto(base64Uri);
      if (!res.success) {
        setLocalPhoto(null);
        Alert.alert('Upload failed', res.message || 'Could not upload photo.');
        return;
      }
      await refreshWallet();
      Alert.alert('Success', 'Profile photo updated!');
    } catch (err) {
      setLocalPhoto(null);
      Alert.alert('Error', err.message || 'Photo upload failed.');
    } finally {
      setPhotoLoading(false);
    }
  };

  // ── Profile info save ────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!firstName.trim() || firstName.trim().length < 2) e.firstName = 'Min 2 characters';
    if (!lastName.trim() || lastName.trim().length < 2) e.lastName = 'Min 2 characters';
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Invalid email address';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const payload = {};
    if (firstName.trim() !== user?.firstName) payload.firstName = firstName.trim();
    if (lastName.trim() !== user?.lastName) payload.lastName = lastName.trim();
    if (email.trim() !== user?.email) payload.email = email.trim();

    if (Object.keys(payload).length === 0) {
      navigation.goBack();
      return;
    }

    try {
      setLoading(true);
      const result = await updateProfile(payload);
      if (!result.success) {
        Alert.alert('Error', result.message || 'Failed to update profile');
        return;
      }
      await refreshWallet();
      Alert.alert('Success', 'Profile updated successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: themeColors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBarComponent light />

      <ServiceHeader
        title="Edit Profile"
        subtitle="Update your personal details"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 110 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={handlePickPhoto} style={styles.avatarWrap} activeOpacity={0.85}>
            {currentPhoto ? (
              <Image source={{ uri: currentPhoto }} style={styles.avatarImage} />
            ) : (
              <LinearGradient colors={[themeColors.gradientStart || '#3023C9', themeColors.gradientEnd || '#7200E8']} style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{firstName?.charAt(0)?.toUpperCase() || 'U'}</Text>
              </LinearGradient>
            )}
            <View style={[styles.cameraOverlay, { backgroundColor: themeColors.primary }]}>
              {photoLoading
                ? <ActivityIndicator size="small" color="#FFF" />
                : <Ionicons name="camera" size={15} color="#FFF" />
              }
            </View>
          </TouchableOpacity>
          <Text style={[styles.avatarHint, { color: themeColors.subheading }]}>
            {photoLoading ? 'Uploading…' : 'Tap to change photo'}
          </Text>
        </View>

        {/* Details card */}
        <View style={[styles.card, { backgroundColor: themeColors.card }]}>
          <Field label="First name" icon="person-outline" value={firstName} onChangeText={setFirstName} placeholder="First name" themeColors={themeColors} error={errors.firstName} />
          <Field label="Last name" icon="person-outline" value={lastName} onChangeText={setLastName} placeholder="Last name" themeColors={themeColors} error={errors.lastName} />
          <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="Email address" keyboardType="email-address" themeColors={themeColors} error={errors.email} />

          {/* Read-only phone */}
          <View style={[styles.fieldContainer, { marginBottom: 0 }]}>
            <Text style={[styles.label, { color: themeColors.subheading }]}>Phone</Text>
            <View style={[styles.inputRow, { backgroundColor: `${themeColors.primary}0D`, borderColor: themeColors.border || '#E6E2F8' }]}>
              <Ionicons name="call-outline" size={18} color={themeColors.subtext} />
              <Text style={[styles.readOnlyText, { color: themeColors.subheading }]}>{user?.phone || '—'}</Text>
              <Ionicons name="lock-closed-outline" size={16} color={themeColors.subtext} />
            </View>
            <Text style={[styles.hint, { color: themeColors.subtext }]}>Phone number cannot be changed</Text>
          </View>
        </View>
      </ScrollView>

      {/* Save bar */}
      <View style={[styles.saveBar, { backgroundColor: themeColors.background, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity onPress={handleSave} disabled={loading} activeOpacity={0.88}>
          <LinearGradient
            colors={[themeColors.gradientStart || '#3023C9', themeColors.gradientEnd || '#7200E8']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.saveBtn, loading && { opacity: 0.7 }]}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>Save changes</Text>}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 22 },
  avatarSection: { alignItems: 'center', marginBottom: 22 },
  avatarWrap: { position: 'relative', marginBottom: 10 },
  avatarImage: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: '#FFF' },
  avatarPlaceholder: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
  avatarText: { fontSize: 36, fontWeight: '800', color: '#FFF' },
  cameraOverlay: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  avatarHint: { fontSize: 13, fontWeight: '500' },
  card: { borderRadius: 24, padding: 18, shadowColor: '#1E1B4B', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  fieldContainer: { marginBottom: 18 },
  label: { fontSize: 11, fontWeight: '800', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 14 },
  input: { flex: 1, paddingVertical: 14, fontSize: 15, fontWeight: '600' },
  readOnlyText: { flex: 1, paddingVertical: 14, fontSize: 15, fontWeight: '600' },
  hint: { fontSize: 12, marginTop: 6 },
  errorText: { fontSize: 12, color: '#EF4444', marginTop: 6, fontWeight: '600' },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10 },
  saveBtn: { height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
