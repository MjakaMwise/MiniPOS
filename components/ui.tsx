import { shadows } from '@/constants/designSystem';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import React from 'react';
import {
  Pressable,
  PressableProps,
  TextInput as RNTextInput,
  Text,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
  icon?: React.ReactNode;
}

export function Button({
  title,
  variant = 'primary',
  size = 'medium',
  style,
  disabled,
  icon,
  ...props
}: ButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        styles[size],
        style,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
      disabled={disabled}
      {...props}
    >
      {icon}
      <Text style={[styles.buttonText, styles[`${variant}Text`]]}>{title}</Text>
    </Pressable>
  );
}

interface InputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  error?: string;
  containerStyle?: ViewStyle;
  /** A button at the end of the field */
  right?: React.ReactNode;
}

export function TextInput({ label, hint, error, containerStyle, right, ...props }: InputProps) {
  const styles = useStyles();
  const theme = useTheme();
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <RNTextInput
          accessibilityLabel={label}
          style={[styles.input, !!error && styles.inputWrong]}
          placeholderTextColor={theme.textMuted}
          {...props}
        />
        {right}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {error ? <Message text={error} /> : null}
    </View>
  );
}

/** One line that says what is wrong and what to do. */
export function Message({ text }: { text: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.error} accessibilityRole="alert">
      {text}
    </Text>
  );
}

interface ChoiceProps<T extends string> {
  label?: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  /** For many or long options: they go on in the next line */
  wrap?: boolean;
}

/** A row of options of which one is chosen. */
export function Choice<T extends string>({ label, options, value, onChange, wrap }: ChoiceProps<T>) {
  const styles = useStyles();
  return (
    <View
      style={[styles.choice, wrap && styles.choiceWrap]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            style={[styles.option, wrap && styles.optionWrap, chosen && styles.optionChosen]}
            onPress={() => onChange(option.value)}
          >
            <Text style={[styles.optionText, chosen && styles.optionTextChosen]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The coloured square with the first letter of a product or supplier. */
export function Thumb({ name, size = 44 }: { name: string; size?: number }) {
  const { thumbs } = useTheme();
  const colors = thumbs[(name.charCodeAt(0) + name.length) % thumbs.length];
  const styles = useStyles();
  return (
    <View
      style={[styles.thumb, { width: size, height: size, backgroundColor: colors.background }]}
    >
      <Text style={[styles.thumbText, { color: colors.text, fontSize: size * 0.38 }]}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

export function EmptyState({ icon, title, hint }: { icon: string; title: string; hint?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  // Buttons
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 2,
  },
  primary: { backgroundColor: theme.accent, borderColor: theme.accent, ...shadows.md },
  secondary: { backgroundColor: 'transparent', borderColor: theme.accent },
  danger: { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
  primaryText: { color: theme.onAccent },
  secondaryText: { color: theme.accent },
  dangerText: { color: theme.danger },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  small: { paddingVertical: 8, paddingHorizontal: 16 },
  medium: { paddingVertical: 12, paddingHorizontal: 20 },
  large: { paddingVertical: 15, paddingHorizontal: 28 },
  buttonText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },

  // Fields
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 8 },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.text,
    backgroundColor: theme.surface,
  },
  inputWrong: { borderColor: theme.danger },
  hint: { fontSize: 13, lineHeight: 18, color: theme.textMuted, marginTop: 6 },
  error: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: theme.danger, marginTop: 6 },

  // Choice
  choice: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 12,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  choiceWrap: { flexWrap: 'wrap' },
  optionWrap: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto', paddingHorizontal: 12 },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 9,
  },
  optionChosen: { backgroundColor: theme.accent },
  optionText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary, textAlign: 'center' },
  optionTextChosen: { color: theme.onAccent },

  // Thumb
  thumb: { borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  thumbText: { fontWeight: '700' },

  // Empty
  empty: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 32, gap: 8 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: theme.text, textAlign: 'center' },
  emptyHint: { fontSize: 14, lineHeight: 20, color: theme.textMuted, textAlign: 'center' },
}));
