import { ChevronRightIcon, CloseIcon, LogoutIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { getTranslation, type Language } from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { useDatabase } from '@nozbe/watermelondb/react';
import User from '@/database/models/User';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    FlatList,
    Modal,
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
  const { language, setLanguage, setIsAuthenticated, shopName } = useAppContext();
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
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{getTranslation('settings', language)}</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Admin Menu */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {getTranslation('admin', language)}
          </Text>

          {/* Manage Users */}
          <Card
            style={styles.menuItem}
            onPress={() => setActiveModal('users')}
          >
            <View style={styles.menuContent}>
              <View>
                <Text style={styles.menuTitle}>
                  {getTranslation('manageUsers', language)}
                </Text>
                <Text style={styles.menuSubtitle}>
                  Manage team members and roles
                </Text>
              </View>
              <ChevronRightIcon color={colors.gray400} />
            </View>
          </Card>

          {/* Shop Details */}
          <Card
            style={styles.menuItem}
            onPress={() => setActiveModal('shop')}
          >
            <View style={styles.menuContent}>
              <View>
                <Text style={styles.menuTitle}>
                  {getTranslation('shopDetails', language)}
                </Text>
                <Text style={styles.menuSubtitle}>View shop information</Text>
              </View>
              <ChevronRightIcon color={colors.gray400} />
            </View>
          </Card>

          {/* Language */}
          <Card
            style={styles.menuItem}
            onPress={() => setActiveModal('language')}
          >
            <View style={styles.menuContent}>
              <View>
                <Text style={styles.menuTitle}>
                  {getTranslation('language', language)}
                </Text>
                <Text style={styles.menuSubtitle}>
                  {languages.find((l) => l.code === language)?.name}
                </Text>
              </View>
              <ChevronRightIcon color={colors.gray400} />
            </View>
          </Card>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Button
            title={getTranslation('logout', language)}
            variant="danger"
            size="large"
            icon={<LogoutIcon color={colors.white} />}
            onPress={handleLogout}
            style={styles.logoutButton}
          />
        </View>
      </ScrollView>

      {/* Manage Users Modal */}
      <Modal
        visible={activeModal === 'users'}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {getTranslation('manageUsers', language)}
            </Text>
            <Pressable onPress={() => setActiveModal(null)}>
              <CloseIcon color={colors.textPrimary} />
            </Pressable>
          </View>

          <FlatList
            data={users}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Card style={styles.userCard}>
                <View style={styles.userHeader}>
                  <View>
                    <Text style={styles.userName}>{item.name}</Text>
                    <Text style={styles.userEmail}>{item.email}</Text>
                  </View>
                  <Badge
                    label={item.role === 'admin' ? getTranslation('adminRole', language) : getTranslation('staff', language)}
                    variant={item.role === 'admin' ? 'primary' : 'success'}
                  />
                </View>
              </Card>
            )}
            contentContainerStyle={styles.listContainer}
          />
        </View>
      </Modal>

      {/* Shop Details Modal */}
      <Modal
        visible={activeModal === 'shop'}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {getTranslation('shopDetails', language)}
            </Text>
            <Pressable onPress={() => setActiveModal(null)}>
              <CloseIcon color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.detailsContent}
            contentContainerStyle={styles.detailsContainer}
            showsVerticalScrollIndicator={false}
          >
            <Card style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {getTranslation('shopName', language)}
                </Text>
                <Text style={styles.detailValue}>{shopName}</Text>
              </View>
            </Card>

            <Card style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {getTranslation('address', language)}
                </Text>
                <Text style={styles.detailValue}>123 Main Street, Springfield</Text>
              </View>
            </Card>

            <Card style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {getTranslation('phone', language)}
                </Text>
                <Text style={styles.detailValue}>+1 (555) 123-4567</Text>
              </View>
            </Card>

            <Card style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Email</Text>
                <Text style={styles.detailValue}>shop@demoshop.com</Text>
              </View>
            </Card>
          </ScrollView>
        </View>
      </Modal>

      {/* Language Selection Modal */}
      <Modal
        visible={activeModal === 'language'}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {getTranslation('language', language)}
            </Text>
            <Pressable onPress={() => setActiveModal(null)}>
              <CloseIcon color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.languageContent}>
            {languages.map((lang) => (
              <Pressable
                key={lang.code}
                style={[
                  styles.languageOption,
                  language === lang.code && styles.languageOptionActive,
                ]}
                onPress={() => handleLanguageSelect(lang.code)}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    language === lang.code &&
                      styles.languageOptionTextActive,
                  ]}
                >
                  {lang.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundAlt,
  },
  header: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  menuItem: {
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  menuContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  menuSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  logoutButton: {
    width: '100%',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userCard: {
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  detailsContent: {
    flex: 1,
  },
  detailsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  detailCard: {
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'column',
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 24,
  },
  languageContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 16,
  },
  languageOption: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    alignItems: 'center',
  },
  languageOptionActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  languageOptionText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  languageOptionTextActive: {
    color: colors.accent,
  },
});
