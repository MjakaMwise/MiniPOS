import { FormScreen, useClose } from '@/components/FormScreen';
import { NewPinFields, PinField, pinProblem } from '@/components/PinFields';
import { RecoveryCode } from '@/components/RecoveryCode';
import { Button, Message, TextInput } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import {
  addCashier,
  listStaff,
  renewRecoveryCode,
  setStaffActive,
  updateStaff,
  type Staff,
} from '@/database/staff';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { randomBytes } from '@/lib/random';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

/** /person adds a cashier, /person?id=3 changes somebody. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const close = useClose('/people');
  const people = useLiveQuery(listStaff);
  const person = people?.find((p) => String(p.id) === id);

  return (
    <FormScreen title={person ? t('editPerson', { name: person.name }) : t('addCashier')} onClose={close}>
      {id && !person ? (
        people && <Message text={t('errRecordGone')} />
      ) : (
        <PersonForm key={id ?? 'new'} person={person} onClose={close} />
      )}
    </FormScreen>
  );
}

function PersonForm({ person, onClose }: { person?: Staff; onClose: () => void }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const { shop, user, signedIn } = useAppContext();
  const { saving, error, save } = useSaving();
  const [name, setName] = useState(person?.name ?? '');
  const [pin, setPin] = useState('');
  const [repeated, setRepeated] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [checked, setChecked] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');

  const isMe = person !== undefined && person.id === user?.id;
  const pinWanted = !person || pin !== '' || repeated !== '';

  const handleSave = () => {
    setChecked(true);
    if (!user || !name.trim()) return;
    if (pinWanted && (pinProblem(pin) || pin !== repeated)) return;
    save(async () => {
      if (!person) await addCashier(shop, user.id, { name, pin }, randomBytes);
      else await updateStaff(shop, user.id, person.id, { name, pin, currentPin }, randomBytes);
      // The new name counts from the next sale on, not only after signing in again
      if (isMe) await signedIn({ ...user, name: name.trim() });
      onClose();
    });
  };

  if (recoveryCode) return <RecoveryCode code={recoveryCode} onDone={onClose} />;
  return (
    <>
      <TextInput
        label={t('personName')}
        value={name}
        onChangeText={setName}
        maxLength={40}
        error={checked && !name.trim() ? t('errPersonName') : undefined}
      />
      {isMe ? (
        <PinField
          label={t('currentPin')}
          hint={t('currentPinHint')}
          value={currentPin}
          onChange={setCurrentPin}
        />
      ) : null}
      <NewPinFields
        label={person ? t('newPin') : t('choosePin')}
        hint={person ? t('newPinHint') : t('pinHint')}
        pin={pin}
        repeated={repeated}
        onChangePin={setPin}
        onChangeRepeated={setRepeated}
        checked={checked && pinWanted}
      />
      {error ? <Message text={error} /> : null}
      <Button title={saving ? t('saving') : t('save')} onPress={handleSave} disabled={saving} />

      {isMe ? (
        <View style={styles.more}>
          <Text style={styles.note}>{t('newRecoveryHint')}</Text>
          <Button
            title={t('newRecoveryCode')}
            variant="secondary"
            disabled={saving}
            onPress={() =>
              save(async () =>
                setRecoveryCode(await renewRecoveryCode(shop, person.id, currentPin, randomBytes))
              )
            }
          />
        </View>
      ) : null}
      {person?.role === 'cashier' ? (
        <View style={styles.more}>
          <Button
            title={person.active ? t('switchOff') : t('switchOn')}
            variant={person.active ? 'danger' : 'secondary'}
            disabled={saving}
            onPress={() =>
              save(async () => {
                if (user) await setStaffActive(shop, user.id, person.id, !person.active);
                onClose();
              })
            }
          />
        </View>
      ) : null}
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  more: { gap: 10, marginTop: 36 },
  note: { fontSize: 14, lineHeight: 20, color: theme.textSecondary },
}));
