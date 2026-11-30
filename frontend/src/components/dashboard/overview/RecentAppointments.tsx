import {
  Avatar,
  Box,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { NavLink } from "react-router-dom";
import type { AdminOverview } from "../../../services/adminService";

interface RecentAppointmentsProps {
  appointments: AdminOverview["recent_appointments"];
  loading: boolean;
}

const statusStyles: Record<string, { background: string; color: string }> = {
  COMPLETED: { background: "#E8F7EF", color: "#15803D" },
  SCHEDULED: { background: "#FFF7E6", color: "#B7791F" },
  CONFIRMED: { background: "#EFF6FF", color: "#2563EB" },
  CANCELLED: { background: "#FDECEC", color: "#DC2626" },
  NO_SHOW: { background: "#F5F0FF", color: "#7E22CE" },
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function RecentAppointments({ appointments, loading }: RecentAppointmentsProps) {
  return (
    <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
      <Box sx={{ p: 2.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
        <Box>
          <Typography sx={{ fontWeight: 700, color: "#101A35", fontSize: 15 }}>
            Recent Appointments
          </Typography>
          <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 0.5 }}>
            Latest appointments in your clinic
          </Typography>
        </Box>
        <Typography
          component={NavLink}
          to="/admin/appointments"
          sx={{ color: "#0D9488", fontSize: 12, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}
        >
          View all
        </Typography>
      </Box>

      <TableContainer sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 620 }}>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
              {["Patient", "Dentist", "Date & Time", "Status"].map((heading) => (
                <TableCell key={heading} sx={{ color: "#94A3B8", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
                  {heading}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: "#94A3B8" }}>Loading appointments...</TableCell></TableRow>
            ) : appointments.length === 0 ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: "#94A3B8" }}>No appointments recorded yet.</TableCell></TableRow>
            ) : appointments.map((appointment) => {
              const initials = appointment.patient_name
                .split(/\s+/)
                .map((part) => part[0] ?? "")
                .slice(0, 2)
                .join("")
                .toUpperCase();
              const style = statusStyles[appointment.status] ?? { background: "#F1F5F9", color: "#475569" };

              return (
                <TableRow key={appointment.id} hover>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                      <Avatar sx={{ width: 32, height: 32, fontSize: 11, fontWeight: 700, backgroundColor: "#E6F5F3", color: "#0D9488" }}>
                        {initials}
                      </Avatar>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#101A35" }}>
                        {appointment.patient_name}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, color: "#64748B", whiteSpace: "nowrap" }}>
                    {appointment.dentist_name}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, color: "#101A35", whiteSpace: "nowrap" }}>
                    {formatDate(appointment.start_time)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={appointment.status.replace("_", " ")}
                      size="small"
                      sx={{ backgroundColor: style.background, color: style.color, fontWeight: 700, fontSize: 10, height: 25 }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
