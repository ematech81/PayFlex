// utils/styles.js
export const inputStyle = (theme) => ({
  backgroundColor: theme.card,
  color: theme.heading,
  paddingVertical: 16,
  paddingHorizontal: 18,
  borderRadius: 16,
  marginBottom: 14,
  fontSize: 16,
  borderWidth: 1.5,
  borderColor: theme.border,
});

export const btnStyle = (theme) => ({
  backgroundColor: theme.primary,
  paddingVertical: 17,
  borderRadius: 18,
  alignItems: 'center',
  justifyContent: 'center',
  shadowColor: theme.primary,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.3,
  shadowRadius: 14,
  elevation: 6,
});

export const btnText = (theme) => ({
  color: '#FFFFFF',
  fontWeight: '700',
  fontSize: 17,
  letterSpacing: 0.2,
});

export const otpBox = (theme) => ({
  width: 44,
  height: 58,
  borderRadius: 14,
  backgroundColor: theme.card,
  textAlign: 'center',
  fontSize: 22,
  fontWeight: '800',
  color: theme.heading,
  borderWidth: 1.5,
  borderColor: theme.border,
});
