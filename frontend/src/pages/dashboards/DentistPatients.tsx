import { useCallback, useEffect, useMemo, useState } from "react";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import DentistPatientDetailsDialog from "../../components/dashboard/dentist/DentistPatientDetailsDialog";
import { useAuth } from "../../context/AuthContext";
import { getAppointments, type Appointment } from "../../services/appointmentService";
import { getPatients, type Patient } from "../../services/patientService";

const excludedStatuses = new Set(["CANCELLED", "NO_SHOW"]);

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

interface PatientAppointmentSummary {
  lastAppointment: Appointment | null;
  nextAppointment: Appointment | null;
}

export default function DentistPatients() {
  const { getAccessToken } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const accessToken = await getAccessToken();
      const [patientData, appointmentData] = await Promise.all([
        getPatients(accessToken),
        getAppointments(accessToken),
      ]);

      setPatients(patientData);
      setAppointments(appointmentData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to retrieve your patients.");
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient);
  };

  const handleClosePatientDetails = () => {
    setSelectedPatient(null);
  };

  useEffect(() => {
    // This effect synchronizes the page with the authenticated patient and appointment APIs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPatients();
  }, [loadPatients, refreshKey]);

  const appointmentSummaries = useMemo(() => {
    const now = new Date().getTime();
    const summaries = new Map<number, PatientAppointmentSummary>();

    patients.forEach((patient) => {
      const patientAppointments = appointments
        .filter((appointment) => appointment.patient_id === patient.id && !excludedStatuses.has(appointment.status))
        .sort((first, second) => new Date(first.start_time).getTime() - new Date(second.start_time).getTime());

      const previousAppointments = patientAppointments.filter(
        (appointment) => new Date(appointment.start_time).getTime() < now,
      );
      const futureAppointments = patientAppointments.filter(
        (appointment) => new Date(appointment.start_time).getTime() >= now,
      );

      summaries.set(patient.id, {
        lastAppointment: previousAppointments.at(-1) ?? null,
        nextAppointment: futureAppointments[0] ?? null,
      });
    });

    return summaries;
  }, [appointments, patients]);

  const filteredPatients = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return patients;

    return patients.filter((patient) =>
      [patient.first_name, patient.last_name, patient.phone, patient.email]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(normalizedSearch)),
    );
  }, [patients, search]);

  return (
    <DashboardLayout title="My Patients">
      <Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 2, mb: 3 }}>
          <Box>
            <Typography variant="h5" sx={{ color: "#101A35", fontWeight: 800 }}>My Patients</Typography>
            <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 14 }}>View your assigned patients and their clinical information.</Typography>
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

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ p: 2.5, mb: 3, border: "1px solid #E1E7EF", borderRadius: "14px", display: "flex", alignItems: "center", gap: 2 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: "12px", backgroundColor: "#E6F5F3", color: "#0D9488", display: "grid", placeItems: "center" }}>
            <PeopleAltRoundedIcon />
          </Box>
          <Box>
            <Typography sx={{ color: "#64748B", fontSize: 13 }}>Total Assigned Patients</Typography>
            <Typography sx={{ color: "#101A35", fontSize: 24, fontWeight: 800 }}>{patients.length}</Typography>
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: 2, mb: 2, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
          <TextField
            fullWidth
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by patient name, phone, or email..."
            slotProps={{
              input: {
                startAdornment: <SearchRoundedIcon sx={{ mr: 1, color: "#94A3B8" }} />,
              },
            }}
          />
        </Paper>

        <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflowX: "auto" }}>
          <Table sx={{ minWidth: 850 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Patient", "Phone", "Email", "Last Appointment", "Next Appointment", "Actions"].map((heading) => (
                  <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>{heading}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><CircularProgress size={28} sx={{ color: "#0D9488" }} /><Typography sx={{ mt: 1, color: "#64748B", fontSize: 13 }}>Loading your patients...</Typography></TableCell></TableRow>
              ) : filteredPatients.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><PeopleAltRoundedIcon sx={{ mb: 1, fontSize: 38, color: "#CBD5E1" }} /><Typography sx={{ color: "#475569", fontWeight: 600 }}>{search.trim() ? "No patients match your search" : "No assigned patients found"}</Typography><Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 13 }}>{search.trim() ? "Try a different name, phone number, or email address." : "Patients associated with your appointments will appear here."}</Typography></TableCell></TableRow>
              ) : (
                filteredPatients.map((patient) => {
                  const summary = appointmentSummaries.get(patient.id);

                  return (
                    <TableRow key={patient.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell><Typography sx={{ color: "#101A35", fontSize: 13, fontWeight: 600 }}>{patient.first_name} {patient.last_name}</Typography></TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>{patient.phone}</TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13 }}>{patient.email || "—"}</TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>{summary?.lastAppointment ? formatDateTime(summary.lastAppointment.start_time) : "—"}</TableCell>
                      <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>{summary?.nextAppointment ? formatDateTime(summary.nextAppointment.start_time) : "—"}</TableCell>
                      <TableCell><IconButton onClick={() => handleSelectPatient(patient)} aria-label="View patient details" sx={{ color: "#0D9488" }}><VisibilityRoundedIcon /></IconButton></TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <DentistPatientDetailsDialog
        open={Boolean(selectedPatient)}
        patient={selectedPatient}
        appointments={appointments}
        onClose={handleClosePatientDetails}
      />
    </DashboardLayout>
  );
}
