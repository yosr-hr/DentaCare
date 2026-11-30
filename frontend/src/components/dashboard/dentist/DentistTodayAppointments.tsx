import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { Box, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import type { Appointment } from "../../../services/appointmentService";

interface DentistTodayAppointmentsProps {
  appointments: Appointment[];
  onView: (appointment: Appointment) => void;
}

const statusStyles: Record<string, { background: string; color: string }> = {
  SCHEDULED: { background: "#FEF3C7", color: "#92400E" },
  CONFIRMED: { background: "#DBEAFE", color: "#1D4ED8" },
  COMPLETED: { background: "#DCFCE7", color: "#166534" },
  CANCELLED: { background: "#FEE2E2", color: "#991B1B" },
  NO_SHOW: { background: "#F1F5F9", color: "#475569" },
};

const statusLabels: Record<string, string> = { SCHEDULED: "Scheduled", CONFIRMED: "Confirmed", COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No Show" };
const formatDateKey = (value: string | Date) => { const date = new Date(value); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const formatTime = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export default function DentistTodayAppointments({ appointments, onView }: DentistTodayAppointmentsProps) {
  const today = formatDateKey(new Date());
  const todayAppointments = appointments.filter((appointment) => formatDateKey(appointment.start_time) === today).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  return (
    <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
      <Box sx={{ p: 2.5 }}>
        <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>Today&apos;s Appointments</Typography>
        <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 11 }}>Your schedule for today</Typography>
      </Box>
      {todayAppointments.length === 0 ? <Box sx={{ px: 2.5, pb: 2.5 }}><Typography sx={{ color: "#64748B", fontSize: 13 }}>No appointments scheduled for today.</Typography></Box> : (
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 520 }}>
            <TableHead><TableRow sx={{ backgroundColor: "#F8FAFC" }}>{["Time", "Patient", "Treatment", "Status", ""].map((heading) => <TableCell key={heading} sx={{ color: "#94A3B8", fontSize: 11, fontWeight: 700, borderBottom: "1px solid #E1E7EF" }}>{heading}</TableCell>)}</TableRow></TableHead>
            <TableBody>{todayAppointments.map((appointment) => { const style = statusStyles[appointment.status]; return <TableRow key={appointment.id} hover><TableCell sx={{ color: "#101A35", fontSize: 13, whiteSpace: "nowrap" }}>{formatTime(appointment.start_time)}</TableCell><TableCell sx={{ color: "#101A35", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>{appointment.patient.first_name} {appointment.patient.last_name}</TableCell><TableCell sx={{ color: "#64748B", fontSize: 13 }}>{appointment.treatments.length ? appointment.treatments.map((treatment) => treatment.name).join(", ") : "No treatment"}</TableCell><TableCell><Box component="span" sx={{ display: "inline-flex", px: 1, py: 0.5, borderRadius: "999px", backgroundColor: style.background, color: style.color, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{statusLabels[appointment.status]}</Box></TableCell><TableCell><IconButton size="small" onClick={() => onView(appointment)} aria-label="View appointment details" sx={{ color: "#0D9488" }}><VisibilityRoundedIcon fontSize="small" /></IconButton></TableCell></TableRow>; })}</TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}
