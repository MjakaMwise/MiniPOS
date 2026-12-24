import { Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';

/** Shows the recovery code. Only its hash is kept, so this is the one time it can be seen. */
export function RecoveryCode({ code, onDone }: { code: string; onDone: () => void }) {
  const styles = useStyles();
  const { t } = useTranslation();
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        {t('recoveryTitle')}
      </Text>
      <Text style={styles.code} selectable accessibilityLabel={t('recoveryCode')}>
        {code}
      </Text>
      <Text style={styles.text}>{t('recoveryText')}</Text>
      <Button title={t('writtenDown')} size="large" onPress={onDone} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  box: { backgroundColor: theme.warningSoft, borderRadius: 20, padding: 20, gap: 16 },
  title: { fontSize: 20, fontWeight: '800', color: theme.text, textAlign: 'center' },
  code: {
    fontSize: 20,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: theme.text,
    textAlign: 'center',
  },
  text: { fontSize: 15, lineHeight: 22, color: theme.text },
}));
