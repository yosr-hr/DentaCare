import { useEffect, useState, type FormEvent } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Dentist, UpdateDentist } from "../../../services/dentistService";

interface EditDentistDialogProps {
  open: boolean;
  dentist: Dentist | null;
  onClose: () => void;
  onSubmit: (dentist: UpdateDentist) => Promise<void>;
}

interface FormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialty: string;
}

const emptyForm: FormState = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  specialty: "",
};

export default function EditDentistDialog({
  open,
  dentist,
  onClose,
  onSubmit,
}: EditDentistDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dentist) return;

    // Populate the controlled fields whenever a different dentist is selected.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      first_name: dentist.first_name,
      last_name: dentist.last_name,
      email: dentist.email,
      phone: dentist.phone || "",
      specialty: dentist.specialty || "",
    });
    setError(null);
  }, [dentist]);

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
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
        phone: form.phone.trim() || null,
        specialty: form.specialty.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update dentist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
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
          Edit Dentist
          <IconButton onClick={onClose} disabled={loading} aria-label="Close edit dentist dialog">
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
            <TextField
              label="First Name"
              required
              value={form.first_name}
              onChange={(event) => handleChange("first_name", event.target.value)}
            />
            <TextField
              label="Last Name"
              required
              value={form.last_name}
              onChange={(event) => handleChange("last_name", event.target.value)}
            />
            <TextField
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(event) => handleChange("email", event.target.value)}
            />
            <TextField
              label="Phone"
              value={form.phone}
              onChange={(event) => handleChange("phone", event.target.value)}
            />
            <TextField
              label="Specialization"
              value={form.specialty}
              onChange={(event) => handleChange("specialty", event.target.value)}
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
