const API_URL = "http://localhost:5000/api";

export type ClinicalRecordStatus = "DRAFT" | "FINALIZED" | "VOIDED";

export interface ClinicalRecordTreatment {
  id: number;
  treatment_id: number;
  treatment_name_snapshot: string;
  treatment_description_snapshot: string | null;
  performed_at: string;
  quantity: number;
  notes: string | null;
  outcome: string | null;
  created_at: string;
}

export interface ClinicalRecordAppointment {
  id: number;
  start_time: string;
  end_time: string;
  status: string;
}

export interface ClinicalRecordPatientSummary {
  id: number;
  first_name: string;
  last_name: string;
}

export interface ClinicalRecordDentistSummary {
  id: number;
  first_name: string;
  last_name: string;
  specialty: string | null;
}

export interface ClinicalRecord {
  id: number;
  chain_id: string;
  patient_id: number;
  appointment_id: number | null;
  supersedes_record_id: number | null;
  status: ClinicalRecordStatus;
  diagnosis: string | null;
  observations: string | null;
  clinical_notes: string | null;
  amendment_reason: string | null;
  finalized_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  updated_at: string;
  patient: ClinicalRecordPatientSummary;
  dentist: ClinicalRecordDentistSummary;
  appointment: ClinicalRecordAppointment | null;
  performed_treatments: ClinicalRecordTreatment[];
}

export interface ClinicalRecordHistoryResponse {
  message: string;
  count: number;
  clinical_records: ClinicalRecord[];
}

export interface ClinicalRecordDetailsResponse {
  message: string;
  clinical_record: ClinicalRecord;
}

export interface CreateClinicalRecordInput {
  appointment_id?: number | null;
  diagnosis?: string | null;
  observations?: string | null;
  clinical_notes?: string | null;
}

export interface UpdateClinicalRecordInput {
  diagnosis?: string | null;
  observations?: string | null;
  clinical_notes?: string | null;
}

export interface PerformedTreatmentInput {
  treatment_id: number;
  performed_at?: string | null;
  quantity?: number;
  notes?: string | null;
  outcome?: string | null;
}

export interface CorrectionClinicalRecordInput {
  amendment_reason: string;
  diagnosis?: string | null;
  observations?: string | null;
  clinical_notes?: string | null;
}

export interface MutationResponse {
  message: string;
  clinical_record: ClinicalRecord;
}

export interface PerformedTreatmentResponse {
  message: string;
  treatment: ClinicalRecordTreatment;
}

const assertPositiveId = (value: number, label: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer.`);
  }
};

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
  fallback: string,
): Promise<T> => {
  const response = await fetch(
    `${API_URL}${path}`,
    authorizedRequest(accessToken, { method: "GET" }),
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, fallback));
  }

  return response.json() as Promise<T>;
};

export const getPatientClinicalRecords = async (
  accessToken: string,
  patientId: number,
): Promise<ClinicalRecord[]> => {
  assertPositiveId(patientId, "Patient ID");

  const data = await request<ClinicalRecordHistoryResponse>(
    accessToken,
    `/dentist/patients/${patientId}/clinical-records`,
    "Failed to retrieve clinical records.",
  );

  return data.clinical_records;
};

export const getClinicalRecordById = async (
  accessToken: string,
  recordId: number,
): Promise<ClinicalRecord> => {
  assertPositiveId(recordId, "Clinical record ID");

  const data = await request<ClinicalRecordDetailsResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}`,
    "Failed to retrieve the clinical record.",
  );

  return data.clinical_record;
};

const mutationRequest = async <T>(
  accessToken: string,
  path: string,
  method: "POST" | "PATCH",
  body: object,
  fallback: string,
  idempotencyKey?: string,
): Promise<T> => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await getErrorMessage(response, fallback));
  return response.json() as Promise<T>;
};

export const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const createClinicalRecordDraft = async (
  accessToken: string,
  patientId: number,
  input: CreateClinicalRecordInput,
): Promise<ClinicalRecord> => {
  assertPositiveId(patientId, "Patient ID");
  const data = await mutationRequest<MutationResponse>(
    accessToken,
    `/dentist/patients/${patientId}/clinical-records`,
    "POST",
    input,
    "Failed to create the clinical-record draft.",
    createIdempotencyKey(),
  );
  return data.clinical_record;
};

export const updateDraftClinicalRecord = async (
  accessToken: string,
  recordId: number,
  input: UpdateClinicalRecordInput,
): Promise<ClinicalRecord> => {
  assertPositiveId(recordId, "Clinical record ID");
  const data = await mutationRequest<MutationResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}`,
    "PATCH",
    input,
    "Failed to update the clinical-record draft.",
  );
  return data.clinical_record;
};

export const finalizeClinicalRecord = async (
  accessToken: string,
  recordId: number,
): Promise<ClinicalRecord> => {
  assertPositiveId(recordId, "Clinical record ID");
  const data = await mutationRequest<MutationResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}/finalize`,
    "POST",
    {},
    "Failed to finalize the clinical record.",
  );
  return data.clinical_record;
};

export const addPerformedTreatment = async (
  accessToken: string,
  recordId: number,
  input: PerformedTreatmentInput,
): Promise<ClinicalRecordTreatment> => {
  assertPositiveId(recordId, "Clinical record ID");
  const data = await mutationRequest<PerformedTreatmentResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}/treatments`,
    "POST",
    input,
    "Failed to add the performed treatment.",
    createIdempotencyKey(),
  );
  return data.treatment;
};

export const createClinicalRecordCorrection = async (
  accessToken: string,
  recordId: number,
  input: CorrectionClinicalRecordInput,
): Promise<ClinicalRecord> => {
  assertPositiveId(recordId, "Clinical record ID");
  const data = await mutationRequest<MutationResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}/corrections`,
    "POST",
    input,
    "Failed to create the correction draft.",
    createIdempotencyKey(),
  );
  return data.clinical_record;
};

export const voidClinicalRecord = async (
  accessToken: string,
  recordId: number,
  voidReason: string,
): Promise<ClinicalRecord> => {
  assertPositiveId(recordId, "Clinical record ID");
  const data = await mutationRequest<MutationResponse>(
    accessToken,
    `/dentist/clinical-records/${recordId}/void`,
    "POST",
    { void_reason: voidReason },
    "Failed to void the clinical record.",
  );
  return data.clinical_record;
};
