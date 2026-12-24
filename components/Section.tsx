import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChevronRightIcon } from '@/components/icons';
import { makeStyles, useTheme } from '@/hooks/useTheme';

/** A part of a page with a title above it. */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** A name on the left and an amount on the right. */
export function AmountRow({
  label,
  hint,
  amount,
  strong,
  onPress,
}: {
  label: string;
  hint?: string;
  amount: string;
  strong?: boolean;
  onPress?: () => void;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const content = (
    <>
      <View style={styles.rowText}>
        <Text style={[styles.label, strong && styles.strong]}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Text style={[styles.amount, strong && styles.strong]}>{amount}</Text>
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      {content}
      <ChevronRightIcon width={18} height={18} color={theme.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  section: { marginTop: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.text, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  rowText: { flex: 1 },
  label: { fontSize: 15, color: theme.textSecondary },
  hint: { fontSize: 13, color: theme.textMuted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '600', color: theme.text, textAlign: 'right' },
  strong: { fontSize: 17, fontWeight: '800', color: theme.text },
}));
