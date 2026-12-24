import { FormScreen, useClose } from '@/components/FormScreen';
import { NewPinFields, pinProblem } from '@/components/PinFields';
import { RecoveryCode } from '@/components/RecoveryCode';
import { Button, Message, TextInput } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import { recoverOwner, type Staff } from '@/database/staff';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { randomBytes } from '@/lib/random';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

/** A forgotten PIN. Only the recovery code opens the shop again. */
export default function RecoverScreen() {
  const styles = useStyles();
  const { t } = useTranslation();
  const close = useClose('/signin');
  const { shop, ownerExists, user, signedIn } = useAppContext();
  const { saving, error, save } = useSaving();
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [repeated, setRepeated] = useState('');
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState<{ owner: Staff; recoveryCode: string } | null>(null);

  if (user || !ownerExists) return <Redirect href="/" />;
  if (done) {
    const open = () => save(() => signedIn(done.owner));
    return (
      <FormScreen title={t('forgotPin')} onClose={open}>
        <RecoveryCode code={done.recoveryCode} onDone={open} />
        {error ? <Message text={error} /> : null}
      </FormScreen>
    );
  }

  const handleSave = () => {
    setChecked(true);
    if (!code.trim() || pinProblem(pin) || pin !== repeated) return;
    save(async () => setDone(await recoverOwner(shop, { code, pin }, randomBytes)));
  };

  return (
    <FormScreen title={t('forgotPin')} onClose={close}>
      <Text style={styles.title}>{t('cashier')}</Text>
      <Text style={styles.text}>{t('forgotCashier')}</Text>
      <Text style={styles.title}>{t('owner')}</Text>
      <Text style={styles.text}>{t('forgotOwner')}</Text>
      <TextInput
        label={t('recoveryCode')}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={30}
        error={checked && !code.trim() ? t('errRecoveryCode') : undefined}
      />
      <NewPinFields
        label={t('newPin')}
        hint={t('pinHint')}
        pin={pin}
        repeated={repeated}
        onChangePin={setPin}
        onChangeRepeated={setRepeated}
        checked={checked}
      />
      {error ? <Message text={error} /> : null}
      <Button
        title={saving ? t('checking') : t('setNewPin')}
        size="large"
        onPress={handleSave}
        disabled={saving}
      />
      <Text style={[styles.text, styles.last]}>{t('forgotLast')}</Text>
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  title: { fontSize: 15, fontWeight: '700', color: theme.text, marginBottom: 4 },
  text: { fontSize: 14, lineHeight: 21, color: theme.textSecondary, marginBottom: 18 },
  last: { marginTop: 32 },
}));
