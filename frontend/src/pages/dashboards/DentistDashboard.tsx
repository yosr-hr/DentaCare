import { useCallback, useEffect, useMemo, useState } from "react";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import DentistAppointmentChart from "../../components/dashboard/dentist/DentistAppointmentChart";
import DentistStatCard from "../../components/dashboard/dentist/DentistStatCard";
import DentistTodayAppointments from "../../components/dashboard/dentist/DentistTodayAppointments";
import DentistUpcomingAppointments from "../../components/dashboard/dentist/DentistUpcomingAppointments";
import DentistQuickActions from "../../components/dashboard/dentist/DentistQuickActions";
import DentistWelcomeHeader from "../../components/dashboard/dentist/DentistWelcomeHeader";
import { useAuth } from "../../context/AuthContext";
import { getAppointments, type Appointment } from "../../services/appointmentService";
import { getDentists, type Dentist } from "../../services/dentistService";
import { getPatients, type Patient } from "../../services/patientService";
import AppointmentDetailsDialog from "./appointments/AppointmentDetailsDialog";

const INACTIVE_STATUSES = new Set(["CANCELLED", "NO_SHOW"]);

const toLocalDateKey = (value: string | Date) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const isActiveAppointment = (appointment: Appointment) => !INACTIVE_STATUSES.has(appointment.status);

export default function DentistDashboard() {
  const { getAccessToken } = useAuth();
  const [dentist, setDentist] = useState<Dentist | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const accessToken = await getAccessToken();
      const [dentistList, patientList, appointmentList] = await Promise.all([
        getDentists(accessToken), getPatients(accessToken), getAppointments(accessToken),
      ]);
      setDentist(dentistList[0] ?? null);
      setPatients(patientList);
      setAppointments(appointmentList);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load your dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, [getAccessToken]);

  // The initial request synchronizes this page with the authenticated API session.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadDashboardData(); }, [loadDashboardData]);

  const statistics = useMemo(() => {
    const now = new Date();
    const activeAppointments = appointments.filter(isActiveAppointment);
    return {
      patients: patients.length,
      today: activeAppointments.filter((appointment) => toLocalDateKey(appointment.start_time) === toLocalDateKey(now)).length,
      upcoming: activeAppointments.filter((appointment) => new Date(appointment.start_time).getTime() >= now.getTime()).length,
      completed: appointments.filter((appointment) => appointment.status === "COMPLETED").length,
    };
  }, [appointments, patients.length]);

  return (
    <DashboardLayout title="Dentist Dashboard">
      <Box sx={{ width: "100%", maxWidth: 1440, mx: "auto" }}>
        {isLoading ? <Box sx={{ minHeight: 420, display: "grid", placeItems: "center" }}><CircularProgress sx={{ color: "#0D9488" }} /></Box> : error ? <Alert severity="error" sx={{ borderRadius: "12px" }}>{error}</Alert> : !dentist ? <Alert severity="warning" sx={{ borderRadius: "12px" }}>Your dentist profile could not be found. Please contact an administrator.</Alert> : (
          <>
            <DentistWelcomeHeader dentist={dentist} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }, gap: 2.5 }}>
              <DentistStatCard title="My Patients" value={statistics.patients} description="Patients linked to your appointments" icon={<GroupsRoundedIcon />} iconColor="#0D9488" iconBackground="#CCFBF1" />
              <DentistStatCard title="Today's Appointments" value={statistics.today} description="Active appointments scheduled today" icon={<CalendarMonthRoundedIcon />} iconColor="#2563EB" iconBackground="#DBEAFE" />
              <DentistStatCard title="Upcoming Appointments" value={statistics.upcoming} description="Active appointments from now onward" icon={<EventAvailableRoundedIcon />} iconColor="#7C3AED" iconBackground="#EDE9FE" />
              <DentistStatCard title="Completed Appointments" value={statistics.completed} description="Appointments marked as completed" icon={<CheckCircleRoundedIcon />} iconColor="#16A34A" iconBackground="#DCFCE7" />
            </Box>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(0, 1.35fr)" }, gap: 2.5, mt: 3 }}>
              <DentistAppointmentChart appointments={appointments} />
              <DentistTodayAppointments appointments={appointments} onView={setSelectedAppointment} />
            </Box>

            <Box sx={{ mt: 2.5 }}>
              <DentistUpcomingAppointments appointments={appointments} onView={setSelectedAppointment} />
            </Box>

            <Box sx={{ mt: 2.5 }}>
              <DentistQuickActions />
            </Box>

            <Paper elevation={0} sx={{ mt: 2.5, p: { xs: 2.5, md: 3 }, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
              <Typography variant="h6" sx={{ color: "#101A35", fontWeight: 700 }}>My Appointment Overview</Typography>
              <Typography sx={{ mt: 0.5, color: "#64748B" }}>Your appointment data is ready for the detailed schedule view.</Typography>
              {appointments.length === 0 ? <Typography sx={{ mt: 3, color: "#64748B" }}>No appointments found.</Typography> : <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, mt: 3 }}><Typography variant="body2" sx={{ color: "#64748B" }}><strong>{appointments.length}</strong> total</Typography><Typography variant="body2" sx={{ color: "#64748B" }}><strong>{appointments.filter(isActiveAppointment).length}</strong> active</Typography><Typography variant="body2" sx={{ color: "#64748B" }}><strong>{statistics.completed}</strong> completed</Typography></Box>}
            </Paper>
          </>
        )}
      </Box>
      <AppointmentDetailsDialog open={Boolean(selectedAppointment)} appointment={selectedAppointment} onClose={() => setSelectedAppointment(null)} />
    </DashboardLayout>
  );
}
