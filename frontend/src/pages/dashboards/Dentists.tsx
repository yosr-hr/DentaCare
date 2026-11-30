import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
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
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import WorkHistoryRoundedIcon from "@mui/icons-material/WorkHistoryRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import AddDentistDialog from "./dentists/AddDentistDialog";
import DentistDetailsDialog from "./dentists/DentistDetailsDialog";
import EditDentistDialog from "./dentists/EditDentistDialog";
import DeactivateDentistDialog from "./dentists/DeactivateDentistDialog";
import DeleteDentistDialog from "./dentists/DeleteDentistDialog";
import {
  createDentist,
  deleteDentist,
  getDentists,
  updateDentist,
  updateDentistStatus,
  type Dentist,
  type NewDentist,
  type UpdateDentist,
  type CreateDentistResponse,
} from "../../services/dentistService";

const formatAppointmentCount = (count: number) =>
  `${count} appointment${count === 1 ? "" : "s"}`;

export default function Dentists() {
  const { getAccessToken, roles } = useAuth();

  const [dentists, setDentists] = useState<Dentist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] = useState<Dentist | null>(null);
  const [editingDentist, setEditingDentist] = useState<Dentist | null>(null);
  const [statusDentist, setStatusDentist] = useState<Dentist | null>(null);
  const [deletingDentist, setDeletingDentist] = useState<Dentist | null>(null);
  const [search, setSearch] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");

  const loadDentists = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAccessToken();
      setDentists(await getDentists(token));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to retrieve dentists."
      );
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  const handleCreateDentist = async (dentistData: NewDentist) => {
    const token = await getAccessToken();
    const result: CreateDentistResponse = await createDentist(token, dentistData);
    setAddDialogOpen(false);
    setSuccess(
      result.invitationSent
        ? "Dentist created. Verification and password setup instructions were sent by email."
        : "Dentist created, but the invitation email could not be sent."
    );
    setRefreshKey((previous) => previous + 1);
  };

  const handleUpdateDentist = async (dentistData: UpdateDentist) => {
    if (!editingDentist) return;

    const token = await getAccessToken();
    await updateDentist(token, editingDentist.id, dentistData);
    setEditingDentist(null);
    setSuccess("Dentist updated successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  const handleUpdateDentistStatus = async (isActive: boolean) => {
    if (!statusDentist) return;

    const token = await getAccessToken();
    await updateDentistStatus(token, statusDentist.id, isActive);
    setStatusDentist(null);
    setSuccess(`Dentist ${isActive ? "activated" : "deactivated"} successfully.`);
    setRefreshKey((previous) => previous + 1);
  };

  const handleDeleteDentist = async () => {
    if (!deletingDentist) return;

    const token = await getAccessToken();
    await deleteDentist(token, deletingDentist.id);
    setDeletingDentist(null);
    setSuccess("Dentist deleted successfully.");
    setRefreshKey((previous) => previous + 1);
  };

  useEffect(() => {
    // Loading remote dentist data is the purpose of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDentists();
  }, [loadDentists, refreshKey]);

  const specialties = useMemo(
    () => Array.from(
      new Set(
        dentists
          .map((dentist) => dentist.specialty)
          .filter((specialty): specialty is string => Boolean(specialty))
      )
    ).sort(),
    [dentists]
  );

  const filteredDentists = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return dentists.filter((dentist) => {
      const fullName = `${dentist.first_name} ${dentist.last_name}`.toLowerCase();
      const matchesSearch = !normalizedSearch ||
        fullName.includes(normalizedSearch) ||
        dentist.email.toLowerCase().includes(normalizedSearch);
      const matchesSpecialty = specialtyFilter === "all" || dentist.specialty === specialtyFilter;

      return matchesSearch && matchesSpecialty;
    });
  }, [dentists, search, specialtyFilter]);

  const statistics = useMemo(() => ({
    total: dentists.length,
    active: dentists.filter((dentist) => dentist.is_active).length,
    appointments: dentists.reduce((total, dentist) => total + dentist.appointment_count, 0),
    upcoming: dentists.reduce((total, dentist) => total + dentist.upcoming_appointment_count, 0),
  }), [dentists]);

  const statisticCards = [
    {
      label: "Total Dentists",
      value: statistics.total,
      icon: GroupsRoundedIcon,
      background: "#E6F5F3",
      color: "#0D9488",
    },
    {
      label: "Active Dentists",
      value: statistics.active,
      icon: WorkHistoryRoundedIcon,
      background: "#DCFCE7",
      color: "#16A34A",
    },
    {
      label: "Assigned Appointments",
      value: statistics.appointments,
      icon: CalendarMonthRoundedIcon,
      background: "#DBEAFE",
      color: "#2563EB",
    },
    {
      label: "Upcoming Appointments",
      value: statistics.upcoming,
      icon: CalendarMonthRoundedIcon,
      background: "#FEF3C7",
      color: "#B45309",
    },
  ];

  return (
    <DashboardLayout title="Dentists">
      <Box>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: "#101A35" }}>
              Dentists
            </Typography>
            <Typography sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}>
              Manage and view your clinic&apos;s dental professionals.
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {roles.includes("ADMIN") && (
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                onClick={() => {
                  setSuccess(null);
                  setAddDialogOpen(true);
                }}
                sx={{
                  backgroundColor: "#0D9488",
                  textTransform: "none",
                  borderRadius: "9px",
                  "&:hover": { backgroundColor: "#0F766E" },
                }}
              >
                Add Dentist
              </Button>
            )}
            <Button
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => setRefreshKey((previous) => previous + 1)}
              disabled={loading}
              sx={{ textTransform: "none", borderColor: "#CBD5E1", color: "#475569", borderRadius: "9px" }}
            >
              Refresh
            </Button>
          </Box>
        </Box>

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
            gap: 2,
            mb: 3,
          }}
        >
          {statisticCards.map(({ label, value, icon: Icon, background, color }) => (
            <Paper
              key={label}
              elevation={0}
              sx={{
                p: 2.25,
                border: "1px solid #E1E7EF",
                borderRadius: "14px",
                display: "flex",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: "12px",
                  backgroundColor: background,
                  color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon />
              </Box>
              <Box>
                <Typography sx={{ color: "#64748B", fontSize: 12 }}>
                  {label}
                </Typography>
                <Typography sx={{ color: "#101A35", fontSize: 23, fontWeight: 800 }}>
                  {value}
                </Typography>
              </Box>
            </Paper>
          ))}
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: "1px solid #E1E7EF",
            borderRadius: "14px",
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" },
            gap: 1.5,
          }}
        >
          <TextField
            size="small"
            placeholder="Search by dentist name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: <SearchRoundedIcon sx={{ color: "#94A3B8", mr: 1 }} />,
              },
            }}
          />

          <FormControl size="small">
            <InputLabel id="dentist-specialty-filter-label">Specialization</InputLabel>
            <Select
              labelId="dentist-specialty-filter-label"
              value={specialtyFilter}
              label="Specialization"
              onChange={(event) => setSpecialtyFilter(event.target.value)}
            >
              <MenuItem value="all">All specializations</MenuItem>
              {specialties.map((specialty) => (
                <MenuItem key={specialty} value={specialty}>
                  {specialty}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Paper>

        <TableContainer
          component={Paper}
          elevation={0}
          sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflowX: "auto" }}
        >
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Dentist", "Email", "Phone", "Specialization", "Appointments", "Status", "Actions"].map((heading) => (
                  <TableCell key={heading} sx={{ color: "#64748B", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} sx={{ color: "#0D9488" }} />
                    <Typography sx={{ mt: 1, color: "#64748B", fontSize: 13 }}>
                      Loading dentists...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredDentists.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <GroupsRoundedIcon sx={{ fontSize: 38, color: "#CBD5E1", mb: 1 }} />
                    <Typography sx={{ color: "#475569", fontWeight: 600 }}>
                      No dentists found
                    </Typography>
                    <Typography sx={{ color: "#94A3B8", fontSize: 13, mt: 0.5 }}>
                      Try changing your search or specialization filter.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredDentists.map((dentist) => (
                  <TableRow key={dentist.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600, color: "#101A35", fontSize: 13 }}>
                        Dr. {dentist.first_name} {dentist.last_name}
                      </Typography>
                      <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>
                        Dentist ID: #{dentist.id}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {dentist.email}
                    </TableCell>
                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {dentist.phone || "—"}
                    </TableCell>
                    <TableCell sx={{ color: "#475569", fontSize: 13 }}>
                      {dentist.specialty || "—"}
                    </TableCell>
                    <TableCell sx={{ color: "#475569", fontSize: 13, whiteSpace: "nowrap" }}>
                      {formatAppointmentCount(dentist.appointment_count)}
                    </TableCell>
                    <TableCell>
                      <Box
                        component="span"
                        sx={{
                          display: "inline-flex",
                          px: 1.25,
                          py: 0.5,
                          borderRadius: "999px",
                          backgroundColor: dentist.is_active ? "#DCFCE7" : "#F1F5F9",
                          color: dentist.is_active ? "#166534" : "#475569",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {dentist.is_active ? "Active" : "Inactive"}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        onClick={() => setSelectedDentist(dentist)}
                        sx={{ color: "#0D9488" }}
                        aria-label="View dentist details"
                      >
                        <VisibilityRoundedIcon />
                      </IconButton>
                      {roles.includes("ADMIN") && (
                        <>
                          <IconButton
                            onClick={() => setEditingDentist(dentist)}
                            sx={{ color: "#64748B" }}
                            aria-label="Edit dentist"
                          >
                            <EditRoundedIcon />
                          </IconButton>
                          <IconButton
                            onClick={() => setStatusDentist(dentist)}
                            sx={{ color: dentist.is_active ? "#DC2626" : "#0D9488" }}
                            aria-label={dentist.is_active ? "Deactivate dentist" : "Activate dentist"}
                          >
                            {dentist.is_active ? <BlockRoundedIcon /> : <CheckCircleRoundedIcon />}
                          </IconButton>
                          <IconButton
                            onClick={() => setDeletingDentist(dentist)}
                            sx={{ color: "#DC2626" }}
                            aria-label="Delete dentist"
                          >
                            <DeleteRoundedIcon />
                          </IconButton>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Typography sx={{ color: "#94A3B8", fontSize: 12, mt: 1.5 }}>
          Showing {filteredDentists.length} of {dentists.length} dentists
        </Typography>
      </Box>

      <AddDentistDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onSubmit={handleCreateDentist}
      />

      <DentistDetailsDialog
        open={Boolean(selectedDentist)}
        dentist={selectedDentist}
        onClose={() => setSelectedDentist(null)}
      />

      <EditDentistDialog
        open={Boolean(editingDentist)}
        dentist={editingDentist}
        onClose={() => setEditingDentist(null)}
        onSubmit={handleUpdateDentist}
      />

      <DeactivateDentistDialog
        open={Boolean(statusDentist)}
        dentist={statusDentist}
        onClose={() => setStatusDentist(null)}
        onSubmit={handleUpdateDentistStatus}
      />

      <DeleteDentistDialog
        open={Boolean(deletingDentist)}
        dentist={deletingDentist}
        onClose={() => setDeletingDentist(null)}
        onSubmit={handleDeleteDentist}
      />
    </DashboardLayout>
  );
}
