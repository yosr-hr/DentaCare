
import { useState, type FormEvent } from "react";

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

import type { NewPatient } from "../../../services/patientService";

interface AddPatientDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (patient: NewPatient) => Promise<void>;
}

const initialForm: NewPatient = {
  first_name: "",
  last_name: "",
  date_of_birth: null,
  phone: "",
  email: null,
  address: null,
  medical_notes: null,
};

const getLocalDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function AddPatientDialog({
  open,
  onClose,
  onSubmit,
}: AddPatientDialogProps) {
  const [form, setForm] = useState<NewPatient>(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (field: keyof NewPatient, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value || null,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    try {
      setLoading(true);

      await onSubmit({
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        email: form.email?.trim() || null,
        address: form.address?.trim() || null,
        medical_notes: form.medical_notes?.trim() || null,
      });

      setForm(initialForm);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create patient."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setError(null);
    setForm(initialForm);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
    >
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, color: "#101A35" }}>
          Add New Patient
        </DialogTitle>

        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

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
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={form.first_name}
              onChange={(e) => handleChange("first_name", e.target.value)}
            />

            <TextField
              label="Last Name"
              required
              fullWidth
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={form.last_name}
              onChange={(e) => handleChange("last_name", e.target.value)}
            />

            <TextField
              label="Phone"
              required
              fullWidth
              slotProps={{ htmlInput: { maxLength: 30 } }}
              value={form.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
            />

            <TextField
              label="Email"
              type="email"
              fullWidth
              slotProps={{ htmlInput: { maxLength: 255 } }}
              value={form.email ?? ""}
              onChange={(e) => handleChange("email", e.target.value)}
            />

            <TextField
              label="Date of Birth"
              type="date"
              fullWidth
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { max: getLocalDate() },
              }}
              value={form.date_of_birth ?? ""}
              onChange={(e) => handleChange("date_of_birth", e.target.value)}
            />

            <TextField
              label="Address"
              fullWidth
              value={form.address ?? ""}
              onChange={(e) => handleChange("address", e.target.value)}
            />

            <TextField
              label="Medical Notes"
              fullWidth
              multiline
              minRows={3}
              sx={{ gridColumn: "1 / -1" }}
              value={form.medical_notes ?? ""}
              onChange={(e) => handleChange("medical_notes", e.target.value)}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={handleClose}
            disabled={loading}
            sx={{ color: "#64748B", textTransform: "none" }}
          >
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
            {loading ? "Saving..." : "Save Patient"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
