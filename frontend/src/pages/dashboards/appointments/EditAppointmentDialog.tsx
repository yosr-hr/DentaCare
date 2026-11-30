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
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Patient } from "../../../services/patientService";
import type {
  Appointment,
  AppointmentDentist,
  AppointmentStatus,
  TreatmentOption,
  UpdateAppointment,
} from "../../../services/appointmentService";

interface EditAppointmentDialogProps {
  open: boolean;
  appointment: Appointment | null;
  patients: Patient[];
  dentists: AppointmentDentist[];
  treatments: TreatmentOption[];
  onClose: () => void;
  onSubmit: (appointment: UpdateAppointment) => Promise<void>;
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

const toDateValue = (value: string) => {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const toTimeValue = (value: string) => {
  const date = new Date(value);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const combineDateAndTime = (date: string, time: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const value = new Date(year, month - 1, day, hours, minutes);
  return Number.isNaN(value.getTime()) ? null : value;
};

const emptyForm: FormState = {
  patient: null,
  dentist: null,
  treatmentIds: [],
  date: "",
  time: "",
  duration: "60",
  status: "SCHEDULED",
  notes: "",
};

export default function EditAppointmentDialog({
  open,
  appointment,
  patients,
  dentists,
  treatments,
  onClose,
  onSubmit,
}: EditAppointmentDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appointment) return;

    // Populate the controlled fields whenever a different appointment is selected.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      patient: patients.find((patient) => patient.id === appointment.patient_id) || null,
      dentist: dentists.find((dentist) => dentist.id === appointment.dentist_id) || appointment.dentist,
      treatmentIds: appointment.treatments.map((treatment) => treatment.treatment_id),
      date: toDateValue(appointment.start_time),
      time: toTimeValue(appointment.start_time),
      duration: String(appointment.duration_minutes),
      status: appointment.status,
      notes: appointment.notes || "",
    });
    setError(null);
  }, [appointment, dentists, patients]);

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

    const start = combineDateAndTime(form.date, form.time);
    if (!start) {
      setError("Please enter a valid appointment date and time.");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update appointment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="md">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontWeight: 800,
            color: "#101A35",
          }}
        >
          Edit Appointment
          <IconButton onClick={onClose} disabled={loading} aria-label="Close edit appointment dialog">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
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
              slotProps={{ inputLabel: { shrink: true } }}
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
              <InputLabel id="edit-appointment-status-label">Status</InputLabel>
              <Select
                labelId="edit-appointment-status-label"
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

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose} disabled={loading} sx={{ textTransform: "none" }}>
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
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
