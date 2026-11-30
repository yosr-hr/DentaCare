const API_URL = "http://localhost:5000/api";

export interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  medical_notes: string | null;
  created_at: string;
  updated_at: string;
}

interface PatientsResponse {
  message: string;
  count: number;
  patients: Patient[];
}

export const getPatients = async (
  accessToken: string
): Promise<Patient[]> => {
  const response = await fetch(`${API_URL}/patients`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to retrieve patients.");
  }

  const data: PatientsResponse = await response.json();

  return data.patients;
};

export interface NewPatient {
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  medical_notes: string | null;
}

export const createPatient = async (
  accessToken: string,
  patientData: NewPatient
): Promise<Patient> => {
  const response = await fetch(`${API_URL}/patients`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(patientData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create patient.");
  }

  return data.patient;
};

export const updatePatient = async (
  accessToken: string,
  patientId: number,
  patientData: NewPatient
): Promise<Patient> => {
  const response = await fetch(`${API_URL}/patients/${patientId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(patientData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update patient.");
  }

  return data.patient;
};

