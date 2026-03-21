import { Tabs } from 'expo-router';

import { AdminIcon, HomeIcon, InventoryIcon, PackageIcon, SalesIcon } from '@/components/icons';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';

export default function MainLayout() {
  const { language } = useAppContext();

  const screenOptions = {
    headerShown: false,
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.gray400,
    tabBarStyle: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingBottom: 8,
      paddingTop: 8,
    },
  };

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="home"
        options={{
          title: getTranslation('home', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <HomeIcon color={color} width={28} height={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: getTranslation('inventory', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <InventoryIcon color={color} width={28} height={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="purchases"
        options={{
          title: 'Purchases',
          tabBarIcon: ({ color }: { color: string }) => (
            <PackageIcon color={color} width={28} height={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="sales"
        options={{
          title: getTranslation('sales', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <SalesIcon color={color} width={28} height={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: getTranslation('admin', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <AdminIcon color={color} width={28} height={28} />
          ),
        }}
      />
    </Tabs>
  );
}
