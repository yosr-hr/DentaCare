import { Box, Button, Typography } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import { NavLink } from "react-router-dom";

export default function WelcomeHeader() {
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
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
        <Typography
          sx={{
            color: "#101A35",
            fontSize: { xs: 22, md: 26 },
            fontWeight: 800,
          }}
        >
          Welcome back, Administrator!
        </Typography>

        <Typography sx={{ color: "#64748B", mt: 0.7, fontSize: 13 }}>
          Here's what's happening at your clinic today.
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1.5 }}>
          <CalendarTodayRoundedIcon
            sx={{ color: "#0D9488", fontSize: 16 }}
          />
          <Typography sx={{ color: "#64748B", fontSize: 12 }}>
            {today}
          </Typography>
        </Box>
      </Box>

      <Button
        component={NavLink}
        to="/admin/appointments"
        variant="contained"
        startIcon={<AddRoundedIcon />}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          fontSize: 13,
          borderRadius: "10px",
          px: 2.5,
          py: 1.2,
          boxShadow: "none",
          backgroundColor: "#0D9488",
          "&:hover": {
            backgroundColor: "#0F766E",
            boxShadow: "none",
          },
        }}
      >
        New Appointment
      </Button>
    </Box>
  );
}
