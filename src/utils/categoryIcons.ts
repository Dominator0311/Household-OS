import {
  ShoppingCart,
  Fuel,
  Zap,
  Users,
  Stethoscope,
  GraduationCap,
  Home,
  MoreHorizontal,
  Wrench,
  Plug,
  Hammer,
  Heart,
  Scale,
  Calculator,
  Paintbrush,
  Bug,
  Truck,
  Shirt,
  Scissors,
  type LucideIcon,
} from 'lucide-react-native';

// Expense categories
const expenseCategoryMap: Record<string, LucideIcon> = {
  Grocery: ShoppingCart,
  Fuel: Fuel,
  Utilities: Zap,
  'Staff Salary': Users,
  Medical: Stethoscope,
  Education: GraduationCap,
  Household: Home,
  Other: MoreHorizontal,
};

// Service provider categories
const serviceCategoryMap: Record<string, LucideIcon> = {
  Plumber: Wrench,
  Electrician: Plug,
  Carpenter: Hammer,
  Doctor: Stethoscope,
  CA: Calculator,
  Lawyer: Scale,
  Painter: Paintbrush,
  'Pest Control': Bug,
  Packers: Truck,
  Laundry: Shirt,
  Tailor: Scissors,
  Other: MoreHorizontal,
};

export function getExpenseCategoryIcon(category: string): LucideIcon {
  return expenseCategoryMap[category] ?? MoreHorizontal;
}

export function getServiceCategoryIcon(category: string): LucideIcon {
  return serviceCategoryMap[category] ?? MoreHorizontal;
}

export const EXPENSE_CATEGORIES = Object.keys(expenseCategoryMap);
export const SERVICE_CATEGORIES = Object.keys(serviceCategoryMap);
