import { useEffect, useState } from "react";

import {
  Alert,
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
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Appointment, AppointmentStatus } from "../../../services/appointmentService";

interface AppointmentStatusDialogProps {
  open: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  onSubmit: (status: AppointmentStatus) => Promise<void>;
}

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

export default function AppointmentStatusDialog({
  open,
  appointment,
  onClose,
  onSubmit,
}: AppointmentStatusDialogProps) {
  const [status, setStatus] = useState<AppointmentStatus>("SCHEDULED");
  const [confirmingCancellation, setConfirmingCancellation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appointment) return;
    // Initialize the dialog from the selected appointment.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(appointment.status);
    setConfirmingCancellation(false);
    setError(null);
  }, [appointment]);

  const handleClose = () => {
    if (loading) return;
    setConfirmingCancellation(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (status === "CANCELLED" && !confirmingCancellation) {
      setConfirmingCancellation(true);
      return;
    }

    try {
      setLoading(true);
      await onSubmit(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update appointment status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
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
            Update Appointment Status
            <IconButton onClick={handleClose} disabled={loading} aria-label="Close status dialog">
              <CloseRoundedIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Typography sx={{ color: "#64748B", fontSize: 13, mb: 2 }}>
              {appointment.patient.first_name} {appointment.patient.last_name}
            </Typography>

            {confirmingCancellation ? (
              <Alert severity="warning">
                Cancelling this appointment will make it unavailable for scheduling. Are you sure you want to continue?
              </Alert>
            ) : (
              <FormControl fullWidth>
                <InputLabel id="appointment-status-dialog-label">Status</InputLabel>
                <Select
                  labelId="appointment-status-dialog-label"
                  label="Status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value as AppointmentStatus);
                    setConfirmingCancellation(false);
                  }}
                >
                  {statuses.map((option) => (
                    <MenuItem key={option} value={option}>
                      {statusLabels[option]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button onClick={confirmingCancellation ? () => setConfirmingCancellation(false) : handleClose} disabled={loading} sx={{ textTransform: "none" }}>
              {confirmingCancellation ? "Back" : "Cancel"}
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={loading}
              sx={{
                backgroundColor: status === "CANCELLED" ? "#DC2626" : "#0D9488",
                textTransform: "none",
                borderRadius: "9px",
                "&:hover": { backgroundColor: status === "CANCELLED" ? "#B91C1C" : "#0F766E" },
              }}
            >
              {loading ? "Saving..." : confirmingCancellation ? "Confirm Cancellation" : "Save Status"}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
