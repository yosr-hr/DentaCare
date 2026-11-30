import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Divider,
  InputAdornment,
  TextField,
} from "@mui/material";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import AddPatientDialog from "./patients/AddPatientDialog";
import EditPatientDialog from "./patients/EditPatientDialog";

import { useAuth } from "../../context/AuthContext";

import {
  getPatients,
  createPatient,
  updatePatient,
  type Patient,
  type NewPatient,
} from "../../services/patientService";
import { getAppointments, type Appointment } from "../../services/appointmentService";

export default function Patients() {
  const { getAccessToken } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as { openAddPatient?: boolean } | null;

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(routeState?.openAddPatient === true);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [search, setSearch] = useState("");
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([]);
  const [appointmentHistoryLoading, setAppointmentHistoryLoading] = useState(false);
  const [appointmentHistoryError, setAppointmentHistoryError] = useState<string | null>(null);
  const historyRequestId = useRef(0);
  // Fetch patients from the backend
  const loadPatients = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAccessToken();
      const data = await getPatients(token);

      setPatients(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve patients."
      );
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPatients();
  }, [loadPatients, refreshKey]);

  useEffect(() => {
    if (routeState?.openAddPatient) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, navigate, routeState?.openAddPatient]);

  // Create a new patient
  const handleCreatePatient = async (patientData: NewPatient) => {
    const token = await getAccessToken();

    await createPatient(token, patientData);

    setDialogOpen(false);
    setSuccess("Patient created successfully.");

    setRefreshKey((previous) => previous + 1);
  };
  // Update an existing patient
  const handleUpdatePatient = async (patientData: NewPatient) => {
    if (!editingPatient) return;

    setError(null);
    const token = await getAccessToken();
    await updatePatient(token, editingPatient.id, patientData);

    setEditingPatient(null);
    setSuccess("Patient updated successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  const handleViewPatient = async (patient: Patient) => {
    const requestId = ++historyRequestId.current;
    setSelectedPatient(patient);
    setPatientAppointments([]);
    setAppointmentHistoryError(null);

    try {
      setAppointmentHistoryLoading(true);
      const token = await getAccessToken();
      const appointments = await getAppointments(token);
      if (requestId === historyRequestId.current) {
        setPatientAppointments(
          appointments
            .filter((appointment) => appointment.patient_id === patient.id)
            .sort(
              (first, second) =>
                new Date(second.start_time).getTime() - new Date(first.start_time).getTime(),
            ),
        );
      }
    } catch (err) {
      if (requestId === historyRequestId.current) {
        setAppointmentHistoryError(
          err instanceof Error ? err.message : "Unable to retrieve appointment history.",
        );
      }
    } finally {
      if (requestId === historyRequestId.current) {
        setAppointmentHistoryLoading(false);
      }
    }
  };

  const closePatientDetails = () => {
    historyRequestId.current += 1;
    setSelectedPatient(null);
    setAppointmentHistoryLoading(false);
    setAppointmentHistoryError(null);
  };

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return patients;

    return patients.filter((patient) =>
      [
        `${patient.first_name} ${patient.last_name}`,
        patient.phone,
        patient.email || "",
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [patients, search]);

  // Format date of birth
  const formatDate = (date: string | null) => {
    if (!date) return "—";

    return new Date(
      `${date.slice(0, 10)}T00:00:00`
    ).toLocaleDateString();
  };

  return (
    <DashboardLayout title="Patients">
      <Box>
        {/* Page heading */}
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
            <Typography
              variant="h5"
              sx={{ fontWeight: 800, color: "#101A35" }}
            >
              Patients
            </Typography>

            <Typography
              sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}
            >
              Manage and view your clinic's patient records.
            </Typography>
          </Box>

          {/* Page actions */}
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => {
                setSuccess(null);
                setError(null);
                setDialogOpen(true);
              }}
              sx={{
                backgroundColor: "#0D9488",
                textTransform: "none",
                borderRadius: "9px",
                "&:hover": {
                  backgroundColor: "#0F766E",
                },
              }}
            >
              Add Patient
            </Button>

            <Button
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => setRefreshKey((previous) => previous + 1)}
              disabled={loading}
              sx={{
                textTransform: "none",
                borderColor: "#CBD5E1",
                color: "#475569",
                borderRadius: "9px",
              }}
            >
              Refresh
            </Button>
          </Box>
        </Box>

        {/* Success message */}
        {success && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setSuccess(null)}
          >
            {success}
          </Alert>
        )}

        {/* Error message */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Patient statistics */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            border: "1px solid #E1E7EF",
            borderRadius: "14px",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: "12px",
                backgroundColor: "#E6F5F3",
                color: "#0D9488",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <PeopleAltRoundedIcon />
            </Box>

            <Box>
              <Typography sx={{ color: "#64748B", fontSize: 13 }}>
                Total Patients
              </Typography>

              <Typography
                sx={{
                  color: "#101A35",
                  fontSize: 24,
                  fontWeight: 800,
                }}
              >
                {patients.length}
              </Typography>
            </Box>
          </Box>

          <TextField
            size="small"
            label="Search patients"
            placeholder="Name, phone, or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { xs: "100%", sm: 320 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <PeopleAltRoundedIcon sx={{ color: "#94A3B8" }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Paper>

        {/* Patients table */}
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            border: "1px solid #E1E7EF",
            borderRadius: "14px",
            overflowX: "auto",
          }}
        >
          <Table sx={{ minWidth: 750 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {[
                  "Patient",
                  "Phone",
                  "Email",
                  "Date of Birth",
                  "Address",
                  "Actions",
                ].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      color: "#64748B",
                      fontWeight: 700,
                      fontSize: 12,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress
                      size={28}
                      sx={{ color: "#0D9488" }}
                    />

                    <Typography
                      sx={{ mt: 1, color: "#64748B", fontSize: 13 }}
                    >
                      Loading patients...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : patients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <PeopleAltRoundedIcon
                      sx={{
                        fontSize: 38,
                        color: "#CBD5E1",
                        mb: 1,
                      }}
                    />

                    <Typography
                      sx={{
                        color: "#475569",
                        fontWeight: 600,
                      }}
                    >
                      No patients found
                    </Typography>

                    <Typography
                      sx={{
                        color: "#94A3B8",
                        fontSize: 13,
                        mt: 0.5,
                      }}
                    >
                      Start by adding your first patient.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredPatients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ color: "#475569", fontWeight: 600 }}>
                      No matching patients
                    </Typography>
                    <Typography sx={{ color: "#94A3B8", fontSize: 13, mt: 0.5 }}>
                      Try a different name, phone number, or email.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPatients.map((patient) => (
                  <TableRow
                    key={patient.id}
                    hover
                    sx={{
                      "&:last-child td": {
                        borderBottom: 0,
                      },
                    }}
                  >
                    <TableCell>
                      <Typography
                        sx={{
                          fontWeight: 600,
                          color: "#101A35",
                          fontSize: 13,
                        }}
                      >
                        {patient.first_name} {patient.last_name}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {patient.phone}
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {patient.email || "—"}
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {formatDate(patient.date_of_birth)}
                    </TableCell>

                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {patient.address || "—"}
                    </TableCell>
                    {/* View patient details */}
                    <TableCell>
                      <IconButton
                        onClick={() => void handleViewPatient(patient)}
                        sx={{ color: "#0D9488" }}
                        aria-label="View patient details"
                      >
                        <VisibilityRoundedIcon />
                      </IconButton>
                      <IconButton
                        onClick={() => setEditingPatient(patient)}
                        sx={{ color: "#64748B" }}
                        aria-label="Edit patient"
                      >
                        <EditRoundedIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Add Patient Dialog */}
      <AddPatientDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleCreatePatient}
      />
      {/* Edit Patient Dialog */}
      <EditPatientDialog
        open={Boolean(editingPatient)}
        patient={editingPatient}
        onClose={() => setEditingPatient(null)}
        onSubmit={handleUpdatePatient}
      />
      {/* Patient Details Dialog */}
      <Dialog
        open={Boolean(selectedPatient)}
        onClose={closePatientDetails}
        fullWidth
        maxWidth="sm"
      >
        {selectedPatient && (
          <>
            <DialogTitle
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontWeight: 800,
                color: "#101A35",
              }}
            >
              Patient Details

              <IconButton onClick={closePatientDetails}>
                <CloseRoundedIcon />
              </IconButton>
            </DialogTitle>

            <DialogContent dividers>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {selectedPatient.first_name} {selectedPatient.last_name}
              </Typography>

              <Typography sx={{ color: "#64748B", fontSize: 13, mt: 0.5 }}>
                Patient ID: #{selectedPatient.id}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {(
                [
                  ["Phone", selectedPatient.phone],
                  ["Email", selectedPatient.email],
                  ["Date of Birth", formatDate(selectedPatient.date_of_birth)],
                  ["Address", selectedPatient.address],
                  ["Medical Notes", selectedPatient.medical_notes],
                ] as [string, string | null][]
              ).map(([label, value]) => (
                <Box key={label} sx={{ mb: 2 }}>
                  <Typography
                    sx={{
                      color: "#64748B",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {label}
                  </Typography>

                  <Typography
                    sx={{
                      color: "#101A35",
                      mt: 0.5,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {value || "Not provided"}
                  </Typography>
                </Box>
              ))}

              <Divider sx={{ my: 2 }} />
              <Typography sx={{ color: "#101A35", fontWeight: 700, mb: 1.5 }}>
                Appointment History
              </Typography>

              {appointmentHistoryLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                  <CircularProgress size={26} sx={{ color: "#0D9488" }} />
                </Box>
              ) : appointmentHistoryError ? (
                <Alert severity="error">{appointmentHistoryError}</Alert>
              ) : patientAppointments.length === 0 ? (
                <Typography sx={{ color: "#64748B", fontSize: 13, py: 1 }}>
                  No appointments found for this patient.
                </Typography>
              ) : (
                <TableContainer
                  sx={{
                    maxHeight: 280,
                    border: "1px solid #E1E7EF",
                    borderRadius: 2,
                  }}
                >
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        {["Date", "Dentist", "Status", "Reason"].map((heading) => (
                          <TableCell
                            key={heading}
                            sx={{ fontWeight: 700, whiteSpace: "nowrap" }}
                          >
                            {heading}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {patientAppointments.map((appointment) => (
                        <TableRow key={appointment.id}>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {new Date(appointment.start_time).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            Dr. {appointment.dentist.first_name} {appointment.dentist.last_name}
                          </TableCell>
                          <TableCell>{appointment.status.replace("_", " ")}</TableCell>
                          <TableCell>{appointment.reason || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button
                onClick={closePatientDetails}
                sx={{ textTransform: "none" }}
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DashboardLayout>
  );
}