import { useAppContext } from '@/context/AppContext';
import { Redirect } from 'expo-router';

export default function Index() {
  const { isAuthenticated, isFirstLogin } = useAppContext();

  if (isFirstLogin) {
    return <Redirect href="/onboarding" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/auth/login" />;
  }

  return <Redirect href="/(main)/home" />;
}
