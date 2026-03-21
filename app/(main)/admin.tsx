import { ChevronRightIcon, CloseIcon, LogoutIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation, type Language } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import type { ThemeMode } from '@/context/AppContext';
import { useDatabase } from '@nozbe/watermelondb/react';
import User from '@/database/models/User';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminScreen() {
  const { language, setLanguage, setIsAuthenticated, shopName, themeMode, setThemeMode } = useAppContext();
  const database = useDatabase();
  const router = useRouter();
  const [activeModal, setActiveModal] = React.useState<
    'users' | 'shop' | 'language' | null
  >(null);
  const [users, setUsers] = useState<UserData[]>([]);

  useEffect(() => {
    const subscription = database
      .get<User>('users')
      .query()
      .observe()
      .subscribe((results) => {
        setUsers(results.map((u) => ({
          id: u.id, name: u.name, email: u.email, role: u.role,
        })));
      });
    return () => subscription.unsubscribe();
  }, [database]);

  const languages: { code: Language; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
  ];

  const handleLogout = () => {
    setIsAuthenticated(false);
    router.replace('/auth/login');
  };

  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang);
    setActiveModal(null);
  };

  const thumbColors = (name: string) => {
    const bgs = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE'];
    const texts = ['#1D4ED8', '#065F46', '#92400E', '#9D174D', '#5B21B6'];
    const i = (name.charCodeAt(0) + name.length) % bgs.length;
    return { bg: bgs[i], text: texts[i] };
  };

  const menuItems = [
    { key: 'users' as const, titleKey: 'manageUsers', subtitle: 'Manage team members and roles', emoji: '👥' },
    { key: 'shop' as const, titleKey: 'shopDetails', subtitle: 'View shop information', emoji: '🏪' },
    { key: 'language' as const, titleKey: 'language', subtitle: languages.find((l) => l.code === language)?.name || '', emoji: '🌍' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{getTranslation('settings', language)}</Text>
        <Text style={styles.headerSubtitle}>Manage your store</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{getTranslation('admin', language)}</Text>
          {menuItems.map((item) => (
            <Pressable
              key={item.key}
              style={styles.menuCard}
              onPress={() => setActiveModal(item.key)}
            >
              <View style={styles.menuCardLeft}>
                <Text style={styles.menuEmoji}>{item.emoji}</Text>
                <View>
                  <Text style={styles.menuTitle}>{getTranslation(item.titleKey, language)}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
              </View>
              <ChevronRightIcon color="#9CA3AF" />
            </Pressable>
          ))}
        </View>

        {/* Theme Toggle */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.themeCard}>
            <View style={styles.themeCardTop}>
              <Text style={styles.menuEmoji}>
                {themeMode === 'dark' ? '🌙' : themeMode === 'system' ? '⚙️' : '☀️'}
              </Text>
              <View>
                <Text style={styles.menuTitle}>Theme</Text>
                <Text style={styles.menuSubtitle}>
                  {themeMode === 'dark' ? 'Dark mode' : themeMode === 'system' ? 'Follow system' : 'Light mode'}
                </Text>
              </View>
            </View>
            <View style={styles.themeToggleRow}>
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <Pressable
                  key={mode}
                  style={[styles.themeToggleBtn, themeMode === mode && styles.themeToggleBtnActive]}
                  onPress={() => setThemeMode(mode)}
                >
                  <Text style={styles.themeToggleEmoji}>
                    {mode === 'light' ? '☀️' : mode === 'dark' ? '🌙' : '⚙️'}
                  </Text>
                  <Text style={[styles.themeToggleText, themeMode === mode && styles.themeToggleTextActive]}>
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Pressable style={styles.logoutBtn} onPress={handleLogout}>
            <LogoutIcon color="#FFFFFF" />
            <Text style={styles.logoutText}>{getTranslation('logout', language)}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Manage Users Modal */}
      <Modal visible={activeModal === 'users'} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{getTranslation('manageUsers', language)}</Text>
            <Pressable onPress={() => setActiveModal(null)} style={styles.modalCloseBtn}>
              <CloseIcon width={22} height={22} color="#374151" />
            </Pressable>
          </View>
          <FlatList
            data={users}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.modalListContent}
            renderItem={({ item }) => {
              const { bg, text } = thumbColors(item.name);
              return (
                <View style={styles.userRow}>
                  <View style={[styles.userThumb, { backgroundColor: bg }]}>
                    <Text style={[styles.userThumbText, { color: text }]}>{item.name.charAt(0)}</Text>
                  </View>
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.name}</Text>
                    <Text style={styles.userEmail}>{item.email}</Text>
                  </View>
                  <View style={[styles.roleBadge, item.role === 'admin' ? styles.roleBadgeAdmin : styles.roleBadgeStaff]}>
                    <Text style={[styles.roleBadgeText, item.role === 'admin' ? styles.roleBadgeAdminText : styles.roleBadgeStaffText]}>
                      {item.role === 'admin' ? 'Admin' : 'Staff'}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        </View>
      </Modal>

      {/* Shop Details Modal */}
      <Modal visible={activeModal === 'shop'} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{getTranslation('shopDetails', language)}</Text>
            <Pressable onPress={() => setActiveModal(null)} style={styles.modalCloseBtn}>
              <CloseIcon width={22} height={22} color="#374151" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalListContent}>
            {[
              { label: getTranslation('shopName', language), value: shopName },
              { label: getTranslation('address', language), value: '123 Main Street, Springfield' },
              { label: getTranslation('phone', language), value: '+1 (555) 123-4567' },
              { label: 'Email', value: 'shop@demoshop.com' },
            ].map((detail, i) => (
              <View key={i} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{detail.label}</Text>
                <Text style={styles.detailValue}>{detail.value}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Language Modal */}
      <Modal visible={activeModal === 'language'} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{getTranslation('language', language)}</Text>
            <Pressable onPress={() => setActiveModal(null)} style={styles.modalCloseBtn}>
              <CloseIcon width={22} height={22} color="#374151" />
            </Pressable>
          </View>
          <View style={styles.languageContent}>
            {languages.map((lang) => (
              <Pressable
                key={lang.code}
                style={[styles.languageOption, language === lang.code && styles.languageOptionActive]}
                onPress={() => handleLanguageSelect(lang.code)}
              >
                <Text style={[styles.languageOptionText, language === lang.code && styles.languageOptionTextActive]}>
                  {lang.name}
                </Text>
                {language === lang.code && (
                  <View style={styles.langCheck}>
                    <Text style={styles.langCheckText}>✓</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const ACCENT = colors.accent;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 16 : 14,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 4 },
  headerSubtitle: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },

  content: { flex: 1 },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },

  // Menu cards
  menuCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  menuCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  menuEmoji: { fontSize: 28 },
  menuTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 2 },
  menuSubtitle: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },

  // Logout
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingVertical: 16, borderRadius: 16, backgroundColor: '#EF4444',
  },
  logoutText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 18,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  modalCloseBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  modalListContent: { padding: 20, paddingBottom: 48 },

  // Users
  userRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  userThumb: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  userThumbText: { fontSize: 16, fontWeight: '700' },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 2 },
  userEmail: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  roleBadgeAdmin: { backgroundColor: '#DBEAFE' },
  roleBadgeStaff: { backgroundColor: '#D1FAE5' },
  roleBadgeText: { fontSize: 11, fontWeight: '700' },
  roleBadgeAdminText: { color: '#1D4ED8' },
  roleBadgeStaffText: { color: '#065F46' },

  // Details
  detailRow: {
    paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  detailLabel: { fontSize: 12, fontWeight: '600', color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 6 },
  detailValue: { fontSize: 16, fontWeight: '600', color: '#111827' },

  // Language
  languageContent: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, gap: 12 },
  languageOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 18, paddingHorizontal: 20,
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 16,
  },
  languageOptionActive: { borderColor: ACCENT, backgroundColor: '#F0FDF4' },
  languageOptionText: { fontSize: 17, fontWeight: '600', color: '#374151' },
  languageOptionTextActive: { color: ACCENT },
  langCheck: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
  },
  langCheckText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  // Theme toggle
  themeCard: {
    backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  themeCardTop: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14,
  },
  themeToggleRow: {
    flexDirection: 'row', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 4,
  },
  themeToggleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 10,
  },
  themeToggleBtnActive: {
    backgroundColor: ACCENT,
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 6, elevation: 3,
  },
  themeToggleEmoji: { fontSize: 14 },
  themeToggleText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  themeToggleTextActive: { color: '#FFFFFF' },
});
