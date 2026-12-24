import { FormScreen, useClose } from '@/components/FormScreen';
import { Button, Choice, Message, TextInput } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { moneyToText, parseRate } from '@/lib/money';
import { useState } from 'react';
import { Text, View } from 'react-native';

export default function TaxScreen() {
  const styles = useStyles();
  const { t } = useTranslation();
  const close = useClose('/admin');
  const { settings, updateSettings } = useAppContext();
  const { saving, error, save } = useSaving();
  const [mode, setMode] = useState(settings.taxMode);
  const [rate, setRate] = useState(settings.taxRate ? moneyToText(settings.taxRate) : '');
  const [checked, setChecked] = useState(false);
  const taxRate = parseRate(rate);

  const handleSave = () => {
    setChecked(true);
    if (mode !== 'none' && !taxRate) return;
    save(async () => {
      await updateSettings(mode === 'none' ? { taxMode: mode } : { taxMode: mode, taxRate: taxRate! });
      close();
    });
  };

  return (
    <FormScreen title={t('tax')} onClose={close}>
      <Choice
        label={t('tax')}
        options={[
          { value: 'none', label: t('taxNone') },
          { value: 'included', label: t('taxModeIncluded') },
          { value: 'added', label: t('taxModeAdded') },
        ]}
        value={mode}
        onChange={setMode}
      />
      <View style={styles.space} />
      {mode !== 'none' ? (
        <TextInput
          label={t('taxRate')}
          value={rate}
          onChangeText={setRate}
          keyboardType="decimal-pad"
          error={checked && !taxRate ? t('errTaxRate') : undefined}
        />
      ) : null}
      <Text style={styles.note}>{t('taxNote')}</Text>
      {error ? <Message text={error} /> : null}
      <Button title={saving ? t('saving') : t('save')} onPress={handleSave} disabled={saving} />
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  space: { height: 20 },
  note: { fontSize: 14, lineHeight: 20, color: theme.textMuted, marginBottom: 20 },
}));
