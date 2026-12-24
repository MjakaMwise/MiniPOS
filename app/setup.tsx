import { NewPinFields, pinProblem } from '@/components/PinFields';
import { RecoveryCode } from '@/components/RecoveryCode';
import { RestoreBackup } from '@/components/RestoreBackup';
import { StartScreen } from '@/components/StartScreen';
import { Button, Choice, Message, TextInput } from '@/components/ui';
import { languages } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { saveSettings } from '@/database/settings';
import { createOwner, type Staff } from '@/database/staff';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { randomBytes } from '@/lib/random';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

/** The first start: the name of the shop, and an owner with a PIN. Or a backup of another phone. */
export default function SetUpScreen() {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const { shop, settings, updateSettings, ownerExists, user, signedIn } = useAppContext();
  const { saving, error, save } = useSaving();
  // Empty at the first start, filled in after a backup is loaded
  const [typedShopName, setShopName] = useState<string | null>(null);
  const shopName = typedShopName ?? settings.shopName;
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [repeated, setRepeated] = useState('');
  const [checked, setChecked] = useState(false);
  const [made, setMade] = useState<{ owner: Staff; recoveryCode: string } | null>(null);
  const [loadedShop, setLoadedShop] = useState('');

  if (user) return <Redirect href="/" />;
  if (made) {
    return (
      <StartScreen title={shopName}>
        <RecoveryCode code={made.recoveryCode} onDone={() => save(() => signedIn(made.owner))} />
        {error ? <Message text={error} /> : null}
      </StartScreen>
    );
  }
  if (ownerExists) return <Redirect href="/" />;

  const open = () => {
    setChecked(true);
    if (!shopName.trim() || !name.trim() || pinProblem(pin) || pin !== repeated) return;
    save(async () =>
      setMade(
        await createOwner(shop, { name, pin }, randomBytes, (db) =>
          saveSettings(db, { shopName: shopName.trim() })
        )
      )
    );
  };

  return (
    <StartScreen title={t('setUpTitle')}>
      <Text style={styles.text}>{t('setUpText')}</Text>
      <Choice
        label={t('language')}
        options={languages.map(({ code, name }) => ({ value: code, label: name }))}
        value={language}
        onChange={(value) => save(() => updateSettings({ language: value }))}
      />
      <View style={styles.space} />
      {loadedShop ? (
        <Text style={styles.loaded}>{t('recordsLoaded', { shop: loadedShop })}</Text>
      ) : null}
      <TextInput
        label={t('shopName')}
        placeholder={t('shopNameExample')}
        value={shopName}
        onChangeText={setShopName}
        maxLength={60}
        error={checked && !shopName.trim() ? t('errShopName') : undefined}
      />
      <TextInput
        label={t('ownerName')}
        hint={t('ownerNameHint')}
        value={name}
        onChangeText={setName}
        maxLength={40}
        error={checked && !name.trim() ? t('errPersonName') : undefined}
      />
      <NewPinFields
        label={t('choosePin')}
        hint={t('pinHint')}
        pin={pin}
        repeated={repeated}
        onChangePin={setPin}
        onChangeRepeated={setRepeated}
        checked={checked}
      />
      {error ? <Message text={error} /> : null}
      <Button
        title={saving ? t('saving') : t('openShop')}
        size="large"
        onPress={open}
        disabled={saving}
      />
      {loadedShop ? null : (
        <View style={styles.backup}>
          <Text style={styles.text}>{t('backupFirst')}</Text>
          <RestoreBackup
            onLoaded={(name) => {
              setShopName(null);
              setLoadedShop(name);
            }}
          />
        </View>
      )}
    </StartScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  text: { fontSize: 15, lineHeight: 22, color: theme.textSecondary, marginBottom: 16 },
  space: { height: 20 },
  loaded: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    color: theme.positive,
    backgroundColor: theme.positiveSoft,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  backup: { marginTop: 40, paddingTop: 20, borderTopWidth: 1, borderTopColor: theme.border },
}));
