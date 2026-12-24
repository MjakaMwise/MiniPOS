import { FormScreen, useClose } from '@/components/FormScreen';
import { PinField } from '@/components/PinFields';
import { RestoreBackup } from '@/components/RestoreBackup';
import { Section } from '@/components/Section';
import { Button, Message } from '@/components/ui';
import { formatDate } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useBackup } from '@/hooks/useBackup';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { canSaveToFolder } from '@/lib/files';
import { useState } from 'react';
import { Text, View } from 'react-native';

export default function BackupScreen() {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const close = useClose('/admin');
  const { lastBackupAt } = useAppContext().settings;
  const { make, erase } = useBackup();
  const making = useSaving();
  const erasing = useSaving();
  const [made, setMade] = useState('');
  const [done, setDone] = useState<'loaded' | 'erased' | null>(null);
  const [pin, setPin] = useState('');
  const [askPin, setAskPin] = useState(false);

  const handleMake = (where: 'share' | 'folder') => {
    setMade('');
    making.save(async () => setMade((await make(where)) ?? ''));
  };

  return (
    <FormScreen title={t('backup')} onClose={close}>
      <Text style={styles.text}>{t('backupText')}</Text>
      <Text style={styles.text}>{t('backupPrivate')}</Text>
      <Text style={styles.last}>
        {lastBackupAt ? t('backupLast', { date: formatDate(lastBackupAt, language) }) : t('backupNever')}
      </Text>
      <View style={styles.buttons}>
        <Button
          title={making.saving ? t('saving') : t('backupMake')}
          size="large"
          onPress={() => handleMake('share')}
          disabled={making.saving}
        />
        {canSaveToFolder ? (
          <Button
            title={t('backupFolder')}
            variant="secondary"
            onPress={() => handleMake('folder')}
            disabled={making.saving}
          />
        ) : null}
      </View>
      {making.error ? <Message text={making.error} /> : null}
      {made ? <Text style={styles.made}>{t('backupMade', { name: made })}</Text> : null}

      <Section title={t('backupLoadTitle')}>
        <RestoreBackup
          onLoaded={() => {
            setMade('');
            setDone('loaded');
          }}
        />
        {done === 'loaded' ? <Text style={styles.done}>{t('backupLoaded')}</Text> : null}
      </Section>

      <Section title={t('eraseTitle')}>
        <Text style={styles.text}>{t('eraseText')}</Text>
        {askPin ? <PinField label={t('currentPin')} value={pin} onChange={setPin} /> : null}
        {erasing.error ? <Message text={erasing.error} /> : null}
        <Button
          title={t('erase')}
          variant="danger"
          disabled={erasing.saving}
          onPress={() => {
            if (!askPin) return setAskPin(true);
            erasing.save(async () => {
              await erase(pin);
              setPin('');
              setAskPin(false);
              setDone('erased');
            });
          }}
        />
        {done === 'erased' ? <Text style={styles.done}>{t('erased')}</Text> : null}
      </Section>
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  text: { fontSize: 15, lineHeight: 22, color: theme.textSecondary, marginBottom: 12 },
  last: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 16 },
  buttons: { gap: 12 },
  made: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: theme.accent, marginTop: 12 },
  done: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.positive,
    backgroundColor: theme.positiveSoft,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
}));
