import { useAppContext } from '@/context/AppContext';
import { Redirect } from 'expo-router';

export default function Index() {
  const { settings, ownerExists, user } = useAppContext();
  if (user) return <Redirect href={user.role === 'owner' ? '/home' : '/sales'} />;
  if (ownerExists) return <Redirect href="/signin" />;
  return <Redirect href={settings.shopName ? '/setup' : '/onboarding'} />;
}
