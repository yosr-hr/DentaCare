import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import EventBusyRoundedIcon from "@mui/icons-material/EventBusyRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  getReceptionistOverview,
  type ReceptionistOverview,
  type ReceptionistScheduleAppointment,
} from "../../services/receptionistService";

const localDateValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const statusLabel = (status: string) =>
  status.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const statusColor = (status: string) => {
  if (status === "COMPLETED") return { background: "#DCFCE7", color: "#166534" };
  if (status === "CANCELLED") return { background: "#FEE2E2", color: "#991B1B" };
  if (status === "CONFIRMED") return { background: "#DBEAFE", color: "#1D4ED8" };
  return { background: "#FEF3C7", color: "#92400E" };
};

export default function ReceptionistDashboard() {
  const { getAccessToken } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<ReceptionistOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await getAccessToken();
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const data = await getReceptionistOverview(
        token,
        localDateValue(new Date()),
        timeZone,
      );
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to retrieve the Receptionist overview.",
      );
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    // Load the dashboard from PostgreSQL when the page opens or is refreshed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOverview();
  }, [loadOverview, refreshKey]);

  const cards = overview
    ? [
        { label: "Total Patients", value: overview.summary.total_patients, icon: PeopleAltRoundedIcon, background: "#E6F5F3", color: "#0D9488" },
        { label: "Today's Appointments", value: overview.summary.today_appointments, icon: CalendarMonthRoundedIcon, background: "#DBEAFE", color: "#2563EB" },
        { label: "Upcoming Appointments", value: overview.summary.upcoming_appointments, icon: EventAvailableRoundedIcon, background: "#FEF3C7", color: "#B45309" },
        { label: "Completed Appointments", value: overview.summary.completed_appointments, icon: CheckCircleRoundedIcon, background: "#DCFCE7", color: "#16A34A" },
        { label: "Cancelled Appointments", value: overview.summary.cancelled_appointments, icon: EventBusyRoundedIcon, background: "#FEE2E2", color: "#DC2626" },
      ]
    : [];

  const renderAppointmentTable = (
    appointments: ReceptionistScheduleAppointment[],
    emptyMessage: string,
    includeDate: boolean,
  ) => (
    <TableContainer sx={{ overflowX: "auto" }}>
      <Table size="small" sx={{ minWidth: includeDate ? 620 : 540 }}>
        <TableHead>
          <TableRow>
            {[
              ...(includeDate ? ["Date"] : []),
              "Time",
              "Patient",
              "Dentist",
              "Status",
            ].map((heading) => (
              <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, whiteSpace: "nowrap" }}>
                {heading}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {appointments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={includeDate ? 5 : 4} align="center" sx={{ py: 4, color: "#94A3B8" }}>
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            appointments.map((appointment) => {
              const style = statusColor(appointment.status);
              return (
                <TableRow key={appointment.id} hover>
                  {includeDate && (
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatDate(appointment.start_time)}
                    </TableCell>
                  )}
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {formatTime(appointment.start_time)}
                  </TableCell>
                  <TableCell>{appointment.patient_name}</TableCell>
                  <TableCell>{appointment.dentist_name}</TableCell>
                  <TableCell>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-flex",
                        px: 1.1,
                        py: 0.45,
                        borderRadius: "999px",
                        backgroundColor: style.background,
                        color: style.color,
                        fontSize: 11,
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {statusLabel(appointment.status)}
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <DashboardLayout title="Overview">
      <Box>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: "#101A35" }}>
              Receptionist Overview
            </Typography>
            <Typography sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}>
              Today's clinic activity and upcoming appointments.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<RefreshRoundedIcon />}
            onClick={() => setRefreshKey((previous) => previous + 1)}
            disabled={loading}
            sx={{ textTransform: "none", borderColor: "#CBD5E1", color: "#475569", borderRadius: "9px" }}
          >
            Refresh
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {loading && !overview ? (
          <Paper elevation={0} sx={{ p: 6, textAlign: "center", border: "1px solid #E1E7EF", borderRadius: "14px" }}>
            <CircularProgress size={30} sx={{ color: "#0D9488" }} />
            <Typography sx={{ color: "#64748B", mt: 1.5 }}>Loading clinic activity...</Typography>
          </Paper>
        ) : overview ? (
          <>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(5, 1fr)" },
                gap: 2,
                mb: 3,
              }}
            >
              {cards.map(({ label, value, icon: Icon, background, color }) => (
                <Paper
                  key={label}
                  elevation={0}
                  sx={{
                    p: 2.25,
                    border: "1px solid #E1E7EF",
                    borderRadius: "14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: "12px",
                      backgroundColor: background,
                      color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon />
                  </Box>
                  <Box>
                    <Typography sx={{ color: "#64748B", fontSize: 12 }}>{label}</Typography>
                    <Typography sx={{ color: "#101A35", fontSize: 23, fontWeight: 800 }}>
                      {value}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "minmax(0, 1.4fr) minmax(0, 1fr)" },
                gap: 2.5,
                mb: 3,
              }}
            >
              <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
                <Box sx={{ p: 2.25 }}>
                  <Typography sx={{ color: "#101A35", fontWeight: 800, fontSize: 16 }}>
                    Today's Appointment Schedule
                  </Typography>
                  <Typography sx={{ color: "#94A3B8", fontSize: 12, mt: 0.5 }}>
                    {overview.summary.today_appointments} appointments today
                  </Typography>
                </Box>
                {renderAppointmentTable(
                  overview.today_schedule,
                  "No appointments are scheduled for today.",
                  false,
                )}
              </Paper>

              <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
                <Box sx={{ p: 2.25 }}>
                  <Typography sx={{ color: "#101A35", fontWeight: 800, fontSize: 16 }}>
                    Upcoming Appointments
                  </Typography>
                  <Typography sx={{ color: "#94A3B8", fontSize: 12, mt: 0.5 }}>
                    Next 8 scheduled and confirmed appointments
                  </Typography>
                </Box>
                {renderAppointmentTable(
                  overview.upcoming_appointments,
                  "No upcoming appointments.",
                  true,
                )}
              </Paper>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(300px, 0.7fr)" },
                gap: 2.5,
              }}
            >
              <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
                <Box sx={{ p: 2.25 }}>
                  <Typography sx={{ color: "#101A35", fontWeight: 800, fontSize: 16 }}>
                    Latest Patient Registrations
                  </Typography>
                </Box>
                {overview.recent_patients.length === 0 ? (
                  <Typography sx={{ color: "#94A3B8", textAlign: "center", py: 4, fontSize: 13 }}>
                    No patient registrations yet.
                  </Typography>
                ) : (
                  <Box>
                    {overview.recent_patients.map((patient) => (
                      <Box
                        key={patient.id}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 2,
                          px: 2.25,
                          py: 1.5,
                          borderTop: "1px solid #F1F5F9",
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography noWrap sx={{ color: "#101A35", fontWeight: 600, fontSize: 13 }}>
                            {patient.first_name} {patient.last_name}
                          </Typography>
                          <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>{patient.phone}</Typography>
                        </Box>
                        <Typography sx={{ color: "#64748B", fontSize: 12, whiteSpace: "nowrap" }}>
                          {formatDate(patient.created_at)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}
              </Paper>

              <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", p: 2.25 }}>
                <Typography sx={{ color: "#101A35", fontWeight: 800, fontSize: 16, mb: 1.5 }}>
                  Quick Actions
                </Typography>
                <Box sx={{ display: "grid", gap: 1.25 }}>
                  <Button
                    variant="contained"
                    startIcon={<AddRoundedIcon />}
                    onClick={() => navigate("/receptionist/patients", { state: { openAddPatient: true } })}
                    sx={{ justifyContent: "flex-start", textTransform: "none", backgroundColor: "#0D9488", "&:hover": { backgroundColor: "#0F766E" } }}
                  >
                    Register a Patient
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<AddRoundedIcon />}
                    onClick={() => navigate("/receptionist/appointments", { state: { openCreateAppointment: true } })}
                    sx={{ justifyContent: "flex-start", textTransform: "none", borderColor: "#CBD5E1", color: "#475569" }}
                  >
                    Create an Appointment
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<PeopleAltRoundedIcon />}
                    onClick={() => navigate("/receptionist/patients")}
                    sx={{ justifyContent: "flex-start", textTransform: "none", borderColor: "#CBD5E1", color: "#475569" }}
                  >
                    View Patients
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<CalendarMonthRoundedIcon />}
                    onClick={() => navigate("/receptionist/appointments")}
                    sx={{ justifyContent: "flex-start", textTransform: "none", borderColor: "#CBD5E1", color: "#475569" }}
                  >
                    View Appointments
                  </Button>
                </Box>
              </Paper>
            </Box>
          </>
        ) : (
          !error && (
            <Alert severity="info">
              No overview information is currently available.
            </Alert>
          )
        )}
      </Box>
    </DashboardLayout>
  );
}
