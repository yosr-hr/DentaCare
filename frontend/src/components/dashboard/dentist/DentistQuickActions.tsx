import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { Box, Paper, Typography } from "@mui/material";
import { NavLink } from "react-router-dom";

export default function DentistQuickActions() {
  return (
    <Paper elevation={0} sx={{ height: "100%", p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px" }}>
      <Typography sx={{ color: "#101A35", fontSize: 15, fontWeight: 700 }}>Quick Actions</Typography>
      <Typography sx={{ mt: 0.5, color: "#94A3B8", fontSize: 11 }}>Access your dentist workspace</Typography>
      <Box
        component={NavLink}
        to="/dentist/appointments"
        sx={{
          mt: 2.5,
          p: 1.5,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          color: "#101A35",
          border: "1px solid #E1E7EF",
          borderRadius: "10px",
          textDecoration: "none",
          "&:hover": { borderColor: "#0D9488", backgroundColor: "#F1F8F7" },
        }}
      >
        <Box sx={{ width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: "10px", color: "#0D9488", backgroundColor: "#E6F5F3" }}>
          <CalendarMonthRoundedIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ color: "#101A35", fontSize: 13, fontWeight: 700 }}>View My Appointments</Typography>
          <Typography sx={{ color: "#64748B", fontSize: 11 }}>Review your schedule and appointment details</Typography>
        </Box>
        <ArrowForwardRoundedIcon sx={{ color: "#0D9488", fontSize: 19 }} />
      </Box>
    </Paper>
  );
}
