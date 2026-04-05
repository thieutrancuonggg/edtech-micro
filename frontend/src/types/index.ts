export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: 'admin' | 'teacher' | 'student' | 'parent' | 'accountant';
  status: string;
  avatar_url?: string;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
}

export interface Course {
  id: string;
  name: string;
  description?: string;
  teacher_id: string;
  price: number;
  subject?: string;
  level?: string;
  status: string;
  thumbnail_url?: string;
  teacher?: Pick<User, 'id' | 'full_name' | 'avatar_url'>;
  created_at: string;
}

export interface Class {
  id: string;
  course_id: string;
  name: string;
  schedule?: Schedule[];
  start_date?: string;
  end_date?: string;
  max_students: number;
  room?: string;
  status: string;
  course?: Pick<Course, 'id' | 'name'>;
}

export interface Schedule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  status: string;
  enrolled_at: string;
  student?: Pick<User, 'id' | 'full_name' | 'email' | 'phone'>;
  class?: Pick<Class, 'id' | 'name'> & { course?: Pick<Course, 'id' | 'name'> };
}

export interface FeeRecord {
  id: string;
  student_id: string;
  fee_plan_id: string;
  amount: number;
  paid_amount: number;
  due_date?: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue' | 'waived';
  fee_plan?: FeePlan;
  student?: Pick<User, 'id' | 'full_name' | 'email'>;
}

export interface FeePlan {
  id: string;
  class_id: string;
  name: string;
  amount: number;
  due_date?: string;
  period?: string;
}

export interface Transaction {
  id: string;
  student_id: string;
  amount: number;
  method: string;
  status: string;
  ref_no?: string;
  paid_at?: string;
  note?: string;
}

export interface Invoice {
  id: string;
  student_id: string;
  invoice_no: string;
  total: number;
  status: string;
  pdf_url?: string;
  issued_at?: string;
  student?: Pick<User, 'id' | 'full_name' | 'email'>;
}

export interface MonthlyReport {
  id: string;
  month: number;
  year: number;
  total_income: number;
  total_expense: number;
  profit: number;
  report_data?: any;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  statusCode: number;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}
