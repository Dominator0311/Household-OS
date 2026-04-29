export type Profile = {
  id: string;
  phone: string;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Household = {
  id: string;
  name: string;
  address: string | null;
  city: string;
  lat: number | null;
  lng: number | null;
  created_by: string;
  created_at: string;
};

export type HouseholdMembership = {
  id: string;
  household_id: string;
  profile_id: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'invited' | 'removed';
  joined_at: string;
};

export type Vendor = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  whatsapp_phone: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  eta: string | null;
  minimum_order: string | null;
  icon: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
};

export type VendorProduct = {
  id: string;
  vendor_id: string;
  name: string;
  category: string | null;
  price: number;
  unit: string | null;
  icon: string | null;
  image_url: string | null;
  badge: string | null;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export type OrderStatus = 'submitted' | 'accepted' | 'out_for_delivery' | 'delivered' | 'cancelled';

export type Order = {
  id: string;
  household_id: string;
  vendor_id: string;
  vendor_name: string;
  placed_by: string;
  status: OrderStatus;
  status_updated_at: string;
  total_amount: number | null;
  delivery_notes: string | null;
  idempotency_key: string | null;
  placed_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  quantity: number;
  unit_price: number;
  unit: string | null;
  created_at: string;
};

export type TaskPriority = 'normal' | 'important' | 'urgent';
export type TaskStatus = 'due' | 'done' | 'cancelled';
export type EnergyLevel = 'high' | 'medium' | 'low';

export type Subtask = {
  text: string;
  done: boolean;
};

export type Task = {
  id: string;
  household_id: string;
  created_by: string;
  assigned_to: string | null;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  task_type: 'personal' | 'staff' | 'circle';
  energy_level: EnergyLevel;
  tags: string[];
  subtasks: Subtask[];
  due_date: string | null;
  due_time: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Habit = {
  id: string;
  household_id: string;
  created_by: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type HabitCompletion = {
  id: string;
  habit_id: string;
  completed_date: string;
  created_by: string;
  created_at: string;
};

export type Expense = {
  id: string;
  household_id: string;
  created_by: string;
  category: string;
  amount: number;
  description: string | null;
  spent_by_label: string;
  spent_by_profile_id: string | null;
  vehicle_id: string | null;
  odometer: number | null;
  litres: number | null;
  pump_name: string | null;
  location_text: string | null;
  lat: number | null;
  lng: number | null;
  verification_status: 'pending' | 'verified' | 'claimed';
  is_selected_for_claim: boolean;
  expense_date: string;
  created_at: string;
  updated_at: string;
};

export type ExpensePhoto = {
  id: string;
  expense_id: string;
  storage_path: string;
  photo_type: string;
  created_at: string;
};

export type Vehicle = {
  id: string;
  household_id: string;
  name: string;
  registration: string | null;
  vehicle_type: string | null;
  fuel_type: string | null;
  icon: string;
  created_at: string;
};

export type StaffMember = {
  id: string;
  household_id: string;
  name: string;
  role: string;
  phone: string | null;
  salary_label: string | null;
  notes: string | null;
  icon: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ServiceProvider = {
  id: string;
  name: string;
  category: string;
  phone: string | null;
  description: string | null;
  address: string | null;
  rating: number | null;
  notes: string | null;
  icon: string | null;
  created_at: string;
  updated_at: string;
};

export type CartItem = {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  unit: string | null;
  imageUrl: string | null;
  icon: string | null;
};
