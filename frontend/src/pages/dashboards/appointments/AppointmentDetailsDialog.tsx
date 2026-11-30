import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Appointment, AppointmentStatus } from "../../../services/appointmentService";

interface AppointmentDetailsDialogProps {
  open: boolean;
  appointment: Appointment | null;
  onClose: () => void;
}

const statusLabels: Record<AppointmentStatus, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

const statusColors: Record<AppointmentStatus, "warning" | "info" | "success" | "error" | "default"> = {
  SCHEDULED: "warning",
  CONFIRMED: "info",
  COMPLETED: "success",
  CANCELLED: "error",
  NO_SHOW: "default",
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} minutes`;
  if (remainingMinutes === 0) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${hours} hour${hours === 1 ? "" : "s"} ${remainingMinutes} minutes`;
};

export default function AppointmentDetailsDialog({
  open,
  appointment,
  onClose,
}: AppointmentDetailsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {appointment && (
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
            Appointment Details
            <IconButton onClick={onClose} aria-label="Close appointment details">
              <CloseRoundedIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, alignItems: "flex-start" }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: "#101A35" }}>
                  {appointment.patient.first_name} {appointment.patient.last_name}
                </Typography>
                <Typography sx={{ color: "#64748B", fontSize: 13, mt: 0.5 }}>
                  Appointment ID: #{appointment.id}
                </Typography>
              </Box>
              <Chip
                label={statusLabels[appointment.status]}
                color={statusColors[appointment.status]}
                size="small"
                sx={{ fontWeight: 700 }}
              />
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 2,
              }}
            >
              {[
                ["Patient phone", appointment.patient.phone],
                ["Patient email", appointment.patient.email],
                ["Dentist", `Dr. ${appointment.dentist.first_name} ${appointment.dentist.last_name}`],
                ["Specialty", appointment.dentist.specialty],
                ["Date and time", formatDateTime(appointment.start_time)],
                ["Duration", formatDuration(appointment.duration_minutes)],
              ].map(([label, value]) => (
                <Box key={label}>
                  <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>
                    {label}
                  </Typography>
                  <Typography sx={{ color: "#101A35", mt: 0.5, fontSize: 14 }}>
                    {value || "Not provided"}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box sx={{ mb: 2 }}>
              <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600, mb: 0.75 }}>
                Treatments
              </Typography>
              {appointment.treatments.length > 0 ? (
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {appointment.treatments.map((treatment) => (
                    <Chip
                      key={treatment.id}
                      label={`${treatment.name}${treatment.quantity > 1 ? ` ×${treatment.quantity}` : ""}`}
                      sx={{ backgroundColor: "#E6F5F3", color: "#0F766E", fontWeight: 600 }}
                    />
                  ))}
                </Box>
              ) : (
                <Typography sx={{ color: "#101A35", fontSize: 14 }}>No treatments assigned</Typography>
              )}
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>
                Notes
              </Typography>
              <Typography sx={{ color: "#101A35", mt: 0.5, whiteSpace: "pre-wrap", fontSize: 14 }}>
                {appointment.notes || "No notes provided"}
              </Typography>
            </Box>

            <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>
              Created {formatDateTime(appointment.created_at)}
            </Typography>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button onClick={onClose} sx={{ textTransform: "none" }}>
              Close
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
