
import { useEffect, useState } from "react";

import {
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Box,
    IconButton,
} from "@mui/material";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import type { Patient, NewPatient } from "../../../services/patientService";

const getLocalDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

interface EditPatientDialogProps {
    open: boolean;
    patient: Patient | null;
    onClose: () => void;
    onSubmit: (patientData: NewPatient) => Promise<void>;
}

export default function EditPatientDialog({
    open,
    patient,
    onClose,
    onSubmit,
}: EditPatientDialogProps) {
    const [formData, setFormData] = useState<NewPatient>({
        first_name: "",
        last_name: "",
        date_of_birth: null,
        phone: "",
        email: null,
        address: null,
        medical_notes: null,
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fill the form with the selected patient's information
    useEffect(() => {
        if (patient) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setFormData({
                first_name: patient.first_name,
                last_name: patient.last_name,
                date_of_birth: patient.date_of_birth
                    ? patient.date_of_birth.slice(0, 10)
                    : null,
                phone: patient.phone,
                email: patient.email,
                address: patient.address,
                medical_notes: patient.medical_notes,
            });
            setError(null);
        }
    }, [patient]);

    const handleChange = (field: keyof NewPatient, value: string) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));
    };
    const handleSubmit = async () => {
        if (
            !formData.first_name.trim() ||
            !formData.last_name.trim() ||
            !formData.phone?.trim()
        ) {
            setError("First name, last name, and phone are required.");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            await onSubmit({
                ...formData,
                first_name: formData.first_name.trim(),
                last_name: formData.last_name.trim(),
                phone: formData.phone.trim(),
                email: formData.email?.trim() || null,
                address: formData.address?.trim() || null,
                date_of_birth: formData.date_of_birth || null,
                medical_notes: formData.medical_notes?.trim() || null,
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to update patient.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 800,
                    color: "#101A35",
                }}
            >
                Edit Patient

                <IconButton onClick={onClose}>
                    <CloseRoundedIcon />
                </IconButton>
            </DialogTitle>

            <DialogContent dividers>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                    <TextField
                        label="First Name"
                        required
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 100 } }}
                        value={formData.first_name}
                        onChange={(e) => handleChange("first_name", e.target.value)}
                    />

                    <TextField
                        label="Last Name"
                        required
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 100 } }}
                        value={formData.last_name}
                        onChange={(e) => handleChange("last_name", e.target.value)}
                    />

                    <TextField
                        label="Phone"
                        required
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 30 } }}
                        value={formData.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                    />

                    <TextField
                        label="Email"
                        type="email"
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 255 } }}
                        value={formData.email || ""}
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
                        value={formData.date_of_birth || ""}
                        onChange={(e) => handleChange("date_of_birth", e.target.value)}
                    />

                    <TextField
                        label="Address"
                        fullWidth
                        value={formData.address || ""}
                        onChange={(e) => handleChange("address", e.target.value)}
                    />

                    <TextField
                        label="Medical Notes"
                        fullWidth
                        multiline
                        rows={3}
                        value={formData.medical_notes || ""}
                        onChange={(e) => handleChange("medical_notes", e.target.value)}
                    />
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose} disabled={saving} sx={{ textTransform: "none" }}>
                    Cancel
                </Button>

                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={saving}
                    sx={{
                        backgroundColor: "#0D9488",
                        textTransform: "none",
                        "&:hover": { backgroundColor: "#0F766E" },
                    }}
                >
                    {saving ? "Saving..." : "Save Changes"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
