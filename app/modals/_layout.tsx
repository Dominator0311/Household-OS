import { Stack } from 'expo-router';

export default function ModalsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_bottom',
        gestureDirection: 'vertical',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen
        name="onboarding"
        options={{
          gestureEnabled: false,
        }}
      />
      <Stack.Screen name="add-task" />
      <Stack.Screen name="add-expense" />
      <Stack.Screen name="add-staff" />
      <Stack.Screen name="add-vehicle" />
    </Stack>
  );
}
