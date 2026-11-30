const API_URL = "http://localhost:5000/api";

export interface TreatmentCatalogItem {
  id: number;
  name: string;
  description: string | null;
  default_price: number | string;
  duration_minutes: number | null;
  is_active: boolean;
  created_at: string;
}

export interface TreatmentDetailsInput {
  name: string;
  description: string | null;
  default_price: number;
  duration_minutes: number | null;
  is_active?: boolean;
}

interface TreatmentListResponse {
  message: string;
  count: number;
  treatments: TreatmentCatalogItem[];
}

interface TreatmentResponse {
  message: string;
  treatment: TreatmentCatalogItem;
}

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
  method: "GET" | "POST" | "PUT" | "PATCH",
  body?: object,
): Promise<T> => {
  const response = await fetch(`${API_URL}/treatments${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Treatment catalog request failed."));
  }
  return response.json() as Promise<T>;
};

export const getTreatments = async (accessToken: string): Promise<TreatmentCatalogItem[]> => {
  const data = await request<TreatmentListResponse>(accessToken, "", "GET");
  return data.treatments;
};

export const createTreatment = async (
  accessToken: string,
  input: TreatmentDetailsInput,
): Promise<TreatmentCatalogItem> => {
  const data = await request<TreatmentResponse>(accessToken, "", "POST", input);
  return data.treatment;
};

export const updateTreatment = async (
  accessToken: string,
  treatmentId: number,
  input: Omit<TreatmentDetailsInput, "is_active">,
): Promise<TreatmentCatalogItem> => {
  const data = await request<TreatmentResponse>(
    accessToken,
    `/${treatmentId}`,
    "PUT",
    input,
  );
  return data.treatment;
};

export const updateTreatmentStatus = async (
  accessToken: string,
  treatmentId: number,
  isActive: boolean,
): Promise<TreatmentCatalogItem> => {
  const data = await request<TreatmentResponse>(
    accessToken,
    `/${treatmentId}/status`,
    "PATCH",
    { is_active: isActive },
  );
  return data.treatment;
};
