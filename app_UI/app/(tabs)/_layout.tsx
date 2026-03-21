import { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';

import { AdminIcon, HomeIcon, InventoryIcon, SalesIcon } from '@/components/icons';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';

export default function TabLayout() {
  const { language } = useAppContext();

  const screenOptions: BottomTabNavigationOptions = {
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
          tabBarIcon: ({ color }) => <HomeIcon color={color} width={28} height={28} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: getTranslation('inventory', language),
          tabBarIcon: ({ color }) => <InventoryIcon color={color} width={28} height={28} />,
        }}
      />
      <Tabs.Screen
        name="sales"
        options={{
          title: getTranslation('sales', language),
          tabBarIcon: ({ color }) => <SalesIcon color={color} width={28} height={28} />,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: getTranslation('admin', language),
          tabBarIcon: ({ color }) => <AdminIcon color={color} width={28} height={28} />,
        }}
      />
    </Tabs>
  );
}
