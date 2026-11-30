import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import { Box, Paper, Typography } from "@mui/material";
import type { Dentist } from "../../../services/dentistService";

interface DentistWelcomeHeaderProps {
  dentist: Dentist;
}

export default function DentistWelcomeHeader({ dentist }: DentistWelcomeHeaderProps) {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 3,
        p: { xs: 2.5, md: 3.5 },
        border: "1px solid #E1E7EF",
        borderRadius: "14px",
        background: "linear-gradient(135deg, #ECFEFB 0%, #FFFFFF 72%)",
      }}
    >
      <Typography variant="h4" sx={{ color: "#101A35", fontWeight: 700, fontSize: { xs: "1.75rem", md: "2rem" } }}>
        Welcome back, Dr. {dentist.first_name}!
      </Typography>
      <Typography sx={{ mt: 0.75, color: "#64748B" }}>
        Here is an overview of your appointments and patients.
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2, color: "#0D9488" }}>
        <CalendarTodayRoundedIcon sx={{ fontSize: 18 }} />
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {currentDate}
          {dentist.specialty ? ` • ${dentist.specialty}` : ""}
        </Typography>
      </Box>
    </Paper>
  );
}
