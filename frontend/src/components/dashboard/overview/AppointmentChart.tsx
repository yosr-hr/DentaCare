import { Box, Paper, Typography } from "@mui/material";
import type { AdminOverview } from "../../../services/adminService";

interface AppointmentChartProps {
  statuses: AdminOverview["appointment_statuses"];
  loading: boolean;
}

const statusDetails = [
  { status: "SCHEDULED", label: "Scheduled", color: "#F59E0B" },
  { status: "CONFIRMED", label: "Confirmed", color: "#2563EB" },
  { status: "COMPLETED", label: "Completed", color: "#0D9488" },
  { status: "CANCELLED", label: "Cancelled", color: "#EF4444" },
  { status: "NO_SHOW", label: "No-show", color: "#9333EA" },
];

export default function AppointmentChart({ statuses, loading }: AppointmentChartProps) {
  const data = statusDetails.map((detail) => ({
    ...detail,
    count: statuses.find((item) => item.status === detail.status)?.count ?? 0,
  }));
  const total = data.reduce((sum, status) => sum + status.count, 0);
  const gradientStops = data.reduce(
    (result, status) => {
      const start = result.offset;
      const end = start + (total === 0 ? 0 : (status.count / total) * 100);
      return {
        offset: end,
        stops: [...result.stops, `${status.color} ${start}% ${end}%`],
      };
    },
    { offset: 0, stops: [] as string[] },
  ).stops.join(", ");

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        border: "1px solid #E1E7EF",
        borderRadius: "14px",
        height: "100%",
      }}
    >
      <Typography sx={{ fontWeight: 700, color: "#101A35", fontSize: 15 }}>
        Appointment Status
      </Typography>

      <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 0.5 }}>
        All-time appointment statuses
      </Typography>

      {loading ? (
        <Typography sx={{ py: 9, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
          Loading appointment data...
        </Typography>
      ) : total === 0 ? (
        <Typography sx={{ py: 9, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
          No appointments recorded yet.
        </Typography>
      ) : (
      <>
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          py: 3,
        }}
      >
        <Box
          sx={{
            width: 165,
            height: 165,
            borderRadius: "50%",
            background: `conic-gradient(${gradientStops})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Box
            sx={{
              width: 112,
              height: 112,
              borderRadius: "50%",
              backgroundColor: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Typography sx={{ fontSize: 26, fontWeight: 800, color: "#101A35" }}>
              {total}
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#94A3B8" }}>
              Total
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        {data.map((status) => (
          <Box
            key={status.label}
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <Box
              sx={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                backgroundColor: status.color,
              }}
            />

            <Typography sx={{ flex: 1, color: "#64748B", fontSize: 12 }}>
              {status.label}
            </Typography>

            <Typography sx={{ color: "#101A35", fontSize: 12, fontWeight: 700 }}>
              {status.count}
            </Typography>

            <Typography sx={{ color: "#94A3B8", fontSize: 11, width: 38, textAlign: "right" }}>
              {Math.round((status.count / total) * 100)}%
            </Typography>
          </Box>
        ))}
      </Box>
      </>
      )}
    </Paper>
  );
}
