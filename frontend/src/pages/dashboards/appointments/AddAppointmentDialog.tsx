import { useEffect, useState, type FormEvent } from "react";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";

import type { Patient } from "../../../services/patientService";
import type {
  AppointmentDentist,
  AppointmentStatus,
  NewAppointment,
  TreatmentOption,
} from "../../../services/appointmentService";

interface AddAppointmentDialogProps {
  open: boolean;
  patients: Patient[];
  dentists: AppointmentDentist[];
  treatments: TreatmentOption[];
  onClose: () => void;
  onSubmit: (appointment: NewAppointment) => Promise<void>;
}

interface FormState {
  patient: Patient | null;
  dentist: AppointmentDentist | null;
  treatmentIds: number[];
  date: string;
  time: string;
  duration: string;
  status: AppointmentStatus;
  notes: string;
}

const getInitialForm = (): FormState => ({
  patient: null,
  dentist: null,
  treatmentIds: [],
  date: "",
  time: "",
  duration: "60",
  status: "SCHEDULED",
  notes: "",
});

const combineDateAndTime = (date: string, time: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const value = new Date(year, month - 1, day, hours, minutes);
  return Number.isNaN(value.getTime()) ? null : value;
};

const getLocalDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function AddAppointmentDialog({
  open,
  patients,
  dentists,
  treatments,
  onClose,
  onSubmit,
}: AddAppointmentDialogProps) {
  const [form, setForm] = useState<FormState>(getInitialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      // Resetting the controlled form when the dialog opens keeps stale values out.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(getInitialForm());
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.patient || !form.dentist) {
      setError("Patient and dentist are required.");
      return;
    }

    const duration = Number(form.duration);
    if (!Number.isInteger(duration) || duration <= 0 || duration > 1440) {
      setError("Duration must be a whole number between 1 and 1440 minutes.");
      return;
    }

    if (!form.date || !form.time) {
      setError("Appointment date and time are required.");
      return;
    }

    const start = combineDateAndTime(form.date, form.time);
    if (!start) {
      setError("Please enter a valid appointment date and time.");
      return;
    }

    if (start <= new Date()) {
      setError("New appointments must be scheduled in the future.");
      return;
    }

    try {
      setLoading(true);
      await onSubmit({
        patient_id: form.patient.id,
        dentist_id: form.dentist.id,
        start_time: start.toISOString(),
        duration_minutes: duration,
        status: form.status,
        notes: form.notes.trim() || null,
        treatment_ids: form.treatmentIds,
      });
      setForm(getInitialForm());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create appointment.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setError(null);
    setForm(getInitialForm());
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, color: "#101A35" }}>
          Add New Appointment
        </DialogTitle>

        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
              pt: 1,
            }}
          >
            <Autocomplete
              options={patients}
              value={form.patient}
              onChange={(_, value) => setForm((previous) => ({ ...previous, patient: value }))}
              getOptionLabel={(patient) => `${patient.first_name} ${patient.last_name}`}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText="No patients found"
              renderInput={(params) => <TextField {...params} label="Patient" required />}
            />

            <Autocomplete
              options={dentists}
              value={form.dentist}
              onChange={(_, value) => setForm((previous) => ({ ...previous, dentist: value }))}
              getOptionLabel={(dentist) => `Dr. ${dentist.first_name} ${dentist.last_name}`}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText="No dentists found"
              renderInput={(params) => <TextField {...params} label="Dentist" required />}
            />

            <TextField
              label="Appointment date"
              type="date"
              required
              value={form.date}
              onChange={(event) => setForm((previous) => ({ ...previous, date: event.target.value }))}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: getLocalDate() } }}
            />

            <TextField
              label="Appointment time"
              type="time"
              required
              value={form.time}
              onChange={(event) => setForm((previous) => ({ ...previous, time: event.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Duration (minutes)"
              type="number"
              required
              value={form.duration}
              onChange={(event) => setForm((previous) => ({ ...previous, duration: event.target.value }))}
              slotProps={{ htmlInput: { min: 1, max: 1440, step: 1 } }}
            />

            <FormControl fullWidth>
              <InputLabel id="new-appointment-status-label">Status</InputLabel>
              <Select
                labelId="new-appointment-status-label"
                label="Status"
                value={form.status}
                onChange={(event) => setForm((previous) => ({ ...previous, status: event.target.value as AppointmentStatus }))}
              >
                <MenuItem value="SCHEDULED">Scheduled</MenuItem>
                <MenuItem value="CONFIRMED">Confirmed</MenuItem>
                <MenuItem value="COMPLETED">Completed</MenuItem>
                <MenuItem value="CANCELLED">Cancelled</MenuItem>
                <MenuItem value="NO_SHOW">No Show</MenuItem>
              </Select>
            </FormControl>

            <Autocomplete
              multiple
              options={treatments}
              value={treatments.filter((treatment) => form.treatmentIds.includes(treatment.id))}
              onChange={(_, values) => setForm((previous) => ({ ...previous, treatmentIds: values.map((value) => value.id) }))}
              getOptionLabel={(treatment) => treatment.name}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText="No treatments found"
              renderInput={(params) => <TextField {...params} label="Treatments" />}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />

            <TextField
              label="Notes"
              multiline
              minRows={3}
              value={form.notes}
              onChange={(event) => setForm((previous) => ({ ...previous, notes: event.target.value }))}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} disabled={loading} sx={{ color: "#64748B", textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              backgroundColor: "#0D9488",
              textTransform: "none",
              borderRadius: "9px",
              "&:hover": { backgroundColor: "#0F766E" },
            }}
          >
            {loading ? "Saving..." : "Save Appointment"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
