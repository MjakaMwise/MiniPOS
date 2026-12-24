import { FormScreen, useClose } from '@/components/FormScreen';
import { ChevronRightIcon } from '@/components/icons';
import { Section } from '@/components/Section';
import { Button, Choice, Message, Thumb } from '@/components/ui';
import { useAppContext } from '@/context/AppContext';
import { listStaff } from '@/database/staff';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { useSaving } from '@/hooks/useSaving';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';

export default function PeopleScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const close = useClose('/admin');
  const { settings, updateSettings } = useAppContext();
  const { error, save } = useSaving();
  const people = useLiveQuery(listStaff) ?? [];

  return (
    <FormScreen title={t('people')} onClose={close}>
      <Text style={styles.note}>{t('peopleNote')}</Text>
      {people.map((person) => (
        <Pressable
          key={person.id}
          style={styles.row}
          onPress={() => router.push({ pathname: '/person', params: { id: person.id } })}
          accessibilityRole="button"
          accessibilityLabel={t('editPerson', { name: person.name })}
        >
          <Thumb name={person.name} />
          <Text style={styles.name}>{person.name}</Text>
          <Text style={styles.role}>{person.active ? t(person.role) : t('switchedOff')}</Text>
          <ChevronRightIcon width={18} height={18} color={theme.textMuted} />
        </Pressable>
      ))}
      <Button title={t('addCashier')} onPress={() => router.push('/person')} style={styles.add} />

      <Section title={t('cashierDiscount')}>
        <Choice
          label={t('cashierDiscount')}
          options={[
            { value: 'no', label: t('no') },
            { value: 'yes', label: t('yes') },
          ]}
          value={settings.cashierDiscount ? 'yes' : 'no'}
          onChange={(value) => save(() => updateSettings({ cashierDiscount: value === 'yes' }))}
        />
        {error ? <Message text={error} /> : null}
      </Section>
    </FormScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  note: { fontSize: 14, lineHeight: 21, color: theme.textSecondary, marginBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.divider,
  },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: theme.text },
  role: { fontSize: 13, fontWeight: '500', color: theme.textMuted },
  add: { marginTop: 20 },
}));
