import { Button, TextInput } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { setIsAuthenticated, language,setIsFirstLogin } = useAppContext();

  const handleLogin = () => {
    // Simulate login - no real backend
    if (email && password) {
      setIsAuthenticated(true);
      setIsFirstLogin(false);
      router.replace('/(main)/home');
    }
  };

  const handleSignUpPress = () => {
    router.push('/auth/signup');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>ShopManager</Text>
          <Text style={styles.tagline}>Retail Made Simple</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.title}>{getTranslation('login', language)}</Text>

          <TextInput
            label={getTranslation('email', language)}
            placeholder="your@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            editable
            containerStyle={styles.inputContainer}
          />

          <TextInput
            label={getTranslation('password', language)}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            containerStyle={styles.inputContainer}
          />

          <Button
            title={getTranslation('login', language)}
            variant="primary"
            size="large"
            onPress={handleLogin}
            style={styles.button}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {getTranslation('dontHaveAccount', language)}{' '}
            </Text>
            <Button
              title={getTranslation('signUpHere', language)}
              variant="secondary"
              size="small"
              onPress={handleSignUpPress}
              style={styles.signupButton}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 48,
    alignItems: 'center',
  },
  logo: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  formContainer: {
    width: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 20,
  },
  button: {
    marginTop: 8,
    marginBottom: 24,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  footerText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  signupButton: {
    marginLeft: 4,
  },
});
