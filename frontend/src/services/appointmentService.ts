const API_URL = "http://localhost:5000/api";

export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface AppointmentPatient {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  phone: string;
  email: string | null;
  address: string | null;
}

export interface AppointmentDentist {
  id: number;
  keycloak_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  specialty: string | null;
}

export interface TreatmentOption {
  id: number;
  name: string;
  description: string | null;
  default_price: number | string;
  duration_minutes: number | null;
}

export interface AppointmentTreatment {
  id: number;
  treatment_id: number;
  name: string;
  description: string | null;
  quantity: number;
  unit_price: number | string;
}

export interface Appointment {
  id: number;
  patient_id: number;
  dentist_id: number;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  patient: AppointmentPatient;
  dentist: AppointmentDentist;
  treatments: AppointmentTreatment[];
}

export interface NewAppointment {
  patient_id: number;
  dentist_id: number;
  start_time: string;
  duration_minutes: number;
  status?: AppointmentStatus;
  reason?: string | null;
  notes?: string | null;
  treatment_ids?: number[];
}

export type UpdateAppointment = Omit<NewAppointment, "status"> & {
  status: AppointmentStatus;
};

interface AppointmentsResponse {
  message: string;
  count: number;
  appointments: Appointment[];
}

interface AppointmentResponse {
  message: string;
  appointment: Appointment;
}

interface AppointmentOptionsResponse {
  dentists: AppointmentDentist[];
  treatments: TreatmentOption[];
}

const authorizedRequest = (accessToken: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    ...init.headers,
  },
});

const getErrorMessage = async (response: Response, fallback: string) => {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
};

const request = async <T>(
  accessToken: string,
  path: string,
  init: RequestInit,
  fallback: string
): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, authorizedRequest(accessToken, init));

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, fallback));
  }

  return response.json() as Promise<T>;
};

export const getAppointments = async (
  accessToken: string
): Promise<Appointment[]> => {
  const data = await request<AppointmentsResponse>(
    accessToken,
    "/appointments",
    { method: "GET" },
    "Failed to retrieve appointments."
  );

  return data.appointments;
};

export const getAppointment = async (
  accessToken: string,
  appointmentId: number
): Promise<Appointment> => {
  const data = await request<AppointmentResponse>(
    accessToken,
    `/appointments/${appointmentId}`,
    { method: "GET" },
    "Failed to retrieve the appointment."
  );

  return data.appointment;
};

export const getAppointmentOptions = async (
  accessToken: string
): Promise<AppointmentOptionsResponse> => {
  return request<AppointmentOptionsResponse>(
    accessToken,
    "/appointments/options",
    { method: "GET" },
    "Failed to retrieve appointment options."
  );
};

export const createAppointment = async (
  accessToken: string,
  appointmentData: NewAppointment
): Promise<Appointment> => {
  const data = await request<AppointmentResponse>(
    accessToken,
    "/appointments",
    {
      method: "POST",
      body: JSON.stringify(appointmentData),
    },
    "Failed to create appointment."
  );

  return data.appointment;
};

export const updateAppointment = async (
  accessToken: string,
  appointmentId: number,
  appointmentData: UpdateAppointment
): Promise<Appointment> => {
  const data = await request<AppointmentResponse>(
    accessToken,
    `/appointments/${appointmentId}`,
    {
      method: "PUT",
      body: JSON.stringify(appointmentData),
    },
    "Failed to update appointment."
  );

  return data.appointment;
};

export const updateAppointmentStatus = async (
  accessToken: string,
  appointmentId: number,
  status: AppointmentStatus
): Promise<Appointment> => {
  const data = await request<AppointmentResponse>(
    accessToken,
    `/appointments/${appointmentId}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    "Failed to update appointment status."
  );

  return data.appointment;
};

export const deleteAppointment = async (
  accessToken: string,
  appointmentId: number
): Promise<void> => {
  await request<{ message: string }>(
    accessToken,
    `/appointments/${appointmentId}`,
    { method: "DELETE" },
    "Failed to delete appointment."
  );
};
