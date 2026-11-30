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

import type { Dentist } from "../../../services/dentistService";

interface DentistDetailsDialogProps {
  open: boolean;
  dentist: Dentist | null;
  onClose: () => void;
}

const appointmentStatusLabels: Record<string, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export default function DentistDetailsDialog({
  open,
  dentist,
  onClose,
}: DentistDetailsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      {dentist && (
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
            Dentist Details
            <IconButton onClick={onClose} aria-label="Close dentist details">
              <CloseRoundedIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, alignItems: "flex-start" }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: "#101A35" }}>
                  Dr. {dentist.first_name} {dentist.last_name}
                </Typography>
                <Typography sx={{ color: "#64748B", fontSize: 13, mt: 0.5 }}>
                  Dentist ID: #{dentist.id}
                </Typography>
              </Box>
              <Chip
                label={dentist.is_active ? "Active" : "Inactive"}
                sx={{
                  backgroundColor: dentist.is_active ? "#DCFCE7" : "#F1F5F9",
                  color: dentist.is_active ? "#166534" : "#475569",
                  fontWeight: 700,
                }}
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
                ["Email", dentist.email],
                ["Phone", dentist.phone],
                ["Specialization", dentist.specialty],
                ["Total appointments", String(dentist.appointment_count)],
                ["Upcoming appointments", String(dentist.upcoming_appointment_count)],
                ["Completed appointments", String(dentist.completed_appointment_count)],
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

            <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600, mb: 1 }}>
              Associated appointments
            </Typography>

            {dentist.appointments.length === 0 ? (
              <Typography sx={{ color: "#64748B", fontSize: 14 }}>
                No appointments found for this dentist.
              </Typography>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {dentist.appointments.map((appointment) => (
                  <Box
                    key={appointment.id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: { xs: "flex-start", sm: "center" },
                      flexDirection: { xs: "column", sm: "row" },
                      gap: 1,
                      p: 1.25,
                      border: "1px solid #E1E7EF",
                      borderRadius: "9px",
                    }}
                  >
                    <Box>
                      <Typography sx={{ color: "#101A35", fontSize: 13, fontWeight: 600 }}>
                        {appointment.patient_name}
                      </Typography>
                      <Typography sx={{ color: "#64748B", fontSize: 12 }}>
                        {formatDateTime(appointment.start_time)}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={appointmentStatusLabels[appointment.status] || appointment.status}
                      sx={{ backgroundColor: "#F1F5F9", color: "#475569", fontWeight: 600 }}
                    />
                  </Box>
                ))}
              </Box>
            )}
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
