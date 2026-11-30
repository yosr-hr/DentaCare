import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";

import type { Appointment, AppointmentStatus } from "../../../services/appointmentService";
import type { Patient } from "../../../services/patientService";

interface DentistPatientDetailsDialogProps {
  open: boolean;
  patient: Patient | null;
  appointments: Appointment[];
  onClose: () => void;
}

const formatDate = (value: string | null) => {
  if (!value) return "Not provided";
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatDateTime = (value: string) => new Date(value).toLocaleString(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const statusLabels: Record<AppointmentStatus, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

const DetailItem = ({ label, value }: { label: string; value: string | null }) => (
  <Box>
    <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>{label}</Typography>
    <Typography sx={{ mt: 0.5, color: "#101A35", fontSize: 14, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {value || "Not provided"}
    </Typography>
  </Box>
);

export default function DentistPatientDetailsDialog({
  open,
  patient,
  appointments,
  onClose,
}: DentistPatientDetailsDialogProps) {
  const patientAppointments = patient
    ? appointments
        .filter((appointment) => appointment.patient_id === patient.id)
        .sort((first, second) => new Date(second.start_time).getTime() - new Date(first.start_time).getTime())
    : [];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {patient && (
        <>
          <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#101A35", fontWeight: 800 }}>
            Patient Details
            <IconButton onClick={onClose} aria-label="Close patient details"><CloseRoundedIcon /></IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ maxHeight: "70vh" }}>
            <Typography variant="h6" sx={{ color: "#101A35", fontWeight: 800 }}>
              {patient.first_name} {patient.last_name}
            </Typography>
            <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 13 }}>Patient ID: #{patient.id}</Typography>

            <Divider sx={{ my: 2 }} />
            <Typography sx={{ mb: 1.5, color: "#0F766E", fontSize: 13, fontWeight: 800 }}>Personal Information</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <DetailItem label="First name" value={patient.first_name} />
              <DetailItem label="Last name" value={patient.last_name} />
              <DetailItem label="Date of birth" value={formatDate(patient.date_of_birth)} />
              <DetailItem label="Phone" value={patient.phone} />
              <DetailItem label="Email" value={patient.email} />
              <DetailItem label="Address" value={patient.address} />
            </Box>

            <Divider sx={{ my: 2 }} />
            <Typography sx={{ mb: 1.5, color: "#0F766E", fontSize: 13, fontWeight: 800 }}>Medical Information</Typography>
            <DetailItem label="Medical notes" value={patient.medical_notes} />

            <Divider sx={{ my: 2 }} />
            <Typography sx={{ mb: 1.5, color: "#0F766E", fontSize: 13, fontWeight: 800 }}>Appointment History</Typography>
            {patientAppointments.length === 0 ? (
              <Typography sx={{ color: "#64748B", fontSize: 13 }}>No appointment history is available for this patient.</Typography>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                {patientAppointments.map((appointment) => (
                  <Box key={appointment.id} sx={{ p: 1.5, border: "1px solid #E1E7EF", borderRadius: "10px", backgroundColor: "#F8FAFC" }}>
                    <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                      <Typography sx={{ color: "#101A35", fontSize: 13, fontWeight: 700 }}>
                        {formatDateTime(appointment.start_time)}
                      </Typography>
                      <Typography sx={{ color: "#475569", fontSize: 12 }}>
                        {statusLabels[appointment.status]}
                      </Typography>
                    </Box>
                    <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 12 }}>
                      Duration: {appointment.duration_minutes} min
                    </Typography>
                    {appointment.notes && (
                      <Typography sx={{ mt: 1, color: "#475569", fontSize: 12, whiteSpace: "pre-wrap" }}>
                        Notes: {appointment.notes}
                      </Typography>
                    )}
                    {appointment.treatments.length > 0 && (
                      <Typography sx={{ mt: 1, color: "#475569", fontSize: 12 }}>
                        Appointment treatment selections: {appointment.treatments.map((treatment) => treatment.name).join(", ")}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={onClose} sx={{ color: "#0D9488", textTransform: "none" }}>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
