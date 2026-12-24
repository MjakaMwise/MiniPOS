import { useState } from 'react';
import { View } from 'react-native';

import { Button, TextInput } from '@/components/ui';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';

interface CancelRecordProps {
  title: string;
  hint: string;
  onCancel: (reason: string) => Promise<void>;
}

/** Cancels a sale or a delivery, after a reason is typed. The record itself stays. */
export function CancelRecord({ title, hint, onCancel }: CancelRecordProps) {
  const styles = useStyles();
  const { t } = useTranslation();
  const { saving, error, save } = useSaving();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');

  if (!open) {
    return (
      <View style={styles.box}>
        <Button title={title} variant="danger" onPress={() => setOpen(true)} />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <TextInput
        label={t('why')}
        hint={hint}
        value={reason}
        onChangeText={setReason}
        maxLength={120}
        error={error || undefined}
        autoFocus
      />
      <View style={styles.buttons}>
        <Button
          title={t('keepIt')}
          variant="secondary"
          onPress={() => setOpen(false)}
          disabled={saving}
          style={styles.half}
        />
        <Button
          title={saving ? t('saving') : title}
          variant="danger"
          onPress={() => save(() => onCancel(reason))}
          disabled={saving}
          style={styles.half}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  box: { marginTop: 40 },
  buttons: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
}));
