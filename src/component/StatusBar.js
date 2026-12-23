import React from 'react';
import { StatusBar } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useThem } from 'constants/useTheme';

/**
 * Declarative status bar for a screen.
 *  - light: the screen has a dark/gradient header → always light (white) icons.
 *  - default: icons follow the theme (dark icons on light screens).
 * Only the FOCUSED screen renders it. Tab screens stay mounted, so without this the
 * last-mounted screen's style "sticks" on every other tab.
 */
export const StatusBarComponent = ({ light = false }) => {
  const isDarkMode = useThem();
  const isFocused = useIsFocused();
  if (!isFocused) return null;

  return (
    <StatusBar
      barStyle={light || isDarkMode ? 'light-content' : 'dark-content'}
      backgroundColor="transparent"
      translucent
    />
  );
};
