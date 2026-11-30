
import {
  Avatar,
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import HealingRoundedIcon from "@mui/icons-material/HealingRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import MedicalServicesRoundedIcon from "@mui/icons-material/MedicalServicesRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";

import { NavLink } from "react-router-dom";
import { useMediaQuery } from "@mui/material";
import { useAuth } from "../../context/AuthContext";

const SIDEBAR_WIDTH = 260;

const navigationItems = [
  {
    label: "Overview",
    path: "/admin/dashboard",
    icon: <DashboardRoundedIcon />,
  },
  {
    label: "Patients",
    path: "/admin/patients",
    icon: <PeopleAltRoundedIcon />,
  },
  {
    label: "Appointments",
    path: "/admin/appointments",
    icon: <CalendarMonthRoundedIcon />,
  },
  {
    label: "Dentists",
    path: "/admin/dentists",
    icon: <GroupsRoundedIcon />,
  },
  {
    label: "Treatments",
    path: "/admin/treatments",
    icon: <HealingRoundedIcon />,
  },
  {
    label: "Billing & Payments",
    path: "/admin/billing",
    icon: <PaymentsRoundedIcon />,
  },
  {
    label: "Reports",
    path: "/admin/reports",
    icon: <BarChartRoundedIcon />,
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const isMobile = useMediaQuery("(max-width: 900px)");
  const { username, logout, roles } = useAuth();
  const roleLabel = roles.includes("ADMIN")
    ? "Administrator"
    : roles.includes("DENTIST")
      ? "Dentist"
      : roles.includes("RECEPTIONIST")
        ? "Receptionist"
        : "User";
  const visibleNavigationItems = roles.includes("ADMIN")
    ? navigationItems
    : roles.includes("DENTIST")
      ? [
          { label: "Overview", path: "/dentist/dashboard", icon: <DashboardRoundedIcon /> },
          { label: "Patients", path: "/dentist/patients", icon: <PeopleAltRoundedIcon /> },
          { label: "My Appointments", path: "/dentist/appointments", icon: <CalendarMonthRoundedIcon /> },
          { label: "Patient Treatments", path: "/dentist/patient-treatments", icon: <HealingRoundedIcon /> },
        ]
      : roles.includes("RECEPTIONIST")
        ? [
            { label: "Overview", path: "/receptionist/dashboard", icon: <DashboardRoundedIcon /> },
            { label: "Patients", path: "/receptionist/patients", icon: <PeopleAltRoundedIcon /> },
            { label: "Appointments", path: "/receptionist/appointments", icon: <CalendarMonthRoundedIcon /> },
          ]
        : [];

  return (
    <Drawer
      variant={isMobile ? "temporary" : "permanent"}
      open={isMobile ? mobileOpen : true}
      onClose={onClose}
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: SIDEBAR_WIDTH,
          boxSizing: "border-box",
          borderRight: "1px solid #E1E7EF",
          backgroundColor: "#FFFFFF",
        },
      }}
    >
      <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        {/* Brand */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, py: 3 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: "12px",
              backgroundColor: "#0D9488",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MedicalServicesRoundedIcon />
          </Box>

          <Box>
            <Typography sx={{ fontWeight: 800, color: "#101A35", fontSize: 18 }}>
              DentaCare
            </Typography>
            <Typography
              sx={{
                color: "#94A3B8",
                fontSize: 9,
                letterSpacing: 1.5,
                fontWeight: 600,
              }}
            >
              CLINIC MANAGEMENT
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ borderColor: "#E1E7EF" }} />

        {/* Navigation */}
        <Box sx={{ px: 2, pt: 3 }}>
          <Typography
            sx={{
              px: 1.5,
              mb: 1.5,
              color: "#94A3B8",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: 1.2,
            }}
          >
            MAIN MENU
          </Typography>

          <List disablePadding>
            {visibleNavigationItems.map((item) => {
              return (
              <ListItemButton
                key={item.label}
                component={NavLink}
                to={item.path}
                end={item.path.endsWith("/dashboard")}
                onClick={onClose}
                sx={{
                  minHeight: 46,
                  px: 1.5,
                  mb: 0.5,
                  borderRadius: "10px",
                  color: "#64748B",
                  "& .MuiListItemIcon-root": {
                    minWidth: 38,
                    color: "inherit",
                  },
                  "& .MuiListItemText-primary": {
                    fontSize: 13,
                    fontWeight: 500,
                  },
                  "&.active": {
                    backgroundColor: "#E6F5F3",
                    color: "#0D9488",
                    "& .MuiListItemIcon-root": {
                      color: "#0D9488",
                    },
                    "& .MuiListItemText-primary": {
                      fontWeight: 700,
                    },
                  },
                  "&:hover": {
                    backgroundColor: "#F1F8F7",
                  },
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
              );
            })}
          </List>
        </Box>

        {/* Administrator account */}
        <Box sx={{ mt: "auto" }}>
          <Divider sx={{ borderColor: "#E1E7EF" }} />

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 2 }}>
            <Avatar
              sx={{
                width: 38,
                height: 38,
                backgroundColor: "#E6F5F3",
                color: "#0D9488",
                fontWeight: 700,
              }}
            >
              {username?.charAt(0).toUpperCase() || "A"}
            </Avatar>

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                noWrap
                sx={{ color: "#101A35", fontSize: 13, fontWeight: 700 }}
              >
                {username || roleLabel}
              </Typography>
              <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>
                {roleLabel}
              </Typography>
            </Box>

            <Box
              onClick={logout}
              role="button"
              aria-label="Log out"
              sx={{
                display: "flex",
                cursor: "pointer",
                color: "#94A3B8",
                "&:hover": { color: "#0D9488" },
              }}
            >
              <LogoutRoundedIcon fontSize="small" />
            </Box>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
}
