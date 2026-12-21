export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Department {
  id: number;
  name: string;
  description: string | null;
  doctor_count: number;
}

export interface DoctorAvailability {
  days: string[];
  slots: string[];
  experience_years?: number;
  bio?: string;
  room_number?: string;
}

export interface Doctor {
  id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string | null;
  department_id: number | null;
  department_name: string | null;
  hospital_name: string;
  specialization: string;
  qualification: string;
  experience_years: number;
  photo_url: string | null;
  consultation_fee: number | null;
  is_verified: boolean;
  is_active: boolean;
  verification_source: string | null;
  availability: DoctorAvailability;
}

export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface Appointment {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  doctor_id: number;
  doctor_name: string;
  doctor_specialization: string;
  department_name: string | null;
  consultation_fee: number;
  appointment_date: string;
  time_slot: string;
  reason: string;
  status: AppointmentStatus;
  queue_position?: number | null;
  patients_ahead?: number | null;
  created_at: string;
}

export interface QueueNotification {
  id: number;
  user_id: number;
  appointment_id: number | null;
  title: string;
  message: string;
  notification_type: string;
  channel: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationsResponse {
  unread_count: number;
  items: QueueNotification[];
}

export interface AvailableSlotsResponse {
  doctor_id: number;
  appointment_date: string;
  weekday: string;
  is_working_day: boolean;
  all_slots: string[];
  booked_slots: string[];
  available_slots: string[];
}

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: number;
  appointment_id: number;
  doctor_id: number;
  doctor_name: string;
  doctor_specialization: string;
  patient_id: number;
  patient_name: string;
  diagnosis: string;
  medicines: MedicineItem[];
  instructions: string | null;
  created_at: string;
}

export interface MedicalRecord {
  id: number;
  patient_id: number;
  patient_name: string;
  doctor_id: number;
  doctor_name: string;
  doctor_specialization: string;
  record_title: string;
  record_description: string;
  created_at: string;
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';

export interface Bill {
  id: number;
  patient_id: number;
  patient_name: string;
  appointment_id: number;
  appointment_date: string | null;
  doctor_name: string | null;
  amount: number;
  payment_status: PaymentStatus;
  payment_method: string | null;
  created_at: string;
}

export interface StaffMember {
  id: number;
  name: string;
  email: string;
  designation: string;
  department_id: number | null;
  department_name: string | null;
}

export interface AdminStats {
  counts: {
    patients: number;
    doctors: number;
    verified_doctors?: number;
    departments: number;
    staff: number;
    appointments: number;
    prescriptions: number;
    beds_total?: number;
    beds_available?: number;
    beds_occupied?: number;
    beds_reserved?: number;
    beds_maintenance?: number;
    icu_available?: number;
    current_admissions?: number;
  };
  appointments_by_status: Record<string, number>;
  revenue: {
    paid: number;
    pending: number;
  };
  recent_appointments: Appointment[];
}

export interface ReportsSummary {
  department_breakdown: {
    department_id: number;
    department_name: string;
    doctor_count: number;
    total_appointments: number;
    completed_appointments: number;
    collected_revenue: number;
  }[];
  doctor_workload: {
    doctor_id: number;
    doctor_name: string;
    specialization: string;
    department_name: string;
    total_appointments: number;
    completed_appointments: number;
    cancelled_appointments: number;
    collected_revenue: number;
  }[];
  billing_totals: Record<string, number>;
  total_appointments: number;
}

export interface FormularyItem {
  id: string;
  name: string;
  generic_name: string;
  category: string;
  dosage_form: string;
  standard_strength: string;
  prescription_status: string;
  storage_note: string;
  precaution_note: string;
}

export interface FormularyResponse {
  educational_demo_only: boolean;
  disclaimer: string;
  categories: string[];
  items: FormularyItem[];
}

export type BedStatus = 'Available' | 'Occupied' | 'Reserved' | 'Under Maintenance';

export interface HospitalWard {
  id: number;
  name: string;
  ward_type: string;
  floor_block: string;
  department_id: number | null;
  total_capacity: number;
  daily_rate: number;
  is_demo_data: boolean;
  source_note: string | null;
}

export interface HospitalBed {
  id: number;
  bed_code: string;
  ward_id: number | null;
  ward_name: string;
  ward_type: string;
  bed_category: string;
  department_id: number | null;
  department_name: string | null;
  floor_wing: string;
  daily_rate: number;
  status: BedStatus;
  patient_id: number | null;
  patient_name: string | null;
  admitted_at: string | null;
  expected_discharge_date: string | null;
  notes: string | null;
  updated_at: string;
}

export interface AdmissionRecord {
  id: number;
  patient_id: number;
  patient_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  bed_id: number | null;
  bed_code: string | null;
  ward_name: string | null;
  bed_category: string | null;
  admission_reason: string;
  status: string;
  admission_date: string;
  expected_discharge_date: string | null;
  discharge_date: string | null;
  notes: string | null;
}

export interface WardSummary {
  ward_id: number | null;
  ward_name: string;
  ward_type: string;
  floor_wing: string;
  daily_rate: number;
  configured_capacity: number;
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  maintenance: number;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  maintenance: number;
}

export interface BedsSummary {
  hospital_name: string;
  is_demo_data: boolean;
  demo_notice: string;
  official_reference_note: string;
  total_beds: number;
  available_beds: number;
  occupied_beds: number;
  reserved_beds: number;
  maintenance_beds: number;
  icu_total: number;
  icu_available: number;
  general_ward_total: number;
  private_room_total: number;
  semi_private_room_total: number;
  emergency_total: number;
  current_admissions: number;
  occupancy_rate: number;
  categories: CategoryBreakdown[];
  wards: WardSummary[];
}

export interface BedOccupancyReport {
  hospital_name: string;
  is_demo_data: boolean;
  demo_notice: string;
  summary: BedsSummary;
  estimated_daily_inpatient_revenue: number;
  recent_admissions: AdmissionRecord[];
}
