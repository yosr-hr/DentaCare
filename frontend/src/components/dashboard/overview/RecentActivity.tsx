import { Avatar, Box, Paper, Typography } from "@mui/material";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import type { AdminOverview } from "../../../services/adminService";

interface RecentActivityProps {
  patients: AdminOverview["recent_patients"];
  loading: boolean;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));

export default function RecentActivity({ patients, loading }: RecentActivityProps) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, border: "1px solid #E1E7EF", borderRadius: "14px", height: "100%" }}>
      <Typography sx={{ fontWeight: 700, color: "#101A35", fontSize: 15, mb: 2.5 }}>
        Recent Patient Registrations
      </Typography>

      {loading ? (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>Loading registrations...</Typography>
      ) : patients.length === 0 ? (
        <Typography sx={{ color: "#94A3B8", fontSize: 12 }}>No patient registrations recorded yet.</Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          {patients.map((patient, index) => (
            <Box key={patient.id} sx={{ display: "flex", gap: 1.5, pb: index === patients.length - 1 ? 0 : 2.2 }}>
              <Avatar
                variant="rounded"
                sx={{ width: 36, height: 36, backgroundColor: "#E6F5F3", color: "#0D9488", borderRadius: "10px" }}
              >
                <PersonAddAlt1RoundedIcon />
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#101A35" }}>
                  {patient.first_name} {patient.last_name}
                </Typography>
                <Typography sx={{ fontSize: 11, color: "#64748B", mt: 0.5 }}>
                  Registered {formatDate(patient.created_at)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  );
}
