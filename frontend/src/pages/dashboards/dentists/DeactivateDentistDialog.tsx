import { useState } from "react";

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Dentist } from "../../../services/dentistService";

interface DeactivateDentistDialogProps {
  open: boolean;
  dentist: Dentist | null;
  onClose: () => void;
  onSubmit: (isActive: boolean) => Promise<void>;
}

export default function DeactivateDentistDialog({
  open,
  dentist,
  onClose,
  onSubmit,
}: DeactivateDentistDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!dentist) return null;

  const willDeactivate = dentist.is_active;

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await onSubmit(!willDeactivate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update dentist status.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontWeight: 800,
          color: "#101A35",
        }}
      >
        {willDeactivate ? "Deactivate Dentist" : "Activate Dentist"}
        <IconButton onClick={handleClose} disabled={loading} aria-label="Close dentist status dialog">
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Typography sx={{ color: "#101A35", fontWeight: 700, mb: 1 }}>
          Dr. {dentist.first_name} {dentist.last_name}
        </Typography>

        {willDeactivate ? (
          <Alert severity="warning">
            This will mark the dentist inactive and remove them from future appointment selection. Existing appointments and payments will be preserved.
          </Alert>
        ) : (
          <Alert severity="info">
            This will make the dentist active and available for future appointment selection.
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={handleClose} disabled={loading} sx={{ textTransform: "none" }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
          sx={{
            backgroundColor: willDeactivate ? "#DC2626" : "#0D9488",
            textTransform: "none",
            borderRadius: "9px",
            "&:hover": { backgroundColor: willDeactivate ? "#B91C1C" : "#0F766E" },
          }}
        >
          {loading ? "Saving..." : willDeactivate ? "Confirm Deactivation" : "Activate Dentist"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
