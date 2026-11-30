import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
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
  Pagination,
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
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  getAdminPayment,
  getAdminPayments,
  type AdminPayment,
  type AdminPaymentDetails,
  type PaymentFilters,
  type PaymentMethod,
  type PaymentStatus,
  type PaymentsResult,
} from "../../services/adminService";

const paymentStatuses: PaymentStatus[] = ["COMPLETED", "PENDING", "FAILED", "REFUNDED"];
const paymentMethods: PaymentMethod[] = ["CASH", "CARD", "BANK_TRANSFER", "OTHER"];
const statusColors: Record<PaymentStatus, { background: string; color: string }> = {
  COMPLETED: { background: "#E8F7EF", color: "#15803D" },
  PENDING: { background: "#FFF7E6", color: "#B7791F" },
  FAILED: { background: "#FDECEC", color: "#DC2626" },
  REFUNDED: { background: "#F1F5F9", color: "#475569" },
};

const formatAmount = (value: number | string | undefined) =>
  value === undefined
    ? "—"
    : Number(value).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

const readable = (value: string) =>
  value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const initialFilters: PaymentFilters = { page: 1, pageSize: 10 };

export default function Billing() {
  const { getAccessToken } = useAuth();
  const [filters, setFilters] = useState<PaymentFilters>(initialFilters);
  const [result, setResult] = useState<PaymentsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(null);
  const [paymentDetails, setPaymentDetails] = useState<AdminPaymentDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      setResult(await getAdminPayments(token, filters));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load payments.");
    } finally {
      setLoading(false);
    }
  }, [filters, getAccessToken]);

  useEffect(() => {
    // This effect intentionally initiates a server-data request for the view.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPayments();
  }, [loadPayments]);

  const openPaymentDetails = async (payment: AdminPayment) => {
    setSelectedPayment(payment);
    setPaymentDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    try {
      const token = await getAccessToken();
      setPaymentDetails(await getAdminPayment(token, payment.id));
    } catch (loadError) {
      setDetailsError(loadError instanceof Error ? loadError.message : "Unable to load payment details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const updateFilter = <K extends keyof PaymentFilters>(key: K, value: PaymentFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value, page: 1 }));
  };

  const closeDetails = () => {
    if (detailsLoading) return;
    setSelectedPayment(null);
    setPaymentDetails(null);
    setDetailsError(null);
  };

  const summary = result?.summary;
  const pageCount = Math.max(result?.pagination.page_count ?? 1, 1);
  const paymentForDialog = paymentDetails ?? selectedPayment;

  return (
    <DashboardLayout title="Billing & Payments">
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box>
          <Typography variant="h5" sx={{ color: "#101A35", fontWeight: 800 }}>Billing & Payments</Typography>
          <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 14 }}>
            Payment records persisted for clinic appointments.
          </Typography>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            variant="outlined"
            onClick={() => void loadPayments()}
            disabled={loading}
            sx={{ textTransform: "none", borderColor: "#CBD5E1", color: "#475569" }}
          >
            Refresh
          </Button>
        </Box>

        <Alert severity="info">
          This page is read-only: the current payment schema records amounts and statuses but does not define charge, settlement, or refund workflows. Currency is not stored in the payment records.
        </Alert>
        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
          {[
            { label: "Total Collected", value: formatAmount(summary?.total_collected), detail: "All-time completed payment records", icon: <PaymentsRoundedIcon />, color: "#0D9488", background: "#E6F5F3" },
            { label: "Completed Payments", value: summary?.completed_count?.toLocaleString("en") ?? "—", detail: "All-time count; status: completed", icon: <ReceiptLongRoundedIcon />, color: "#15803D", background: "#E8F7EF" },
            { label: "Pending Payments", value: summary?.pending_count?.toLocaleString("en") ?? "—", detail: "All-time count; status: pending", icon: <PendingActionsRoundedIcon />, color: "#B7791F", background: "#FFF7E6" },
          ].map((card) => (
            <Paper key={card.label} elevation={0} sx={{ p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Box>
                  <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>{card.label}</Typography>
                  <Typography sx={{ mt: 1.5, color: "#101A35", fontSize: 25, fontWeight: 800 }}>{card.value}</Typography>
                  <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 11 }}>{card.detail}</Typography>
                </Box>
                <Box sx={{ width: 40, height: 40, borderRadius: "10px", backgroundColor: card.background, color: card.color, display: "grid", placeItems: "center" }}>
                  {card.icon}
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>

        <Paper elevation={0} sx={{ p: 2, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", xl: "2fr repeat(5, minmax(120px, 1fr))" }, gap: 1.5, alignItems: "center" }}>
            <TextField
              size="small"
              value={filters.search ?? ""}
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Search patient, appointment or reference"
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon sx={{ color: "#94A3B8" }} /></InputAdornment> } }}
            />
            <TextField
              size="small"
              type="date"
              label="From"
              value={filters.from ?? ""}
              onChange={(event) => updateFilter("from", event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              size="small"
              type="date"
              label="To"
              value={filters.to ?? ""}
              onChange={(event) => updateFilter("to", event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <FormControl size="small">
              <InputLabel id="payment-status-filter-label">Status</InputLabel>
              <Select
                labelId="payment-status-filter-label"
                label="Status"
                value={filters.status ?? ""}
                onChange={(event) => updateFilter("status", event.target.value as PaymentStatus | "")}
              >
                <MenuItem value="">All statuses</MenuItem>
                {paymentStatuses.map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small">
              <InputLabel id="payment-method-filter-label">Method</InputLabel>
              <Select
                labelId="payment-method-filter-label"
                label="Method"
                value={filters.method ?? ""}
                onChange={(event) => updateFilter("method", event.target.value as PaymentMethod | "")}
              >
                <MenuItem value="">All methods</MenuItem>
                {paymentMethods.map((method) => <MenuItem key={method} value={method}>{readable(method)}</MenuItem>)}
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              onClick={() => setFilters(initialFilters)}
              sx={{ textTransform: "none", borderColor: "#CBD5E1", color: "#475569", minHeight: 40 }}
            >
              Clear filters
            </Button>
          </Box>
        </Paper>

        <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflowX: "auto" }}>
          <Table sx={{ minWidth: 850 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Patient", "Appointment", "Payment Date", "Amount", "Method", "Status", "Details"].map((heading) => (
                  <TableCell key={heading} sx={{ color: "#64748B", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>{heading}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress size={26} sx={{ color: "#0D9488" }} /><Typography sx={{ mt: 1, color: "#64748B", fontSize: 13 }}>Loading payment records...</Typography></TableCell></TableRow>
              ) : error && !result ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6, color: "#64748B" }}>Payments could not be loaded.</TableCell></TableRow>
              ) : result?.payments.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <Typography sx={{ color: "#475569", fontWeight: 600 }}>{result?.summary.total_count === 0 ? "No payment records yet" : "No payments match these filters"}</Typography>
                  <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 13 }}>Only persisted payment records are shown. Appointment prices are not counted as collected revenue.</Typography>
                </TableCell></TableRow>
              ) : result?.payments.map((payment) => (
                <TableRow key={payment.id} hover>
                  <TableCell sx={{ color: "#101A35", fontWeight: 600, fontSize: 13 }}>{payment.patient_name}</TableCell>
                  <TableCell sx={{ color: "#64748B", whiteSpace: "nowrap" }}>#{payment.appointment_id}</TableCell>
                  <TableCell sx={{ color: "#64748B", whiteSpace: "nowrap" }}>{formatDate(payment.payment_date)}</TableCell>
                  <TableCell sx={{ color: "#101A35", fontWeight: 700, whiteSpace: "nowrap" }}>{formatAmount(payment.amount)}</TableCell>
                  <TableCell sx={{ color: "#64748B" }}>{readable(payment.payment_method)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={readable(payment.status)}
                      sx={{ backgroundColor: statusColors[payment.status].background, color: statusColors[payment.status].color, fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton aria-label={`View payment ${payment.id}`} onClick={() => void openPaymentDetails(payment)} sx={{ color: "#0D9488" }}>
                      <VisibilityRoundedIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
          <Typography sx={{ color: "#64748B", fontSize: 12 }}>
            {result ? `${result.pagination.total.toLocaleString("en")} payment record(s)` : ""}
          </Typography>
          <Pagination
            count={pageCount}
            page={filters.page}
            onChange={(_event, page) => setFilters((previous) => ({ ...previous, page }))}
            color="primary"
            disabled={loading || pageCount <= 1}
          />
        </Box>
      </Box>

      <Dialog open={Boolean(selectedPayment)} onClose={closeDetails} fullWidth maxWidth="sm">
        <DialogTitle sx={{ color: "#101A35", fontWeight: 800 }}>Payment Details</DialogTitle>
        <DialogContent dividers>
          {detailsLoading ? (
            <Box sx={{ py: 4, display: "grid", placeItems: "center" }}><CircularProgress size={28} /></Box>
          ) : detailsError ? (
            <Alert severity="error">{detailsError}</Alert>
          ) : paymentForDialog ? (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              {[
                ["Payment ID", `#${paymentForDialog.id}`],
                ["Amount", formatAmount(paymentForDialog.amount)],
                ["Patient", paymentForDialog.patient_name],
                ["Patient email", paymentDetails?.patient_email || "Not provided"],
                ["Appointment", `#${paymentForDialog.appointment_id}`],
                ["Appointment date", formatDate(paymentForDialog.appointment_start_time)],
                ["Dentist", paymentDetails?.dentist_name || "—"],
                ["Payment date", formatDate(paymentForDialog.payment_date)],
                ["Method", readable(paymentForDialog.payment_method)],
                ["Status", readable(paymentForDialog.status)],
                ["Reference", paymentForDialog.reference || "Not provided"],
                ["Appointment status", paymentDetails ? readable(paymentDetails.appointment_status) : "—"],
              ].map(([label, value]) => (
                <Box key={label}>
                  <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>{label}</Typography>
                  <Typography sx={{ mt: 0.3, color: "#101A35", fontSize: 13, fontWeight: 600 }}>{value}</Typography>
                </Box>
              ))}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeDetails} disabled={detailsLoading}>Close</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
