import { useEffect, useState, type FormEvent } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";

import type { NewDentist } from "../../../services/dentistService";

interface AddDentistDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (dentist: NewDentist) => Promise<void>;
}

const initialForm: NewDentist = {
  first_name: "",
  last_name: "",
  email: "",
  phone: null,
  specialty: null,
};

export default function AddDentistDialog({
  open,
  onClose,
  onSubmit,
}: AddDentistDialogProps) {
  const [form, setForm] = useState<NewDentist>(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // Reset the form whenever the dialog is opened.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(initialForm);
    setError(null);
  }, [open]);

  const handleChange = (field: keyof NewDentist, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value || null,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const first_name = form.first_name.trim();
    const last_name = form.last_name.trim();
    const email = form.email.trim();

    if (!first_name || !last_name || !email) {
      setError("First name, last name, and email are required.");
      return;
    }

    try {
      setLoading(true);
      await onSubmit({
        first_name,
        last_name,
        email,
        phone: form.phone?.trim() || null,
        specialty: form.specialty?.trim() || null,
      });
      setForm(initialForm);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create dentist.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setForm(initialForm);
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, color: "#101A35" }}>
          Add New Dentist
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
            <TextField
              label="First Name"
              required
              fullWidth
              value={form.first_name}
              onChange={(event) => handleChange("first_name", event.target.value)}
            />

            <TextField
              label="Last Name"
              required
              fullWidth
              value={form.last_name}
              onChange={(event) => handleChange("last_name", event.target.value)}
            />

            <TextField
              label="Email"
              type="email"
              required
              fullWidth
              value={form.email}
              onChange={(event) => handleChange("email", event.target.value)}
            />

            <TextField
              label="Phone"
              fullWidth
              value={form.phone ?? ""}
              onChange={(event) => handleChange("phone", event.target.value)}
            />

            <TextField
              label="Specialization"
              fullWidth
              sx={{ gridColumn: { sm: "1 / -1" } }}
              value={form.specialty ?? ""}
              onChange={(event) => handleChange("specialty", event.target.value)}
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
            {loading ? "Saving..." : "Save Dentist"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
