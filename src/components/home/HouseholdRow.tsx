import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Users, Car, Bike, Fuel } from 'lucide-react-native';
import { SummaryTile } from '~/components/ui';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { VehicleSummaryItem } from '~/hooks/useHomeDashboard';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type HouseholdRowProps = {
  staffCount: number;
  vehicles: VehicleSummaryItem[];
  onTapStaff: () => void;
  onTapVehicles: () => void;
};

function getVehicleIcon(vehicleType: string | null) {
  const t = (vehicleType ?? '').toLowerCase();
  if (t.includes('bike') || t.includes('scooter') || t.includes('activa') || t.includes('two')) {
    return Bike;
  }
  return Car;
}

function VehicleCard({ vehicle, onPress }: { vehicle: VehicleSummaryItem; onPress: () => void }) {
  const Icon = getVehicleIcon(vehicle.vehicle_type);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
  };

  return (
    <AnimatedPressable
      style={[styles.vehicleCard, animatedStyle]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={`${vehicle.name}${vehicle.registration ? `, ${vehicle.registration}` : ''}`}
    >
      <View style={styles.vehicleCardTop}>
        <View style={styles.vehicleIconCircle}>
          <Icon size={20} color={colors.light.cobalt} />
        </View>
        {vehicle.fuel_type ? (
          <View style={styles.fuelBadge}>
            <Fuel size={10} color={colors.light.textMuted} />
            <Text style={styles.fuelText}>{vehicle.fuel_type}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.vehicleName} numberOfLines={1}>{vehicle.name}</Text>
      {vehicle.registration ? (
        <Text style={styles.vehicleReg} numberOfLines={1}>{vehicle.registration}</Text>
      ) : null}
      {vehicle.vehicle_type ? (
        <Text style={styles.vehicleType} numberOfLines={1}>{vehicle.vehicle_type}</Text>
      ) : null}
    </AnimatedPressable>
  );
}

export function HouseholdRow({
  staffCount,
  vehicles,
  onTapStaff,
  onTapVehicles,
}: HouseholdRowProps) {
  const showStaff = staffCount > 0;
  const showVehicles = vehicles.length > 0;

  if (!showStaff && !showVehicles) {
    return null;
  }

  return (
    <View style={styles.section}>
      {/* Staff tile */}
      {showStaff && (
        <View style={styles.staffRow}>
          <SummaryTile
            icon={Users}
            label="Staff"
            value={String(staffCount)}
            onPress={onTapStaff}
            style={styles.staffTile}
          />
        </View>
      )}

      {/* Vehicles strip */}
      {showVehicles && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Vehicles</Text>
            <Pressable
              onPress={onTapVehicles}
              accessibilityRole="link"
              accessibilityLabel="See all vehicles"
            >
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.vehicleScroll}
          >
            {vehicles.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                onPress={onTapVehicles}
              />
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing['2xl'],
  },
  staffRow: {
    paddingHorizontal: spacing['3xl'],
    marginBottom: spacing['2xl'],
  },
  staffTile: {
    maxWidth: '50%',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing['3xl'],
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  seeAll: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  vehicleScroll: {
    paddingHorizontal: spacing['3xl'],
    gap: spacing.lg,
  },
  vehicleCard: {
    width: 150,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  vehicleCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  vehicleIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fuelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.light.cobaltWash,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  fuelText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  vehicleName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  vehicleReg: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: 2,
  },
  vehicleType: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
});
