import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import EventBusyRoundedIcon from "@mui/icons-material/EventBusyRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import PublishedWithChangesRoundedIcon from "@mui/icons-material/PublishedWithChangesRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import AddAppointmentDialog from "./appointments/AddAppointmentDialog";
import AppointmentDetailsDialog from "./appointments/AppointmentDetailsDialog";
import EditAppointmentDialog from "./appointments/EditAppointmentDialog";
import AppointmentStatusDialog from "./appointments/AppointmentStatusDialog";
import { getPatients, type Patient } from "../../services/patientService";
import {
  createAppointment,
  getAppointmentOptions,
  getAppointments,
  type Appointment,
  type NewAppointment,
  type AppointmentStatus,
  type AppointmentDentist,
  type TreatmentOption,
  updateAppointment,
  type UpdateAppointment,
  updateAppointmentStatus,
} from "../../services/appointmentService";

const statuses: AppointmentStatus[] = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

const statusLabels: Record<AppointmentStatus, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

const statusStyles: Record<AppointmentStatus, { background: string; color: string }> = {
  SCHEDULED: { background: "#FEF3C7", color: "#92400E" },
  CONFIRMED: { background: "#DBEAFE", color: "#1D4ED8" },
  COMPLETED: { background: "#DCFCE7", color: "#166534" },
  CANCELLED: { background: "#FEE2E2", color: "#991B1B" },
  NO_SHOW: { background: "#F1F5F9", color: "#475569" },
};

const formatDateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const appointmentDate = (appointment: Appointment) => {
  const date = new Date(appointment.start_time);
  return formatDateInputValue(date);
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
};

export default function Appointments() {
  const { getAccessToken, roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as { openCreateAppointment?: boolean } | null;
  const canFilterByDentist = roles.some((role) => role === "ADMIN" || role === "RECEPTIONIST");

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [dentists, setDentists] = useState<AppointmentDentist[]>([]);
  const [treatments, setTreatments] = useState<TreatmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [addDialogOpen, setAddDialogOpen] = useState(routeState?.openCreateAppointment === true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [statusAppointment, setStatusAppointment] = useState<Appointment | null>(null);
  const [search, setSearch] = useState("");
  const [dentistFilter, setDentistFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState("");

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAccessToken();
      const [appointmentData, options, patientData] = await Promise.all([
        getAppointments(token),
        getAppointmentOptions(token),
        getPatients(token),
      ]);

      setAppointments(appointmentData);
      setDentists(options.dentists);
      setTreatments(options.treatments);
      setPatients(patientData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve appointments."
      );
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  const handleCreateAppointment = async (appointmentData: NewAppointment) => {
    const token = await getAccessToken();
    await createAppointment(token, appointmentData);
    setAddDialogOpen(false);
    setSuccess("Appointment created successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  const handleUpdateAppointment = async (appointmentData: UpdateAppointment) => {
    if (!editingAppointment) return;

    const token = await getAccessToken();
    await updateAppointment(token, editingAppointment.id, appointmentData);
    setEditingAppointment(null);
    setSuccess("Appointment updated successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  const handleUpdateStatus = async (status: AppointmentStatus) => {
    if (!statusAppointment) return;

    const token = await getAccessToken();
    await updateAppointmentStatus(token, statusAppointment.id, status);
    setStatusAppointment(null);
    setSuccess("Appointment status updated successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  useEffect(() => {
    // Loading remote appointment data is the purpose of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAppointments();
  }, [loadAppointments, refreshKey]);

  useEffect(() => {
    if (routeState?.openCreateAppointment) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, navigate, routeState?.openCreateAppointment]);

  const filteredAppointments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return appointments.filter((appointment) => {
      const patientFields = [
        `${appointment.patient.first_name} ${appointment.patient.last_name}`,
        appointment.patient.phone,
        appointment.patient.email || "",
      ];
      const matchesSearch = !normalizedSearch ||
        patientFields.some((value) => value.toLowerCase().includes(normalizedSearch));
      const matchesDentist = !canFilterByDentist || dentistFilter === "all" || appointment.dentist_id === Number(dentistFilter);
      const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
      const matchesDate = !dateFilter || appointmentDate(appointment) === dateFilter;

      return matchesSearch && matchesDentist && matchesStatus && matchesDate;
    });
  }, [appointments, canFilterByDentist, dateFilter, dentistFilter, search, statusFilter]);

  const statistics = useMemo(() => ({
    total: appointments.length,
    scheduled: appointments.filter(({ status }) => status === "SCHEDULED").length,
    confirmed: appointments.filter(({ status }) => status === "CONFIRMED").length,
    completed: appointments.filter(({ status }) => status === "COMPLETED").length,
    cancelled: appointments.filter(({ status }) => status === "CANCELLED").length,
  }), [appointments]);

  const statisticCards = [
    { label: "Total Appointments", value: statistics.total, icon: CalendarMonthRoundedIcon, background: "#E6F5F3", color: "#0D9488" },
    { label: "Scheduled", value: statistics.scheduled, icon: EventAvailableRoundedIcon, background: "#FEF3C7", color: "#B45309" },
    { label: "Confirmed", value: statistics.confirmed, icon: CheckCircleRoundedIcon, background: "#DBEAFE", color: "#2563EB" },
    { label: "Completed", value: statistics.completed, icon: CheckCircleRoundedIcon, background: "#DCFCE7", color: "#16A34A" },
    { label: "Cancelled", value: statistics.cancelled, icon: EventBusyRoundedIcon, background: "#FEE2E2", color: "#DC2626" },
  ];

  return (
    <DashboardLayout title={canFilterByDentist ? "Appointments" : "My Appointments"}>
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
              {canFilterByDentist ? "Appointments" : "My Appointments"}
            </Typography>
            <Typography sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}>
              {canFilterByDentist
                ? "Manage and track your clinic's appointments."
                : "View and manage your appointments."}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {roles.some((role) => role === "ADMIN" || role === "RECEPTIONIST") && (
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                onClick={() => {
                  setSuccess(null);
                  setAddDialogOpen(true);
                }}
                sx={{
                  backgroundColor: "#0D9488",
                  textTransform: "none",
                  borderRadius: "9px",
                  "&:hover": { backgroundColor: "#0F766E" },
                }}
              >
                Add Appointment
              </Button>
            )}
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
        </Box>

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            onClose={() => setError(null)}
          >
            {error}
          </Alert>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(5, 1fr)" },
            gap: 2,
            mb: 3,
          }}
        >
          {statisticCards.map(({ label, value, icon: Icon, background, color }) => (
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
                <Typography sx={{ color: "#64748B", fontSize: 12 }}>
                  {label}
                </Typography>
                <Typography sx={{ color: "#101A35", fontSize: 23, fontWeight: 800 }}>
                  {value}
                </Typography>
              </Box>
            </Paper>
          ))}
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: "1px solid #E1E7EF",
            borderRadius: "14px",
            display: "grid",
            gridTemplateColumns: canFilterByDentist
              ? { xs: "1fr", sm: "2fr 1fr 1fr 1fr" }
              : { xs: "1fr", sm: "2fr 1fr 1fr" },
            gap: 1.5,
          }}
        >
          <TextField
            size="small"
            placeholder="Search patient name, phone, or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: <SearchRoundedIcon sx={{ color: "#94A3B8", mr: 1 }} />,
              },
            }}
          />

          {canFilterByDentist && (
            <FormControl size="small">
              <InputLabel id="appointment-dentist-filter-label">Dentist</InputLabel>
              <Select
                labelId="appointment-dentist-filter-label"
                value={dentistFilter}
                label="Dentist"
                onChange={(event) => setDentistFilter(event.target.value)}
              >
                <MenuItem value="all">All dentists</MenuItem>
                {dentists.map((dentist) => (
                  <MenuItem key={dentist.id} value={dentist.id}>
                    Dr. {dentist.first_name} {dentist.last_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl size="small">
            <InputLabel id="appointment-status-filter-label">Status</InputLabel>
            <Select
              labelId="appointment-status-filter-label"
              value={statusFilter}
              label="Status"
              onChange={(event) => setStatusFilter(event.target.value as AppointmentStatus | "all")}
            >
              <MenuItem value="all">All statuses</MenuItem>
              {statuses.map((status) => (
                <MenuItem key={status} value={status}>
                  {statusLabels[status]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            size="small"
            label="Appointment date"
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Paper>

        <TableContainer
          component={Paper}
          elevation={0}
          sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflowX: "auto" }}
        >
          <Table sx={{ minWidth: canFilterByDentist ? 1050 : 900 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Patient", ...(canFilterByDentist ? ["Dentist"] : []), "Date", "Time", "Duration", "Treatments", "Status", "Actions"].map((heading) => (
                  <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={canFilterByDentist ? 8 : 7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} sx={{ color: "#0D9488" }} />
                    <Typography sx={{ mt: 1, color: "#64748B", fontSize: 13 }}>
                      Loading appointments...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredAppointments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canFilterByDentist ? 8 : 7} align="center" sx={{ py: 6 }}>
                    <CalendarMonthRoundedIcon sx={{ fontSize: 38, color: "#CBD5E1", mb: 1 }} />
                    <Typography sx={{ color: "#475569", fontWeight: 600 }}>
                      No appointments found
                    </Typography>
                    <Typography sx={{ color: "#94A3B8", fontSize: 13, mt: 0.5 }}>
                      {canFilterByDentist
                        ? "Try changing your filters or add a new appointment."
                        : "Try changing your filters or check back later."}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAppointments.map((appointment) => {
                  const statusStyle = statusStyles[appointment.status];

                  return (
                    <TableRow key={appointment.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell>
                        <Typography sx={{ fontWeight: 600, color: "#101A35", fontSize: 13 }}>
                          {appointment.patient.first_name} {appointment.patient.last_name}
                        </Typography>
                        <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>
                          #{appointment.patient_id}
                        </Typography>
                      </TableCell>
                      {canFilterByDentist && (
                        <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                          Dr. {appointment.dentist.first_name} {appointment.dentist.last_name}
                        </TableCell>
                      )}
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>
                        {formatDate(appointment.start_time)}
                      </TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>
                        {formatTime(appointment.start_time)}
                      </TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>
                        {formatDuration(appointment.duration_minutes)}
                      </TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, minWidth: 170 }}>
                        {appointment.treatments.length > 0
                          ? appointment.treatments.map(({ name }) => name).join(", ")
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <Box
                          component="span"
                          sx={{
                            display: "inline-flex",
                            px: 1.25,
                            py: 0.5,
                            borderRadius: "999px",
                            backgroundColor: statusStyle.background,
                            color: statusStyle.color,
                            fontSize: 11,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {statusLabels[appointment.status]}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <IconButton
                          onClick={() => setStatusAppointment(appointment)}
                          sx={{ color: "#0D9488" }}
                          aria-label="Update appointment status"
                        >
                          <PublishedWithChangesRoundedIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => setSelectedAppointment(appointment)}
                          sx={{ color: "#0D9488" }}
                          aria-label="View appointment details"
                        >
                          <VisibilityRoundedIcon />
                        </IconButton>
                        {roles.some((role) => role === "ADMIN" || role === "RECEPTIONIST") && (
                          <IconButton
                            onClick={() => setEditingAppointment(appointment)}
                            sx={{ color: "#64748B" }}
                            aria-label="Edit appointment"
                          >
                            <EditRoundedIcon />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1.5 }}>
          <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>
            Showing {filteredAppointments.length} of {appointments.length} appointments
          </Typography>
          <Typography
            component="button"
            onClick={() => setRefreshKey((previous) => previous + 1)}
            disabled={loading}
            sx={{
              border: 0,
              background: "transparent",
              color: "#0D9488",
              cursor: loading ? "default" : "pointer",
              fontSize: 12,
              fontWeight: 700,
              opacity: loading ? 0.5 : 1,
            }}
          >
            Refresh appointments
          </Typography>
        </Box>
      </Box>

      <AddAppointmentDialog
        open={addDialogOpen}
        patients={patients}
        dentists={dentists}
        treatments={treatments}
        onClose={() => setAddDialogOpen(false)}
        onSubmit={handleCreateAppointment}
      />

      <AppointmentDetailsDialog
        open={Boolean(selectedAppointment)}
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />

      <EditAppointmentDialog
        open={Boolean(editingAppointment)}
        appointment={editingAppointment}
        patients={patients}
        dentists={dentists}
        treatments={treatments}
        onClose={() => setEditingAppointment(null)}
        onSubmit={handleUpdateAppointment}
      />

      <AppointmentStatusDialog
        open={Boolean(statusAppointment)}
        appointment={statusAppointment}
        onClose={() => setStatusAppointment(null)}
        onSubmit={handleUpdateStatus}
      />
    </DashboardLayout>
  );
}
