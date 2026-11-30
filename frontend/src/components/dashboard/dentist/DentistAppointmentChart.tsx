import { Box, Paper, Typography } from "@mui/material";
import type { Appointment } from "../../../services/appointmentService";

interface DentistAppointmentChartProps {
  appointments: Appointment[];
}

const statuses = [
  { key: "COMPLETED", label: "Completed", color: "#0D9488" },
  { key: "CONFIRMED", label: "Confirmed", color: "#2563EB" },
  { key: "SCHEDULED", label: "Scheduled", color: "#F59E0B" },
  { key: "CANCELLED", label: "Cancelled", color: "#EF4444" },
  { key: "NO_SHOW", label: "No Show", color: "#94A3B8" },
] as const;

export default function DentistAppointmentChart({ appointments }: DentistAppointmentChartProps) {
  const counts = statuses.map((status) => ({
    ...status,
    count: appointments.filter((appointment) => appointment.status === status.key).length,
  }));
  const total = appointments.length;
  const gradient = counts.map(({ count, color }, index) => {
    const start = counts.slice(0, index).reduce((sum, item) => sum + (total === 0 ? 0 : (item.count / total) * 100), 0);
    const end = start + (total === 0 ? 0 : (count / total) * 100);
    return `${color} ${start}% ${end}%`;
  }).join(", ");

  return (
    <Paper elevation={0} sx={{ height: "100%", p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
      <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>Appointment Status</Typography>
      <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 11 }}>Your appointment distribution</Typography>

      {total === 0 ? (
        <Box sx={{ minHeight: 220, display: "grid", placeItems: "center", textAlign: "center" }}>
          <Typography sx={{ color: "#64748B", fontSize: 13 }}>No appointment data available.</Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <Box sx={{ width: 165, height: 165, borderRadius: "50%", background: `conic-gradient(${gradient})`, display: "grid", placeItems: "center" }}>
              <Box sx={{ width: 112, height: 112, borderRadius: "50%", backgroundColor: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                <Typography sx={{ color: "#101A35", fontSize: 26, fontWeight: 800 }}>{total}</Typography>
                <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>Total</Typography>
              </Box>
            </Box>
          </Box>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            {counts.map(({ key, label, color, count }) => (
              <Box key={key} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box sx={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: color }} />
                <Typography sx={{ flex: 1, color: "#64748B", fontSize: 12 }}>{label}</Typography>
                <Typography sx={{ color: "#101A35", fontSize: 12, fontWeight: 700 }}>{count}</Typography>
                <Typography sx={{ width: 38, color: "#94A3B8", fontSize: 11, textAlign: "right" }}>{Math.round((count / total) * 100)}%</Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </Paper>
  );
}
