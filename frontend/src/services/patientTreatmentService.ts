const API_URL = "http://localhost:5000/api";

export interface PatientTreatment {
  id: number;
  treatment_name_snapshot: string;
  performed_on: string;
  quantity: number;
  notes: string | null;
  created_at: string;
}

export interface NewPatientTreatment {
  treatment_id: number;
  performed_on: string;
  quantity: number;
  notes: string | null;
}

interface PatientTreatmentsResponse {
  message: string;
  count: number;
  treatments: PatientTreatment[];
}

interface PatientTreatmentResponse {
  message: string;
  treatment: PatientTreatment;
}

const getErrorMessage = async (response: Response, fallback: string) => {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
};

export const getPatientTreatments = async (
  accessToken: string,
  patientId: number,
): Promise<PatientTreatment[]> => {
  const response = await fetch(
    `${API_URL}/dentist/patients/${patientId}/treatments`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Unable to load performed treatments."));
  }
  const data = await response.json() as PatientTreatmentsResponse;
  return data.treatments;
};

export const addPatientTreatment = async (
  accessToken: string,
  patientId: number,
  input: NewPatientTreatment,
  idempotencyKey: string,
): Promise<PatientTreatment> => {
  const response = await fetch(
    `${API_URL}/dentist/patients/${patientId}/treatments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Unable to save the performed treatment."));
  }
  const data = await response.json() as PatientTreatmentResponse;
  return data.treatment;
};
