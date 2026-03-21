import { ArrowRightIcon, BoxesIcon, ChartIcon, PackageIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { colors } from '@/constants/designSystem';
import { onboardingSlides } from '@/constants/mockData';
import { useAppContext } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();
  const { setIsFirstLogin } = useAppContext();

  const handleNext = () => {
    if (currentSlide < onboardingSlides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      // Complete onboarding
      setIsFirstLogin(false);
      router.replace('/auth/login');
    }
  };

  const handleSkip = () => {
    setIsFirstLogin(false);
    router.replace('/auth/login');
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'package':
        return <PackageIcon width={120} height={120} color={colors.accent} />;
      case 'boxes':
        return <BoxesIcon width={120} height={120} color={colors.accent} />;
      case 'chart':
        return <ChartIcon width={120} height={120} color={colors.accent} />;
      default:
        return null;
    }
  };

  const slide = onboardingSlides[currentSlide];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>ShopManager</Text>
        <Button
          title="Skip"
          variant="secondary"
          size="small"
          onPress={handleSkip}
          style={styles.skipButton}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        scrollEnabled={false}
      >
        <View style={styles.iconContainer}>
          {getIcon(slide.icon)}
        </View>

        <Text style={styles.slideTitle}>{slide.title}</Text>
        <Text style={styles.slideDescription}>{slide.description}</Text>

        <View style={styles.dotsContainer}>
          {onboardingSlides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === currentSlide && styles.activeDot,
              ]}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={currentSlide === onboardingSlides.length - 1 ? 'Get Started' : 'Next'}
          variant="primary"
          size="large"
          onPress={handleNext}
          icon={currentSlide < onboardingSlides.length - 1 ? <ArrowRightIcon color={colors.white} /> : undefined}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.accent,
  },
  skipButton: {
    paddingHorizontal: 16,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    marginBottom: 40,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  slideDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gray300,
  },
  activeDot: {
    backgroundColor: colors.accent,
    width: 24,
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  nextButton: {
    width: '100%',
  },
});
