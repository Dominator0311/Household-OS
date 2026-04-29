import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users, Wrench, Car, Settings, ChevronRight, Package } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, layout } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type MenuItem = {
  title: string;
  description: string;
  icon: React.ComponentType<{ size: number; color: string }>;
  route: Href;
};

const menuItems: MenuItem[] = [
  {
    title: 'My Orders',
    description: 'Track and view past orders',
    icon: Package,
    route: '/(app)/(more)/orders' as Href,
  },
  {
    title: 'Staff',
    description: 'Manage household staff records',
    icon: Users,
    route: '/(app)/(more)/staff' as Href,
  },
  {
    title: 'Services',
    description: 'Local service provider directory',
    icon: Wrench,
    route: '/(app)/(more)/services' as Href,
  },
  {
    title: 'Vehicles',
    description: 'Manage household vehicles',
    icon: Car,
    route: '/(app)/(more)/vehicles' as Href,
  },
  {
    title: 'Settings',
    description: 'Profile and app preferences',
    icon: Settings,
    route: '/(app)/(more)/profile' as Href,
  },
];

export default function MoreMenuScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>More</Text>
      </View>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.title}
              style={styles.row}
              onPress={() => router.push(item.route)}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              <View style={styles.iconCircle}>
                <Icon size={20} color={colors.light.cobalt} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowDescription}>{item.description}</Text>
              </View>
              <ChevronRight size={18} color={colors.light.textMuted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  header: {
    paddingHorizontal: spacing['3xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    color: colors.light.textPrimary,
  },
  list: {
    paddingHorizontal: spacing['3xl'],
    gap: spacing.sm,
    paddingBottom: layout.contentBottomPadding,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  rowDescription: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
});
