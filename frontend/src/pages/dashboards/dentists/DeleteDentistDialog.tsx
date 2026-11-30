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

interface DeleteDentistDialogProps {
  open: boolean;
  dentist: Dentist | null;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export default function DeleteDentistDialog({
  open,
  dentist,
  onClose,
  onSubmit,
}: DeleteDentistDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!dentist) return null;

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await onSubmit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete dentist.");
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
        Delete Dentist
        <IconButton onClick={handleClose} disabled={loading} aria-label="Close delete dentist dialog">
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Typography sx={{ color: "#101A35", fontWeight: 700, mb: 1 }}>
          Dr. {dentist.first_name} {dentist.last_name}
        </Typography>
        <Alert severity="warning">
          This permanently deletes the dentist account and database record. The deletion is blocked if appointments are still associated with this dentist.
        </Alert>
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
            backgroundColor: "#DC2626",
            textTransform: "none",
            borderRadius: "9px",
            "&:hover": { backgroundColor: "#B91C1C" },
          }}
        >
          {loading ? "Deleting..." : "Delete Dentist"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
