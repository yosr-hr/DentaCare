import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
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
import { useAuth } from "../../context/AuthContext";
import { getAppointmentOptions, type TreatmentOption } from "../../services/appointmentService";
import { getPatients, type Patient } from "../../services/patientService";
import {
  addPatientTreatment,
  getPatientTreatments,
  type PatientTreatment,
} from "../../services/patientTreatmentService";

const localToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

const newIdempotencyKey = () => {
  if (typeof crypto.randomUUID !== "function") {
    throw new Error("This browser cannot securely submit treatment records.");
  }
  return crypto.randomUUID();
};

const formatDate = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
  undefined,
  { year: "numeric", month: "short", day: "numeric" },
);

export default function DentistPatientTreatments() {
  const { getAccessToken } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [treatments, setTreatments] = useState<TreatmentOption[]>([]);
  const [patientId, setPatientId] = useState("");
  const [history, setHistory] = useState<PatientTreatment[]>([]);
  const [treatmentId, setTreatmentId] = useState("");
  const [performedOn, setPerformedOn] = useState(localToday);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef<{ key: string; payload: string } | null>(null);

  const loadPatientHistory = useCallback(async (id: number) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setHistoryLoading(true);
    setHistoryError(null);
    setHistory([]);
    try {
      const token = await getAccessToken();
      const rows = await getPatientTreatments(token, id);
      if (requestIdRef.current === requestId) setHistory(rows);
    } catch (loadError) {
      if (requestIdRef.current === requestId) {
        setHistoryError(loadError instanceof Error ? loadError.message : "Unable to load performed treatments.");
      }
    } finally {
      if (requestIdRef.current === requestId) setHistoryLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    void (async () => {
      try {
        const token = await getAccessToken();
        const [patientRows, options] = await Promise.all([
          getPatients(token),
          getAppointmentOptions(token),
        ]);
        if (!active) return;
        setPatients(patientRows);
        setTreatments(options.treatments);
        setError(null);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load patients and treatments.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      requestIdRef.current += 1;
    };
  }, [getAccessToken]);

  const handlePatientChange = (nextPatientId: string) => {
    setPatientId(nextPatientId);
    setSuccess(null);
    setHistoryError(null);
    requestIdRef.current += 1;
    if (nextPatientId) void loadPatientHistory(Number(nextPatientId));
    else {
      setHistory([]);
      setHistoryLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitLockRef.current || !patientId) return;

    const normalizedQuantity = Number(quantity);
    if (!Number.isInteger(normalizedQuantity) || normalizedQuantity <= 0) {
      setError("Quantity must be a positive integer.");
      return;
    }
    if (!treatmentId || !performedOn) {
      setError("Select a treatment and performed date.");
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const token = await getAccessToken();
      const input = {
        treatment_id: Number(treatmentId),
        performed_on: performedOn,
        quantity: normalizedQuantity,
        notes: notes.trim() || null,
      };
      const payload = JSON.stringify({ patientId: Number(patientId), ...input });
      if (!idempotencyKeyRef.current || idempotencyKeyRef.current.payload !== payload) {
        idempotencyKeyRef.current = { key: newIdempotencyKey(), payload };
      }
      await addPatientTreatment(token, Number(patientId), input, idempotencyKeyRef.current.key);
      idempotencyKeyRef.current = null;
      setSuccess("Performed treatment saved.");
      setTreatmentId("");
      setPerformedOn(localToday());
      setQuantity("1");
      setNotes("");
      await loadPatientHistory(Number(patientId));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save the performed treatment.");
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Patient Treatments">
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box>
          <Typography variant="h5" sx={{ color: "#101A35", fontWeight: 800 }}>Patient Treatments</Typography>
          <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 14 }}>
            Record and review treatments performed for your patients.
          </Typography>
        </Box>

        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
        {success && <Alert severity="success" onClose={() => setSuccess(null)}>{success}</Alert>}

        <Paper component="form" onSubmit={(event) => void handleSubmit(event)} elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
          <Typography sx={{ mb: 2, color: "#101A35", fontWeight: 700 }}>Add a performed treatment</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
            <TextField
              select
              required
              label="Patient"
              value={patientId}
              onChange={(event) => handlePatientChange(event.target.value)}
              disabled={loading || saving || patients.length === 0}
              helperText={patients.length === 0 && !loading
                ? "No patients are assigned to you yet. A patient appears here after an appointment is assigned to you."
                : undefined}
            >
              {patients.map((patient) => (
                <MenuItem key={patient.id} value={patient.id}>
                  {patient.first_name} {patient.last_name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              required
              label="Treatment"
              value={treatmentId}
              onChange={(event) => setTreatmentId(event.target.value)}
              disabled={loading || saving || treatments.length === 0}
              helperText={treatments.length === 0 && !loading ? "No active treatments are available." : undefined}
            >
              {treatments.map((treatment) => (
                <MenuItem key={treatment.id} value={treatment.id}>{treatment.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              required
              label="Date performed"
              type="date"
              value={performedOn}
              onChange={(event) => setPerformedOn(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              disabled={saving}
            />
            <TextField
              required
              label="Quantity"
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
              disabled={saving}
            />
            <TextField
              label="Notes (optional)"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              multiline
              minRows={2}
              disabled={saving}
              sx={{ gridColumn: { md: "1 / -1" } }}
            />
          </Box>
          <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
            <Button type="submit" variant="contained" disabled={loading || saving || !patientId || !treatmentId || treatments.length === 0} sx={{ textTransform: "none", backgroundColor: "#0D9488", "&:hover": { backgroundColor: "#0F766E" } }}>
              {saving ? <CircularProgress size={20} color="inherit" /> : "Save Treatment"}
            </Button>
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
          <Typography sx={{ mb: 2, color: "#101A35", fontWeight: 700 }}>
            {patientId ? `Performed treatment history — ${patients.find((patient) => patient.id === Number(patientId))?.first_name ?? ""} ${patients.find((patient) => patient.id === Number(patientId))?.last_name ?? ""}` : "Performed treatment history"}
          </Typography>
          {!patientId ? (
            <Typography sx={{ color: "#64748B", fontSize: 14 }}>Select one of your patients to view their treatment history.</Typography>
          ) : historyError ? (
            <Alert severity="error" onClose={() => setHistoryError(null)}>{historyError}</Alert>
          ) : historyLoading ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 2 }}>
              <CircularProgress size={20} sx={{ color: "#0D9488" }} />
              <Typography sx={{ color: "#64748B", fontSize: 14 }}>Loading treatment history...</Typography>
            </Box>
          ) : history.length === 0 ? (
            <Typography sx={{ color: "#64748B", fontSize: 14 }}>No performed treatments have been recorded for this patient.</Typography>
          ) : (
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 560 }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                    {["Treatment", "Date performed", "Quantity", "Notes"].map((heading) => (
                      <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, whiteSpace: "nowrap" }}>{heading}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ color: "#101A35", fontWeight: 600 }}>{item.treatment_name_snapshot}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(item.performed_on)}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.notes || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>
    </DashboardLayout>
  );
}
