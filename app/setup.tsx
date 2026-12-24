import { Button, Choice, TextInput } from '@/components/ui';
import { APP_NAME, languages } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { makeStyles } from '@/hooks/useTheme';
import { errorText, useTranslation } from '@/hooks/useTranslation';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** The first start: the shop only needs a name. */
export default function SetUpScreen() {
  const styles = useStyles();
  const { t, language } = useTranslation();
  const { settings, updateSettings } = useAppContext();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const open = async () => {
    if (!name.trim()) return setError(t('errShopName'));
    await updateSettings({ shopName: name.trim() }).catch((e) => setError(errorText(e, t)));
  };

  if (settings.shopName) return <Redirect href="/home" />;

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>{APP_NAME}</Text>
          <Text style={styles.title}>{t('setUpTitle')}</Text>
          <Text style={styles.text}>{t('setUpText')}</Text>
          <Choice
            label={t('language')}
            options={languages.map(({ code, name }) => ({ value: code, label: name }))}
            value={language}
            onChange={(value) =>
              updateSettings({ language: value }).catch((e) => setError(errorText(e, t)))
            }
          />
          <TextInput
            label={t('shopName')}
            placeholder={t('shopNameExample')}
            value={name}
            onChangeText={setName}
            onSubmitEditing={open}
            maxLength={60}
            error={error}
            containerStyle={styles.name}
          />
          <Button title={t('openShop')} size="large" onPress={open} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: { flex: 1, backgroundColor: theme.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 20,
  },
  logo: { fontSize: 30, fontWeight: '700', color: theme.accent, textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: theme.text, marginTop: 40, marginBottom: 8 },
  text: { fontSize: 15, lineHeight: 22, color: theme.textSecondary, marginBottom: 20 },
  name: { marginTop: 20 },
}));
