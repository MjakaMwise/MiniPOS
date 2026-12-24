import { useAppContext } from '@/context/AppContext';
import { Redirect } from 'expo-router';

export default function Index() {
  const { shopName } = useAppContext().settings;
  return <Redirect href={shopName ? '/home' : '/onboarding'} />;
}
