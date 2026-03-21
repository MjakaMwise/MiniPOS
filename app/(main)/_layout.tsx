import { Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { AdminIcon, HomeIcon, InventoryIcon, PackageIcon, SalesIcon } from '@/components/icons';
import { colors } from '@/constants/designSystem';
import { getTranslation } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';

// ── Custom floating tab bar ──────────────────────────────────────────────────
function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  return (
    <View style={tabBarStyles.wrapper}>
      <View style={tabBarStyles.container}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = (options.title ?? route.name) as string;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          // Render icon
          const iconColor = isFocused ? colors.accent : '#9CA3AF';
          const renderIcon = () => {
            if (typeof options.tabBarIcon === 'function') {
              return options.tabBarIcon({ focused: isFocused, color: iconColor, size: 24 });
            }
            return null;
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={tabBarStyles.tab}
            >
              {/* Active indicator dot */}
              {isFocused && <View style={tabBarStyles.activeDot} />}

              {/* Icon container */}
              <View style={[tabBarStyles.iconWrap, isFocused && tabBarStyles.iconWrapActive]}>
                {renderIcon()}
              </View>

              {/* Label */}
              <Text
                style={[
                  tabBarStyles.label,
                  isFocused ? tabBarStyles.labelActive : tabBarStyles.labelInactive,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const ACCENT = colors.accent;

const tabBarStyles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: -2,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: ACCENT,
  },
  iconWrap: {
    width: 40,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  iconWrapActive: {
    backgroundColor: `${ACCENT}14`,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  labelActive: {
    color: ACCENT,
    fontWeight: '700',
  },
  labelInactive: {
    color: '#9CA3AF',
  },
});

// ── Layout ───────────────────────────────────────────────────────────────────
export default function MainLayout() {
  const { language } = useAppContext();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: getTranslation('home', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <HomeIcon color={color} width={22} height={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: getTranslation('inventory', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <InventoryIcon color={color} width={22} height={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="purchases"
        options={{
          title: 'Purchases',
          tabBarIcon: ({ color }: { color: string }) => (
            <PackageIcon color={color} width={22} height={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="sales"
        options={{
          title: getTranslation('sales', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <SalesIcon color={color} width={22} height={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: getTranslation('admin', language),
          tabBarIcon: ({ color }: { color: string }) => (
            <AdminIcon color={color} width={22} height={22} />
          ),
        }}
      />
    </Tabs>
  );
}
