const API_URL = "http://localhost:5000/api";

export interface DentistAppointmentSummary {
  id: number;
  patient_id: number;
  patient_name: string;
  start_time: string;
  end_time: string;
  status: string;
}

export interface Dentist {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  specialty: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  appointment_count: number;
  upcoming_appointment_count: number;
  completed_appointment_count: number;
  appointments: DentistAppointmentSummary[];
}

export interface NewDentist {
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  specialty: string | null;
}

export type UpdateDentist = NewDentist;

interface DentistsResponse {
  message: string;
  count: number;
  dentists: Dentist[];
}

interface DentistResponse {
  message: string;
  dentist: Dentist;
}

export interface CreateDentistResponse {
  message: string;
  dentist: Dentist;
  invitationSent: boolean;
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

export const getDentists = async (accessToken: string): Promise<Dentist[]> => {
  const data = await request<DentistsResponse>(
    accessToken,
    "/dentists",
    { method: "GET" },
    "Failed to retrieve dentists."
  );

  return data.dentists;
};

export const getDentist = async (
  accessToken: string,
  dentistId: number
): Promise<Dentist> => {
  const data = await request<DentistResponse>(
    accessToken,
    `/dentists/${dentistId}`,
    { method: "GET" },
    "Failed to retrieve the dentist."
  );

  return data.dentist;
};

export const createDentist = async (
  accessToken: string,
  dentistData: NewDentist
): Promise<CreateDentistResponse> => {
  return request<CreateDentistResponse>(
    accessToken,
    "/dentists",
    {
      method: "POST",
      body: JSON.stringify(dentistData),
    },
    "Failed to create dentist."
  );
};

export const updateDentist = async (
  accessToken: string,
  dentistId: number,
  dentistData: UpdateDentist
): Promise<Dentist> => {
  const data = await request<DentistResponse>(
    accessToken,
    `/dentists/${dentistId}`,
    {
      method: "PUT",
      body: JSON.stringify(dentistData),
    },
    "Failed to update dentist."
  );

  return data.dentist;
};

export const updateDentistStatus = async (
  accessToken: string,
  dentistId: number,
  isActive: boolean
): Promise<Dentist> => {
  const data = await request<DentistResponse>(
    accessToken,
    `/dentists/${dentistId}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive }),
    },
    "Failed to update dentist status."
  );

  return data.dentist;
};

export const deleteDentist = async (
  accessToken: string,
  dentistId: number
): Promise<void> => {
  await request<{ message: string }>(
    accessToken,
    `/dentists/${dentistId}`,
    { method: "DELETE" },
    "Failed to delete dentist."
  );
};
