import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import HealingRoundedIcon from "@mui/icons-material/HealingRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  createTreatment,
  getTreatments,
  updateTreatment,
  updateTreatmentStatus,
  type TreatmentCatalogItem,
  type TreatmentDetailsInput,
} from "../../services/treatmentService";

type StatusFilter = "all" | "active" | "inactive";

interface TreatmentFormState {
  name: string;
  description: string;
  default_price: string;
  duration_minutes: string;
  is_active: boolean;
}

const emptyForm = (): TreatmentFormState => ({
  name: "",
  description: "",
  default_price: "0",
  duration_minutes: "",
  is_active: true,
});

const formatPrice = (value: number | string) => Number(value).toFixed(2);

export default function Treatments() {
  const { getAccessToken } = useAuth();
  const [treatments, setTreatments] = useState<TreatmentCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentCatalogItem | null>(null);
  const [form, setForm] = useState<TreatmentFormState>(emptyForm);
  const [statusTarget, setStatusTarget] = useState<TreatmentCatalogItem | null>(null);

  const loadTreatments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      setTreatments(await getTreatments(token));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the treatment catalog.");
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    // Loading catalog data is the purpose of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTreatments();
  }, [loadTreatments, refreshKey]);

  const filteredTreatments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return treatments.filter((treatment) => {
      const matchesSearch = !normalizedSearch ||
        treatment.name.toLowerCase().includes(normalizedSearch) ||
        (treatment.description ?? "").toLowerCase().includes(normalizedSearch);
      const matchesStatus = statusFilter === "all" ||
        treatment.is_active === (statusFilter === "active");
      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter, treatments]);

  const openCreateDialog = () => {
    setEditingTreatment(null);
    setForm(emptyForm());
    setError(null);
    setSuccess(null);
    setDialogOpen(true);
  };

  const openEditDialog = (treatment: TreatmentCatalogItem) => {
    setEditingTreatment(treatment);
    setForm({
      name: treatment.name,
      description: treatment.description ?? "",
      default_price: String(treatment.default_price),
      duration_minutes: treatment.duration_minutes === null ? "" : String(treatment.duration_minutes),
      is_active: treatment.is_active,
    });
    setError(null);
    setSuccess(null);
    setDialogOpen(true);
  };

  const closeFormDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setEditingTreatment(null);
    setForm(emptyForm());
  };

  const validateForm = (): TreatmentDetailsInput | null => {
    const name = form.name.trim();
    const defaultPrice = Number(form.default_price);
    const duration = form.duration_minutes.trim() === "" ? null : Number(form.duration_minutes);

    if (!name) {
      setError("Treatment name is required.");
      return null;
    }
    if (name.length > 150) {
      setError("Treatment name must be 150 characters or fewer.");
      return null;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(form.default_price.trim()) || !Number.isFinite(defaultPrice) || defaultPrice < 0 || defaultPrice >= 100_000_000) {
      setError("Enter a non-negative price with at most two decimal places.");
      return null;
    }
    if (duration !== null && (!Number.isInteger(duration) || duration <= 0)) {
      setError("Duration must be a positive whole number of minutes.");
      return null;
    }
    if (!editingTreatment && typeof form.is_active !== "boolean") {
      setError("Choose whether the new treatment is active.");
      return null;
    }

    return {
      name,
      description: form.description.trim() || null,
      default_price: defaultPrice,
      duration_minutes: duration,
      ...(!editingTreatment ? { is_active: form.is_active } : {}),
    };
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const input = validateForm();
    if (!input || saving) return;

    setSaving(true);
    try {
      const token = await getAccessToken();
      if (editingTreatment) {
        await updateTreatment(token, editingTreatment.id, {
          name: input.name,
          description: input.description,
          default_price: input.default_price,
          duration_minutes: input.duration_minutes,
        });
      } else {
        await createTreatment(token, input);
      }
      setDialogOpen(false);
      setEditingTreatment(null);
      setForm(emptyForm());
      setSuccess(editingTreatment ? "Treatment details updated." : "Treatment created and added to the catalog.");
      setRefreshKey((previous) => previous + 1);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save the treatment.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!statusTarget || statusSaving) return;
    setStatusSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const token = await getAccessToken();
      await updateTreatmentStatus(token, statusTarget.id, !statusTarget.is_active);
      setSuccess(`Treatment ${statusTarget.is_active ? "deactivated" : "activated"} successfully.`);
      setStatusTarget(null);
      setRefreshKey((previous) => previous + 1);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update treatment status.");
      setStatusTarget(null);
    } finally {
      setStatusSaving(false);
    }
  };

  return (
    <DashboardLayout title="Treatments">
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 2 }}>
          <Box>
            <Typography variant="h5" sx={{ color: "#101A35", fontWeight: 800 }}>Treatment Catalog</Typography>
            <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 14 }}>
              Manage active and inactive treatments available to the clinic.
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => setRefreshKey((previous) => previous + 1)}
              disabled={loading}
              sx={{ textTransform: "none", borderColor: "#CBD5E1", color: "#475569", borderRadius: "9px" }}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={openCreateDialog}
              sx={{ textTransform: "none", backgroundColor: "#0D9488", borderRadius: "9px", "&:hover": { backgroundColor: "#0F766E" } }}
            >
              Add Treatment
            </Button>
          </Box>
        </Box>

        {success && <Alert severity="success" onClose={() => setSuccess(null)}>{success}</Alert>}
        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

        <Paper elevation={0} sx={{ p: 2, border: "1px solid #E1E7EF", borderRadius: "14px", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" }, gap: 1.5 }}>
          <TextField
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search treatment name or description..."
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon sx={{ color: "#94A3B8" }} /></InputAdornment> } }}
          />
          <FormControl size="small">
            <InputLabel id="treatment-status-filter-label">Status</InputLabel>
            <Select
              labelId="treatment-status-filter-label"
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            >
              <MenuItem value="all">All treatments</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </Select>
          </FormControl>
        </Paper>

        <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflowX: "auto" }}>
          <Table sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Treatment", "Default Price", "Duration", "Status", "Actions"].map((heading) => (
                  <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>{heading}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6 }}><CircularProgress size={26} sx={{ color: "#0D9488" }} /><Typography sx={{ mt: 1, color: "#64748B", fontSize: 13 }}>Loading treatment catalog...</Typography></TableCell></TableRow>
              ) : error && treatments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                    <Typography sx={{ color: "#475569", fontWeight: 600 }}>Treatment catalog is unavailable.</Typography>
                    <Button onClick={() => setRefreshKey((previous) => previous + 1)} sx={{ mt: 0.5, textTransform: "none", color: "#0D9488" }}>
                      Try again
                    </Button>
                  </TableCell>
                </TableRow>
              ) : filteredTreatments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <HealingRoundedIcon sx={{ mb: 1, fontSize: 38, color: "#CBD5E1" }} />
                    <Typography sx={{ color: "#475569", fontWeight: 600 }}>
                      {treatments.length === 0 ? "No treatments in the catalog" : "No treatments match your filters"}
                    </Typography>
                    <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 13 }}>
                      {treatments.length === 0
                        ? "Add a treatment to make it available in appointment and patient-treatment workflows."
                        : "Try a different search or status filter."}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredTreatments.map((treatment) => (
                  <TableRow key={treatment.id} hover>
                    <TableCell sx={{ minWidth: 220 }}>
                      <Typography sx={{ color: "#101A35", fontSize: 13, fontWeight: 700 }}>{treatment.name}</Typography>
                      {treatment.description && <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 12, whiteSpace: "pre-wrap" }}>{treatment.description}</Typography>}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{formatPrice(treatment.default_price)}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{treatment.duration_minutes === null ? "Not specified" : `${treatment.duration_minutes} min`}</TableCell>
                    <TableCell>
                      <Box component="span" sx={{ px: 1, py: 0.5, borderRadius: "999px", backgroundColor: treatment.is_active ? "#DCFCE7" : "#F1F5F9", color: treatment.is_active ? "#166534" : "#475569", fontSize: 11, fontWeight: 700 }}>
                        {treatment.is_active ? "Active" : "Inactive"}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <IconButton aria-label={`Edit ${treatment.name}`} onClick={() => openEditDialog(treatment)} sx={{ color: "#0D9488" }}>
                        <EditRoundedIcon />
                      </IconButton>
                      <Button
                        size="small"
                        startIcon={treatment.is_active ? <CheckCircleRoundedIcon /> : <CheckCircleRoundedIcon />}
                        onClick={() => setStatusTarget(treatment)}
                        disabled={statusSaving}
                        sx={{ textTransform: "none", color: treatment.is_active ? "#B45309" : "#0D9488" }}
                      >
                        {treatment.is_active ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>
          Showing {filteredTreatments.length} of {treatments.length} treatments.
        </Typography>
      </Box>

      <Dialog open={dialogOpen} onClose={closeFormDialog} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={(event) => void handleSave(event)}>
          <DialogTitle sx={{ color: "#101A35", fontWeight: 800 }}>
            {editingTreatment ? "Edit Treatment" : "Add Treatment"}
          </DialogTitle>
          <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2, maxHeight: "70vh" }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Treatment name"
              required
              autoFocus
              value={form.name}
              onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
              slotProps={{ htmlInput: { maxLength: 150 } }}
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(event) => setForm((previous) => ({ ...previous, description: event.target.value }))}
              multiline
              minRows={2}
            />
            <TextField
              label="Default price"
              type="number"
              required
              value={form.default_price}
              onChange={(event) => setForm((previous) => ({ ...previous, default_price: event.target.value }))}
              slotProps={{ htmlInput: { min: 0, max: 99999999.99, step: 0.01 } }}
              helperText="Enter a non-negative amount with up to two decimal places."
            />
            <TextField
              label="Duration in minutes (optional)"
              type="number"
              value={form.duration_minutes}
              onChange={(event) => setForm((previous) => ({ ...previous, duration_minutes: event.target.value }))}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
            />
            {!editingTreatment && (
              <FormControl>
                <InputLabel id="new-treatment-status-label">Initial status</InputLabel>
                <Select
                  labelId="new-treatment-status-label"
                  label="Initial status"
                  value={form.is_active ? "active" : "inactive"}
                  onChange={(event) => setForm((previous) => ({ ...previous, is_active: event.target.value === "active" }))}
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </Select>
              </FormControl>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={closeFormDialog} disabled={saving}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving} sx={{ textTransform: "none", backgroundColor: "#0D9488", "&:hover": { backgroundColor: "#0F766E" } }}>
              {saving ? <CircularProgress size={18} color="inherit" /> : editingTreatment ? "Save Changes" : "Create Treatment"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(statusTarget)} onClose={() => !statusSaving && setStatusTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "#101A35", fontWeight: 800 }}>
          {statusTarget?.is_active ? "Deactivate Treatment?" : "Activate Treatment?"}
        </DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ color: "#475569", fontSize: 14 }}>
            {statusTarget?.is_active
              ? `${statusTarget.name} will no longer be offered for new appointments or performed-treatment entries. Existing records will remain.`
              : `${statusTarget?.name} will become available in appointment and patient-treatment selectors.`}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setStatusTarget(null)} disabled={statusSaving}>Cancel</Button>
          <Button
            variant="contained"
            color={statusTarget?.is_active ? "warning" : "primary"}
            onClick={() => void handleStatusChange()}
            disabled={statusSaving}
          >
            {statusSaving ? <CircularProgress size={18} color="inherit" /> : statusTarget?.is_active ? "Deactivate" : "Activate"}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
