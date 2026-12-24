import { PinField } from '@/components/PinFields';
import { StartScreen } from '@/components/StartScreen';
import { Button, Message, Thumb } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import { listStaff, signIn } from '@/database/staff';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function SignInScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { t } = useTranslation();
  const { shop, settings, ownerExists, user, signedIn } = useAppContext();
  const { saving, error, save } = useSaving();
  const people = useLiveQuery(listStaff)?.filter((person) => person.active);
  const [chosen, setChosen] = useState<number | null>(null);
  const [pin, setPin] = useState('');

  if (user || !ownerExists) return <Redirect href="/" />;
  if (!people) return null;
  const id = people.length === 1 ? people[0].id : chosen;

  const open = () => {
    if (id === null) return;
    save(async () => {
      // The next try starts with an empty field
      setPin('');
      await signedIn(await signIn(shop, id, pin));
    });
  };

  return (
    <StartScreen title={settings.shopName}>
      {people.length > 1 ? <Text style={styles.question}>{t('signInTitle')}</Text> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={t('signInTitle')} style={styles.people}>
        {people.map((person) => {
          const isChosen = person.id === id;
          return (
            <Pressable
              key={person.id}
              style={[styles.person, isChosen && styles.personChosen]}
              onPress={() => {
                setChosen(person.id);
                setPin('');
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen }}
              accessibilityLabel={person.name}
            >
              <Thumb name={person.name} size={36} />
              <Text style={styles.name}>{person.name}</Text>
              <Text style={styles.role}>{t(person.role)}</Text>
            </Pressable>
          );
        })}
      </View>
      {id !== null ? (
        <>
          <PinField key={id} label={t('pin')} value={pin} onChange={setPin} onSubmit={open} autoFocus />
          {error ? <Message text={error} /> : null}
          <View style={styles.space} />
          <Button
            title={saving ? t('checking') : t('signIn')}
            size="large"
            onPress={open}
            disabled={saving}
          />
        </>
      ) : null}
      <Pressable
        style={styles.forgot}
        onPress={() => router.push('/recover')}
        accessibilityRole="button"
      >
        <Text style={styles.forgotText}>{t('forgotPin')}</Text>
      </Pressable>
    </StartScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  question: { fontSize: 15, fontWeight: '600', color: theme.textSecondary, marginBottom: 10 },
  people: { gap: 10, marginBottom: 20 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.border,
  },
  personChosen: { borderColor: theme.accent, backgroundColor: theme.accentSoft },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: theme.text },
  role: { fontSize: 13, fontWeight: '500', color: theme.textSecondary },
  space: { height: 4 },
  forgot: { alignSelf: 'center', padding: 16, marginTop: 8 },
  forgotText: { fontSize: 15, fontWeight: '600', color: theme.accent },
}));
