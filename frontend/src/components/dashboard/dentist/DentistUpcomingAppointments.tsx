import { useMemo } from "react";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { Box, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import type { Appointment } from "../../../services/appointmentService";

interface DentistUpcomingAppointmentsProps {
  appointments: Appointment[];
  onView: (appointment: Appointment) => void;
}

const statusStyles: Record<string, { background: string; color: string }> = { SCHEDULED: { background: "#FEF3C7", color: "#92400E" }, CONFIRMED: { background: "#DBEAFE", color: "#1D4ED8" }, COMPLETED: { background: "#DCFCE7", color: "#166534" } };
const statusLabels: Record<string, string> = { SCHEDULED: "Scheduled", CONFIRMED: "Confirmed", COMPLETED: "Completed" };
const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const formatTime = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export default function DentistUpcomingAppointments({ appointments, onView }: DentistUpcomingAppointmentsProps) {
  const now = useMemo(() => new Date().getTime(), []);
  const upcomingAppointments = appointments.filter((appointment) => appointment.start_time && new Date(appointment.start_time).getTime() >= now && appointment.status !== "CANCELLED" && appointment.status !== "NO_SHOW").sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  return (
    <Paper elevation={0} sx={{ border: "1px solid #E1E7EF", borderRadius: "14px", overflow: "hidden" }}>
      <Box sx={{ p: 2.5 }}><Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>Upcoming Appointments</Typography><Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 11 }}>Your next scheduled appointments</Typography></Box>
      {upcomingAppointments.length === 0 ? <Box sx={{ px: 2.5, pb: 2.5 }}><Typography sx={{ color: "#64748B", fontSize: 13 }}>No upcoming appointments found.</Typography></Box> : <TableContainer sx={{ overflowX: "auto" }}><Table sx={{ minWidth: 560 }}><TableHead><TableRow sx={{ backgroundColor: "#F8FAFC" }}>{["Date", "Time", "Patient", "Status", ""].map((heading) => <TableCell key={heading} sx={{ color: "#94A3B8", fontSize: 11, fontWeight: 700, borderBottom: "1px solid #E1E7EF" }}>{heading}</TableCell>)}</TableRow></TableHead><TableBody>{upcomingAppointments.map((appointment) => { const style = statusStyles[appointment.status]; return <TableRow key={appointment.id} hover><TableCell sx={{ color: "#101A35", fontSize: 13, whiteSpace: "nowrap" }}>{formatDate(appointment.start_time)}</TableCell><TableCell sx={{ color: "#64748B", fontSize: 13, whiteSpace: "nowrap" }}>{formatTime(appointment.start_time)}</TableCell><TableCell sx={{ color: "#101A35", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>{appointment.patient.first_name} {appointment.patient.last_name}</TableCell><TableCell><Box component="span" sx={{ display: "inline-flex", px: 1, py: 0.5, borderRadius: "999px", backgroundColor: style.background, color: style.color, fontSize: 11, fontWeight: 700 }}>{statusLabels[appointment.status]}</Box></TableCell><TableCell><IconButton size="small" onClick={() => onView(appointment)} aria-label="View appointment details" sx={{ color: "#0D9488" }}><VisibilityRoundedIcon fontSize="small" /></IconButton></TableCell></TableRow>; })}</TableBody></Table></TableContainer>}
    </Paper>
  );
}
