import { colors, shadows } from '@/constants/designSystem';
import React from 'react';
import {
    Pressable,
    PressableProps,
    TextInput as RNTextInput,
    StyleSheet,
    Text,
    TextInputProps,
    TextStyle,
    View,
    ViewStyle,
} from 'react-native';

interface ButtonProps extends PressableProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
  textStyle?: TextStyle;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  title,
  variant = 'primary',
  size = 'medium',
  style,
  textStyle,
  disabled,
  icon,
  ...props
}: ButtonProps) {
  const buttonStyle =
    variant === 'primary'
      ? styles.primaryButton
      : variant === 'danger'
      ? styles.dangerButton
      : styles.secondaryButton;

  const buttonSize =
    size === 'small'
      ? styles.smallButton
      : size === 'large'
      ? styles.largeButton
      : styles.mediumButton;

  const textColorStyle =
    variant === 'secondary' ? { color: colors.accent } : { color: colors.white };

  return (
    <Pressable
      style={({ pressed }) => [
        buttonStyle,
        buttonSize,
        style,
        disabled && styles.disabledButton,
        pressed && !disabled && { opacity: 0.8 },
      ]}
      disabled={disabled}
      {...props}
    >
      <View style={styles.buttonContent}>
        {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
        <Text style={[styles.buttonText, textColorStyle, textStyle]}>{title}</Text>
      </View>
    </Pressable>
  );
}

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export function Card({ children, style, onPress }: CardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        style,
        pressed && onPress && { opacity: 0.8 },
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      {children}
    </Pressable>
  );
}

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  containerStyle?: ViewStyle;
}

export function TextInput({
  label,
  containerStyle,
  ...props
}: InputProps) {
  return (
    <View style={containerStyle}>
      {label && <Text style={styles.label}>{label}</Text>}
      <RNTextInput
        style={styles.input}
        placeholderTextColor={colors.gray400}
        {...props}
      />
    </View>
  );
}

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
}

export function Badge({ label, variant = 'primary' }: BadgeProps) {
  const backgroundColor =
    variant === 'success'
      ? colors.success
      : variant === 'warning'
      ? colors.warning
      : variant === 'danger'
      ? colors.error
      : colors.accent;

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function Header({ title, subtitle, leftElement, rightElement }: HeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>{leftElement}</View>
      <View style={styles.headerCenter}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.headerRight}>{rightElement}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Button Styles
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dangerButton: {
    backgroundColor: colors.error,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  disabledButton: {
    opacity: 0.5,
  },
  smallButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  mediumButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  largeButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },

  // Card Styles
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    ...shadows.md,
  },

  // Input Styles
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.textPrimary,
  },

  // Badge Styles
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },

  // Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flex: 0.1,
  },
  headerCenter: {
    flex: 0.8,
    alignItems: 'center',
  },
  headerRight: {
    flex: 0.1,
    alignItems: 'flex-end',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
});

// Re-export React Native's TextInput if needed (we'll use React Native's built-in)
