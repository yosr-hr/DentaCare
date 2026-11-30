import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  getAdminReports,
  type AdminReports,
  type CountByStatus,
  type DateValue,
} from "../../services/adminService";

const localDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const defaultRange = () => {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 29);
  return { from: localDate(from), to: localDate(to) };
};

const formatAmount = (value: number) =>
  value.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDay = (date: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${date}T00:00:00`));

const statusNames: Record<string, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
  PENDING: "Pending",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

const statusColors: Record<string, string> = {
  SCHEDULED: "#F59E0B",
  CONFIRMED: "#2563EB",
  COMPLETED: "#0D9488",
  CANCELLED: "#EF4444",
  NO_SHOW: "#9333EA",
  PENDING: "#F59E0B",
  FAILED: "#EF4444",
  REFUNDED: "#64748B",
};

interface TrendPanelProps {
  title: string;
  description: string;
  data: DateValue[];
  loading: boolean;
  color: string;
  amount?: boolean;
}

function TrendPanel({ title, description, data, loading, color, amount = false }: TrendPanelProps) {
  const values = data.map((item) => Number(item.value));
  const total = values.reduce((sum, value) => sum + value, 0);
  const maximum = Math.max(...values, 0);
  const points = values.map((value, index) => {
    const x = values.length < 2 ? 40 : 40 + (580 * index) / (values.length - 1);
    const y = maximum === 0 ? 190 : 190 - (value / maximum) * 150;
    return [x, y] as const;
  });
  const path = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const labelIndexes = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];

  return (
    <Paper elevation={0} sx={{ p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px", minWidth: 0 }}>
      <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 0.5 }}>{description}</Typography>
      {loading ? (
        <Box sx={{ minHeight: 230, display: "grid", placeItems: "center" }}>
          <CircularProgress size={26} sx={{ color: "#0D9488" }} />
        </Box>
      ) : total === 0 ? (
        <Typography sx={{ py: 9, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
          No records in the selected date range.
        </Typography>
      ) : (
        <>
          <Typography sx={{ mt: 1.5, color: "#101A35", fontSize: 22, fontWeight: 800 }}>
            {amount ? formatAmount(total) : total.toLocaleString("en")}
          </Typography>
          {amount && <Typography sx={{ color: "#94A3B8", fontSize: 10 }}>Currency is not recorded in the payment schema.</Typography>}
          <Box sx={{ mt: 1, width: "100%", overflow: "hidden" }}>
            <svg viewBox="0 0 640 220" width="100%" role="img" aria-label={`${title} over the selected date range`} preserveAspectRatio="none">
              {[40, 90, 140, 190].map((y) => (
                <line key={y} x1="35" y1={y} x2="620" y2={y} stroke="#E8EEF3" strokeDasharray="4 5" />
              ))}
              <path d={`${path} L 620 190 L 40 190 Z`} fill={color} fillOpacity="0.10" />
              <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {points.length <= 31 && points.map(([x, y], index) => (
                <circle key={data[index].date} cx={x} cy={y} r="3.5" fill="#FFFFFF" stroke={color} strokeWidth="2" />
              ))}
            </svg>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", px: 0.5 }}>
            {labelIndexes.map((index) => (
              <Typography key={data[index]?.date ?? index} sx={{ color: "#94A3B8", fontSize: 10 }}>
                {data[index] ? formatDay(data[index].date) : ""}
              </Typography>
            ))}
          </Box>
        </>
      )}
    </Paper>
  );
}

interface StatusPanelProps {
  title: string;
  statuses: CountByStatus[];
  loading: boolean;
}

function StatusPanel({ title, statuses, loading }: StatusPanelProps) {
  const total = statuses.reduce((sum, item) => sum + item.count, 0);
  const maximum = Math.max(...statuses.map((item) => item.count), 0);

  return (
    <Paper elevation={0} sx={{ p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
      <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>{title}</Typography>
      {loading ? (
        <Box sx={{ minHeight: 190, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#0D9488" }} /></Box>
      ) : total === 0 ? (
        <Typography sx={{ py: 8, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>No records in the selected date range.</Typography>
      ) : (
        <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.7 }}>
          {statuses.map((item) => (
            <Box key={item.status}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
                <Typography sx={{ color: "#475569", fontSize: 12 }}>{statusNames[item.status] ?? item.status}</Typography>
                <Typography sx={{ color: "#101A35", fontSize: 12, fontWeight: 700 }}>
                  {item.count.toLocaleString("en")} ({Math.round((item.count / total) * 100)}%)
                </Typography>
              </Box>
              <Box sx={{ height: 7, borderRadius: 99, backgroundColor: "#F1F5F9", overflow: "hidden" }}>
                <Box sx={{ width: `${maximum === 0 ? 0 : (item.count / maximum) * 100}%`, height: "100%", backgroundColor: statusColors[item.status] ?? "#0D9488", borderRadius: 99 }} />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  );
}

export default function Reports() {
  const { getAccessToken } = useAuth();
  const [range, setRange] = useState(defaultRange);
  const [draftRange, setDraftRange] = useState(range);
  const [reports, setReports] = useState<AdminReports | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      setReports(await getAdminReports(token, range.from, range.to));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, range]);

  useEffect(() => {
    // This effect intentionally initiates a server-data request for the view.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadReports();
  }, [loadReports]);

  const applyRange = () => {
    if (!draftRange.from || !draftRange.to) {
      setRangeError("Choose both a start and end date.");
      return;
    }
    if (draftRange.from > draftRange.to) {
      setRangeError("Start date must be on or before end date.");
      return;
    }
    const days = (Date.parse(`${draftRange.to}T00:00:00Z`) - Date.parse(`${draftRange.from}T00:00:00Z`)) / 86_400_000 + 1;
    if (days > 366) {
      setRangeError("Report date ranges cannot exceed 366 days.");
      return;
    }
    setRangeError(null);
    setLoading(true);
    setRange(draftRange);
  };

  const totals = useMemo(() => ({
    newPatients: reports?.patient_registrations.reduce((sum, item) => sum + Number(item.value), 0) ?? 0,
    appointments: reports?.appointments_over_time.reduce((sum, item) => sum + Number(item.value), 0) ?? 0,
    collected: reports?.revenue_over_time.reduce((sum, item) => sum + Number(item.value), 0) ?? 0,
  }), [reports]);

  const treatments = reports?.performed_treatments;

  return (
    <DashboardLayout title="Reports">
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box>
          <Typography variant="h5" sx={{ color: "#101A35", fontWeight: 800 }}>Reports</Typography>
          <Typography sx={{ mt: 0.5, color: "#64748B", fontSize: 14 }}>
            Trends and summaries calculated from persisted clinic records.
          </Typography>
        </Box>

        <Paper elevation={0} sx={{ p: 2, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
          <Box sx={{ display: "flex", alignItems: { xs: "stretch", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}>
            <TextField
              type="date"
              size="small"
              label="From"
              value={draftRange.from}
              onChange={(event) => setDraftRange((previous) => ({ ...previous, from: event.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              size="small"
              label="To"
              value={draftRange.to}
              onChange={(event) => setDraftRange((previous) => ({ ...previous, to: event.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button variant="contained" onClick={applyRange} disabled={loading} sx={{ textTransform: "none", backgroundColor: "#0D9488", "&:hover": { backgroundColor: "#0F766E" } }}>
              Apply date range
            </Button>
            {loading && <CircularProgress size={22} sx={{ alignSelf: "center", color: "#0D9488" }} />}
          </Box>
          {rangeError && <Alert severity="warning" sx={{ mt: 1.5 }}>{rangeError}</Alert>}
        </Paper>

        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
        {treatments && !treatments.available && <Alert severity="warning">{treatments.message}</Alert>}

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
          {[
            ["New Patients", totals.newPatients.toLocaleString("en")],
            ["Appointments", totals.appointments.toLocaleString("en")],
            ["Collected Amount", formatAmount(totals.collected)],
          ].map(([label, value]) => (
            <Paper key={label} elevation={0} sx={{ p: 2, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
              <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>{label}</Typography>
              <Typography sx={{ mt: 1, color: "#101A35", fontSize: 24, fontWeight: 800 }}>
                {loading || !reports ? "—" : value}
              </Typography>
              {label === "Collected Amount" && <Typography sx={{ color: "#94A3B8", fontSize: 10 }}>Completed payments; currency is not stored in the payment schema.</Typography>}
            </Paper>
          ))}
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
          <TrendPanel title="Patient Registrations" description="New records by registration date" data={reports?.patient_registrations ?? []} loading={loading || !reports} color="#0D9488" />
          <TrendPanel title="Appointments Over Time" description="Appointment counts by scheduled start date" data={reports?.appointments_over_time ?? []} loading={loading || !reports} color="#2563EB" />
          <StatusPanel title="Appointments by Status" statuses={reports?.appointment_statuses ?? []} loading={loading || !reports} />
          <StatusPanel title="Payment Status Distribution" statuses={reports?.payment_statuses ?? []} loading={loading || !reports} />
          <TrendPanel title="Collected Payments Over Time" description="Completed payment records by payment date" data={reports?.revenue_over_time ?? []} loading={loading || !reports} color="#D97706" amount />
          <Paper elevation={0} sx={{ p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
            <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>Most Frequently Performed Treatments</Typography>
            <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 0.5 }}>Counts from patient treatment history, not planned appointment selections</Typography>
            {loading || !reports ? (
              <Box sx={{ minHeight: 190, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#0D9488" }} /></Box>
            ) : !treatments?.available ? (
              <Typography sx={{ py: 5, color: "#B45309", fontSize: 13 }}>
                Performed-treatment data is currently unavailable.
              </Typography>
            ) : treatments.treatments.length === 0 ? (
              <Typography sx={{ py: 5, color: "#94A3B8", fontSize: 13 }}>No performed treatments in this date range.</Typography>
            ) : (
              <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.7 }}>
                {treatments.treatments.map((treatment) => (
                  <Box key={treatment.treatment_name}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
                      <Typography sx={{ color: "#475569", fontSize: 12 }}>{treatment.treatment_name}</Typography>
                      <Typography sx={{ color: "#101A35", fontSize: 12, fontWeight: 700 }}>
                        {treatment.quantity.toLocaleString("en")} performed
                      </Typography>
                    </Box>
                    <Box sx={{ height: 7, borderRadius: 99, backgroundColor: "#F1F5F9", overflow: "hidden" }}>
                      <Box sx={{ width: `${Math.min(100, (treatment.quantity / Math.max(...treatments.treatments.map((item) => item.quantity))) * 100)}%`, height: "100%", backgroundColor: "#9333EA", borderRadius: 99 }} />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Box>
      </Box>
    </DashboardLayout>
  );
}
