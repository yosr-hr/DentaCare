const API_URL = "http://localhost:5000/api/admin";

export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentStatus = "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED";
export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER" | "OTHER";

export interface CountByStatus {
  status: AppointmentStatus | PaymentStatus;
  count: number;
}

export interface DateValue {
  date: string;
  value: number | string;
}

export interface AdminOverview {
  summary: {
    total_patients: number;
    total_dentists: number;
    total_appointments: number;
    completed_appointments: number;
    pending_appointments: number;
    total_collected: number | string;
  };
  appointment_statuses: CountByStatus[];
  revenue_trend: Array<{ month: string; amount: number | string }>;
  recent_appointments: Array<{
    id: number;
    patient_name: string;
    dentist_name: string;
    start_time: string;
    status: AppointmentStatus;
  }>;
  recent_patients: Array<{
    id: number;
    first_name: string;
    last_name: string;
    created_at: string;
  }>;
}

export interface AdminPayment {
  id: number;
  appointment_id: number;
  amount: number | string;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  payment_date: string;
  reference: string | null;
  patient_id: number;
  patient_name: string;
  appointment_start_time: string;
}

export interface AdminPaymentDetails extends AdminPayment {
  created_at: string;
  patient_email: string | null;
  appointment_status: AppointmentStatus;
  dentist_name: string;
}

export interface PaymentFilters {
  from?: string;
  to?: string;
  status?: PaymentStatus | "";
  method?: PaymentMethod | "";
  search?: string;
  page: number;
  pageSize: number;
}

export interface PaymentsResult {
  summary: {
    total_collected: number | string;
    completed_count: number;
    pending_count: number;
    total_count: number;
  };
  pagination: {
    page: number;
    page_size: number;
    total: number;
    page_count: number;
  };
  payments: AdminPayment[];
}

export interface AdminReports {
  date_range: { from: string; to: string };
  patient_registrations: DateValue[];
  appointments_over_time: DateValue[];
  appointment_statuses: CountByStatus[];
  revenue_over_time: DateValue[];
  payment_statuses: CountByStatus[];
  performed_treatments: {
    available: boolean;
    message?: string;
    treatments: Array<{
      treatment_name: string;
      records: number;
      quantity: number;
    }>;
  };
}

const errorMessage = async (response: Response, fallback: string) => {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
};

const authorizedRequest = async <T>(
  accessToken: string,
  path: string,
  fallback: string,
): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, fallback));
  }
  return response.json() as Promise<T>;
};

export const getAdminOverview = async (accessToken: string): Promise<AdminOverview> => {
  const data = await authorizedRequest<{ overview: AdminOverview }>(
    accessToken,
    "/overview",
    "Unable to load the Admin Overview.",
  );
  return data.overview;
};

export const getAdminPayments = async (
  accessToken: string,
  filters: PaymentFilters,
): Promise<PaymentsResult> => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return authorizedRequest<PaymentsResult>(
    accessToken,
    `/payments?${params.toString()}`,
    "Unable to load payments.",
  );
};

export const getAdminPayment = async (
  accessToken: string,
  paymentId: number,
): Promise<AdminPaymentDetails> => {
  const data = await authorizedRequest<{ payment: AdminPaymentDetails }>(
    accessToken,
    `/payments/${paymentId}`,
    "Unable to load payment details.",
  );
  return data.payment;
};

export const getAdminReports = async (
  accessToken: string,
  from: string,
  to: string,
): Promise<AdminReports> => {
  const params = new URLSearchParams({ from, to });
  const data = await authorizedRequest<{ reports: AdminReports }>(
    accessToken,
    `/reports?${params.toString()}`,
    "Unable to load reports.",
  );
  return data.reports;
};
