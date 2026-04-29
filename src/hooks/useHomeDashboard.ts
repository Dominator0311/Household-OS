import { useMemo, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '~/hooks/useAuth';
import { useTasks, taskKeys } from '~/hooks/useTasks';
import { useOrders, orderKeys } from '~/hooks/useOrders';
import { useExpenses, expenseKeys } from '~/hooks/useExpenses';
import { useStaff, staffKeys } from '~/hooks/useStaff';
import { useVehicles, vehicleKeys } from '~/hooks/useVehicles';
import { useVendors, vendorKeys } from '~/hooks/useVendors';
import type { Task, Order, Expense, Vendor } from '~/types/models';

export type StaffSummaryItem = {
  id: string;
  name: string;
  role: string;
  icon: string | null;
};

export type VehicleSummaryItem = {
  id: string;
  name: string;
  registration: string | null;
  vehicle_type: string | null;
  fuel_type: string | null;
};

export type DashboardSummary = {
  tasksDue: number;
  activeOrders: number;
  monthSpend: number;
  staffCount: number;
  vehicleCount: number;
};

export type AttentionCounts = {
  overdueTasks: number;
  pendingOrders: number;
  unverifiedExpenses: number;
};

export type SectionLoading = {
  tasks: boolean;
  orders: boolean;
  expenses: boolean;
  staff: boolean;
  vehicles: boolean;
  vendors: boolean;
};

export type SectionErrors = {
  tasks: boolean;
  orders: boolean;
  expenses: boolean;
  staff: boolean;
  vehicles: boolean;
  vendors: boolean;
};

export function useHomeDashboard() {
  const { user, profile, activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;
  const userId = user?.id;

  const tasksQ = useTasks(userId);
  const ordersQ = useOrders(householdId);
  const expensesQ = useExpenses(householdId);
  const staffQ = useStaff(householdId);
  const vehiclesQ = useVehicles(householdId);
  const vendorsQ = useVendors();

  const tasks = tasksQ.data ?? [];
  const orders = ordersQ.data ?? [];
  const expenses = expensesQ.data ?? [];
  const staff = staffQ.data ?? [];
  const vehicles = vehiclesQ.data ?? [];
  const vendors = vendorsQ.data ?? [];

  // Stable month key — only changes when the calendar month rolls over
  const monthKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth()}`;
  }, []);

  const summary: DashboardSummary = useMemo(() => ({
    tasksDue: tasks.filter(t => t.status === 'due').length,
    activeOrders: orders.filter(o =>
      o.status === 'submitted' || o.status === 'accepted' || o.status === 'out_for_delivery'
    ).length,
    monthSpend: computeMonthSpend(expenses),
    staffCount: staff.length,
    vehicleCount: vehicles.length,
  }), [tasks, orders, expenses, staff, vehicles, monthKey]);

  const attention: AttentionCounts = useMemo(() => ({
    overdueTasks: countOverdueTasks(tasks),
    pendingOrders: countPendingOrders(orders),
    unverifiedExpenses: expenses.filter(
      e => e.verification_status === 'pending'
    ).length,
  }), [tasks, orders, expenses]);

  const hasAttention = attention.overdueTasks > 0
    || attention.pendingOrders > 0
    || attention.unverifiedExpenses > 0;

  const vendorCategories = useMemo(() =>
    [...new Set(vendors.map(v => v.category))].filter(Boolean),
    [vendors]
  );

  const recentVendors = useMemo(() =>
    getRecentVendors(orders, vendors),
    [orders, vendors]
  );

  // Staff projected to minimal shape — no phone/salary/notes
  const staffSummary: StaffSummaryItem[] = useMemo(() =>
    staff.map(({ id, name, role, icon }) => ({ id, name, role, icon })),
    [staff]
  );

  // Vehicles projected — no household_id or timestamps
  const vehiclesSummary: VehicleSummaryItem[] = useMemo(() =>
    vehicles.map(({ id, name, registration, vehicle_type, fuel_type }) => ({
      id, name, registration, vehicle_type, fuel_type,
    })),
    [vehicles]
  );

  const loading: SectionLoading = useMemo(() => ({
    tasks: tasksQ.isLoading,
    orders: ordersQ.isLoading,
    expenses: expensesQ.isLoading,
    staff: staffQ.isLoading,
    vehicles: vehiclesQ.isLoading,
    vendors: vendorsQ.isLoading,
  }), [
    tasksQ.isLoading, ordersQ.isLoading, expensesQ.isLoading,
    staffQ.isLoading, vehiclesQ.isLoading, vendorsQ.isLoading,
  ]);

  const errors: SectionErrors = useMemo(() => ({
    tasks: tasksQ.isError,
    orders: ordersQ.isError,
    expenses: expensesQ.isError,
    staff: staffQ.isError,
    vehicles: vehiclesQ.isError,
    vendors: vendorsQ.isError,
  }), [
    tasksQ.isError, ordersQ.isError, expensesQ.isError,
    staffQ.isError, vehiclesQ.isError, vendorsQ.isError,
  ]);

  // Stable refetchAll using queryClient (stable reference)
  const queryClient = useQueryClient();
  const refetchAll = useCallback(async () => {
    await Promise.all([
      queryClient.refetchQueries({ queryKey: taskKeys.all }),
      queryClient.refetchQueries({ queryKey: orderKeys.all }),
      queryClient.refetchQueries({ queryKey: expenseKeys.all }),
      queryClient.refetchQueries({ queryKey: staffKeys.all }),
      queryClient.refetchQueries({ queryKey: vehicleKeys.all }),
      queryClient.refetchQueries({ queryKey: vendorKeys.all }),
    ]);
  }, [queryClient]);

  return {
    profile,
    summary,
    attention,
    hasAttention,
    vendorCategories,
    recentVendors,
    staffSummary,
    vehiclesSummary,
    loading,
    errors,
    refetchAll,
  };
}

// --- Pure helper functions (exported for unit testing) ---

export function computeMonthSpend(expenses: Expense[]): number {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return expenses
    .filter(e => {
      const d = new Date(e.expense_date);
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .reduce((sum, e) => sum + e.amount, 0);
}

export function countOverdueTasks(tasks: Task[]): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return tasks.filter(t =>
    t.status === 'due' && t.due_date && new Date(t.due_date) < today
  ).length;
}

export function countPendingOrders(orders: Order[]): number {
  return orders.filter(o => o.status === 'submitted').length;
}

export function getRecentVendors(orders: Order[], vendors: Vendor[]): Vendor[] {
  const sorted = [...orders].sort((a, b) =>
    new Date(b.placed_at).getTime() - new Date(a.placed_at).getTime()
  );
  const seen = new Set<string>();
  const recentIds: string[] = [];
  for (const order of sorted) {
    if (!seen.has(order.vendor_id)) {
      seen.add(order.vendor_id);
      recentIds.push(order.vendor_id);
      if (recentIds.length >= 5) break;
    }
  }
  return recentIds
    .map(id => vendors.find(v => v.id === id))
    .filter((v): v is Vendor => v !== undefined);
}
