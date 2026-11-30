const API_URL = "http://localhost:5000/api";

export interface ReceptionistOverviewSummary {
  total_patients: number;
  today_appointments: number;
  upcoming_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
}

export interface ReceptionistScheduleAppointment {
  id: number;
  patient_id: number;
  patient_name: string;
  dentist_name: string;
  start_time: string;
  end_time: string;
  status: string;
  reason: string | null;
}

export interface RecentPatient {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  created_at: string;
}

export interface ReceptionistOverview {
  summary: ReceptionistOverviewSummary;
  today_schedule: ReceptionistScheduleAppointment[];
  upcoming_appointments: ReceptionistScheduleAppointment[];
  recent_patients: RecentPatient[];
}

interface OverviewResponse {
  message: string;
  overview: ReceptionistOverview;
}

export const getReceptionistOverview = async (
  accessToken: string,
  date: string,
  timeZone: string,
): Promise<ReceptionistOverview> => {
  const query = new URLSearchParams({ date, timeZone });
  const response = await fetch(`${API_URL}/receptionist/overview?${query}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    let message = "Unable to retrieve the Receptionist overview.";
    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      // Keep the actionable fallback when the server response is not JSON.
    }
    throw new Error(message);
  }

  const data: OverviewResponse = await response.json();
  return data.overview;
};
