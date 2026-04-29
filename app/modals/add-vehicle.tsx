import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, Trash2 } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { ValidatedField } from '~/components/ui';
import { useAuth } from '~/hooks/useAuth';
import { useVehicles, useCreateVehicle, useUpdateVehicle, useDeleteVehicle } from '~/hooks/useVehicles';
import { showSuccess, showError } from '~/utils/toast';
import type { Vehicle } from '~/types/models';

const VEHICLE_TYPES = ['Car', 'Bike', 'Scooter', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric'];

export default function AddVehicleModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicleId?: string }>();
  const isEdit = !!params.vehicleId;

  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: vehiclesList = [] } = useVehicles(householdId);
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();

  const [name, setName] = useState('');
  const [registration, setRegistration] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [saving, setSaving] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [touched, setTouched] = useState(false);

  const nameError = touched && !name;

  const hasInit = React.useRef(false);
  useEffect(() => {
    if (hasInit.current) return;
    if (isEdit && params.vehicleId) {
      const vehicle = (vehiclesList as Vehicle[]).find((v) => v.id === params.vehicleId);
      if (vehicle) {
        hasInit.current = true;
        setName(vehicle.name);
        setRegistration(vehicle.registration || '');
        setVehicleType(vehicle.vehicle_type || '');
        setFuelType(vehicle.fuel_type || '');
      }
    }
  }, [isEdit, params.vehicleId, vehiclesList]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setTouched(true);
      setShakeKey((k) => k + 1);
      return;
    }
    if (!householdId) return;

    setSaving(true);
    try {
      if (isEdit && params.vehicleId) {
        await updateVehicle.mutateAsync({
          vehicleId: params.vehicleId,
          updates: {
            name: trimmedName,
            registration: registration.trim() || null,
            vehicle_type: vehicleType || null,
            fuel_type: fuelType || null,
          },
        });
      } else {
        await createVehicle.mutateAsync({
          household_id: householdId,
          name: trimmedName,
          registration: registration.trim() || null,
          vehicle_type: vehicleType || null,
          fuel_type: fuelType || null,
          icon: 'car',
        });
      }
      showSuccess(isEdit ? 'Vehicle updated' : 'Vehicle added');
      router.back();
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!params.vehicleId) return;
    Alert.alert('Delete Vehicle', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteVehicle.mutate(params.vehicleId!, {
            onSuccess: () => {
              showSuccess('Vehicle deleted');
              router.back();
            },
            onError: () => showError('Failed to delete vehicle'),
          });
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <X size={24} color={colors.light.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>
            {isEdit ? 'Edit Vehicle' : 'Add Vehicle'}
          </Text>
          {isEdit ? (
            <Pressable onPress={handleDeletePress} hitSlop={8}>
              <Trash2 size={20} color={colors.light.danger} />
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <Text style={styles.fieldLabel}>Name <Text style={styles.required}>*</Text></Text>
            <ValidatedField hasError={nameError} errorMessage="Please enter a vehicle name" shakeKey={shakeKey}>
              <TextInput
                style={styles.textInput}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Swift Dzire"
                placeholderTextColor={colors.light.textMuted}
              />
            </ValidatedField>
          </View>

          <Text style={styles.fieldLabel}>Registration</Text>
          <TextInput
            style={styles.textInput}
            value={registration}
            onChangeText={setRegistration}
            placeholder="e.g. UP80 XX 1234"
            placeholderTextColor={colors.light.textMuted}
            autoCapitalize="characters"
          />

          <Text style={styles.fieldLabel}>Vehicle Type</Text>
          <View style={styles.pillGrid}>
            {VEHICLE_TYPES.map((type) => {
              const isActive = vehicleType === type;
              return (
                <Pressable
                  key={type}
                  style={[styles.optionPill, isActive && styles.optionPillActive]}
                  onPress={() => setVehicleType(type)}
                >
                  <Text
                    style={[
                      styles.optionPillText,
                      isActive && styles.optionPillTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Fuel Type</Text>
          <View style={styles.pillGrid}>
            {FUEL_TYPES.map((fuel) => {
              const isActive = fuelType === fuel;
              return (
                <Pressable
                  key={fuel}
                  style={[styles.optionPill, isActive && styles.optionPillActive]}
                  onPress={() => setFuelType(fuel)}
                >
                  <Text
                    style={[
                      styles.optionPillText,
                      isActive && styles.optionPillTextActive,
                    ]}
                  >
                    {fuel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add Vehicle'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  flex1: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  headerTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  headerSpacer: {
    width: 24,
  },
  form: {
    padding: spacing.lg,
    paddingBottom: 60,
    gap: spacing.lg,
  },
  fieldLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
  },
  required: {
    color: colors.light.danger,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionPill: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.light.canvas,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  optionPillActive: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  optionPillText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  optionPillTextActive: {
    color: colors.light.raised,
  },
  textInput: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    backgroundColor: colors.light.raised,
    borderWidth: 1,
    borderColor: colors.light.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  saveBtn: {
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
});
