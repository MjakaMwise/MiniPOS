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

export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [shopName, setShopName] = useState('');
  const router = useRouter();
  const { setIsAuthenticated, language, setShopName: setContextShopName, setIsFirstLogin } = useAppContext();

  const handleSignUp = () => {
    if (email && password && confirmPassword && shopName) {
      if (password === confirmPassword) {
        setIsAuthenticated(true);
        setContextShopName(shopName);
        setIsFirstLogin(false);
        router.replace('/(main)/home');
      }
    }
  };

  const handleLoginPress = () => {
    router.back();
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
          <Text style={styles.tagline}>Create Your Account</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.title}>{getTranslation('signup', language)}</Text>

          <TextInput
            label={getTranslation('shopName', language)}
            placeholder="My Retail Store"
            value={shopName}
            onChangeText={setShopName}
            containerStyle={styles.inputContainer}
          />

          <TextInput
            label={getTranslation('email', language)}
            placeholder="your@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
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

          <TextInput
            label={getTranslation('confirmPassword', language)}
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            containerStyle={styles.inputContainer}
          />

          <Button
            title={getTranslation('signup', language)}
            variant="primary"
            size="large"
            onPress={handleSignUp}
            style={styles.button}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {getTranslation('alreadyHaveAccount', language)}{' '}
            </Text>
            <Button
              title={getTranslation('loginHere', language)}
              variant="secondary"
              size="small"
              onPress={handleLoginPress}
              style={styles.loginButton}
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
  loginButton: {
    marginLeft: 4,
  },
});
