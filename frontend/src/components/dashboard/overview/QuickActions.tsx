import { Box, Paper, Typography } from "@mui/material";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { NavLink } from "react-router-dom";

const actions = [
  {
    label: "Add Patient",
    description: "Register a new patient",
    path: "/admin/patients",
    icon: <PersonAddAlt1RoundedIcon />,
    color: "#0D9488",
    background: "#E6F5F3",
  },
  {
    label: "New Appointment",
    description: "Schedule a visit",
    path: "/admin/appointments",
    icon: <EventAvailableRoundedIcon />,
    color: "#2563EB",
    background: "#EFF6FF",
  },
  {
    label: "Manage Dentists",
    description: "View clinic staff",
    path: "/admin/dentists",
    icon: <GroupsRoundedIcon />,
    color: "#9333EA",
    background: "#F5F0FF",
  },
  {
    label: "View Payments",
    description: "Review recorded payments",
    path: "/admin/billing",
    icon: <ReceiptLongRoundedIcon />,
    color: "#D97706",
    background: "#FFF7E6",
  },
];

export default function QuickActions() {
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
      <Typography sx={{ fontWeight: 700, color: "#101A35", fontSize: 15, mb: 2 }}>
        Quick Actions
      </Typography>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {actions.map((action) => (
          <Box
            key={action.label}
            component={NavLink}
            to={action.path}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              p: 1.2,
              borderRadius: "10px",
              textDecoration: "none",
              color: "inherit",
              transition: "background-color 0.2s",
              "&:hover": { backgroundColor: "#F8FAFC" },
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: "10px",
                backgroundColor: action.background,
                color: action.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {action.icon}
            </Box>

            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#101A35" }}>
                {action.label}
              </Typography>
              <Typography sx={{ fontSize: 10, color: "#94A3B8", mt: 0.3 }}>
                {action.description}
              </Typography>
            </Box>

            <ArrowForwardRoundedIcon sx={{ color: "#94A3B8", fontSize: 17 }} />
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
