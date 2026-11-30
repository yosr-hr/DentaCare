import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  InputAdornment,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";

import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";

import { useAuth } from "../../context/AuthContext";

interface DashboardNavbarProps {
  title: string;
  onMenuClick: () => void;
}

export default function DashboardNavbar({
  title,
  onMenuClick,
}: DashboardNavbarProps) {
  const { username, roles } = useAuth();
  const roleLabel = roles.includes("ADMIN")
    ? "Administrator"
    : roles.includes("DENTIST")
      ? "Dentist"
      : roles.includes("RECEPTIONIST")
        ? "Receptionist"
        : "User";

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: "#FFFFFF",
        color: "#101A35",
        borderBottom: "1px solid #E1E7EF",
      }}
    >
      <Toolbar
        sx={{
          minHeight: "72px !important",
          px: { xs: 2, md: 4 },
          display: "flex",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        {/* Page title and mobile menu */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <IconButton
            onClick={onMenuClick}
            sx={{ display: { md: "none" }, color: "#101A35" }}
            aria-label="Open navigation menu"
          >
            <MenuRoundedIcon />
          </IconButton>

          <Box>
            <Typography sx={{ fontSize: 19, fontWeight: 700 }}>
              {title}
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#94A3B8" }}>
              DentaCare / {title}
            </Typography>
          </Box>
        </Box>

        {/* Search and administrator actions */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <TextField
            placeholder="Search..."
            size="small"
            sx={{
              width: { xs: 130, sm: 210, md: 250 },
              "& .MuiOutlinedInput-root": {
                borderRadius: "10px",
                backgroundColor: "#F8FAFC",
                fontSize: 13,
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ color: "#94A3B8", fontSize: 19 }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <IconButton
            aria-label="Notifications"
            sx={{
              color: "#64748B",
              backgroundColor: "#F8FAFC",
              border: "1px solid #E1E7EF",
            }}
          >
            <NotificationsNoneRoundedIcon />
          </IconButton>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                backgroundColor: "#E6F5F3",
                color: "#0D9488",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {username?.charAt(0).toUpperCase() || "A"}
            </Avatar>

            <Box sx={{ display: { xs: "none", sm: "block" } }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                {username || roleLabel}
              </Typography>
              <Typography sx={{ fontSize: 10, color: "#94A3B8" }}>
                {roleLabel}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
