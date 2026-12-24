import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';

import { AdminIcon, HomeIcon, InventoryIcon, PackageIcon, SalesIcon } from '@/components/icons';
import { shadows } from '@/constants/designSystem';
import { useAppContext } from '@/context/AppContext';
import { makeStyles, useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';

// ── Custom tab bar ───────────────────────────────────────────────────────────
// It stands below the screens, not on top of them, so it never covers a button.
function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const tabBarStyles = useTabBarStyles();
  const theme = useTheme();
  return (
    <View style={[tabBarStyles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={tabBarStyles.container} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = (options.title ?? route.name) as string;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({ type: 'tabLongPress', target: route.key });
          };

          // Render icon
          const iconColor = isFocused ? theme.accent : theme.textMuted;
          const renderIcon = () => {
            if (typeof options.tabBarIcon === 'function') {
              return options.tabBarIcon({ focused: isFocused, color: iconColor, size: 24 });
            }
            return null;
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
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

const useTabBarStyles = makeStyles((theme) => ({
  wrapper: { paddingTop: 8, paddingHorizontal: 16, backgroundColor: theme.background },
  container: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: theme.surface,
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: theme.border,
    ...shadows.lg,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  activeDot: {
    position: 'absolute',
    top: -2,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: theme.accent,
  },
  iconWrap: {
    width: 40,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  iconWrapActive: { backgroundColor: theme.accentSoft },
  label: { fontSize: 11, fontWeight: '600' },
  labelActive: { color: theme.accent, fontWeight: '700' },
  labelInactive: { color: theme.textMuted },
}));

// ── Layout ───────────────────────────────────────────────────────────────────
const tabs = [
  { name: 'home', Icon: HomeIcon, ownerOnly: false },
  { name: 'inventory', Icon: InventoryIcon, ownerOnly: false },
  { name: 'purchases', Icon: PackageIcon, ownerOnly: true },
  { name: 'sales', Icon: SalesIcon, ownerOnly: false },
  { name: 'admin', Icon: AdminIcon, ownerOnly: true },
] as const;

export default function MainLayout() {
  const { t } = useTranslation();
  const { isOwner } = useAppContext();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { width: '100%', maxWidth: 720, alignSelf: 'center' },
      }}
    >
      {tabs.map(({ name, Icon, ownerOnly }) => (
        <Tabs.Protected key={name} guard={isOwner || !ownerOnly}>
          <Tabs.Screen
            name={name}
            options={{
              title: t(name),
              tabBarIcon: ({ color }) => <Icon color={color} width={22} height={22} />,
            }}
          />
        </Tabs.Protected>
      ))}
    </Tabs>
  );
}
