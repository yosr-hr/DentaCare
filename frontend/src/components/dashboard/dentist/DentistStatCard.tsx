import { Box, Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface DentistStatCardProps {
  title: string;
  value: number;
  description: string;
  icon: ReactNode;
  iconColor: string;
  iconBackground: string;
}

export default function DentistStatCard({
  title,
  value,
  description,
  icon,
  iconColor,
  iconBackground,
}: DentistStatCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        height: "100%",
        p: 2.5,
        border: "1px solid #E1E7EF",
        borderRadius: "14px",
        backgroundColor: "#FFFFFF",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2 }}>
        <Box>
          <Typography variant="body2" sx={{ color: "#64748B", fontWeight: 600 }}>
            {title}
          </Typography>
          <Typography variant="h4" sx={{ mt: 1, color: "#101A35", fontWeight: 700 }}>
            {value}
          </Typography>
        </Box>
        <Box sx={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: "12px", color: iconColor, backgroundColor: iconBackground }}>
          {icon}
        </Box>
      </Box>
      <Typography variant="body2" sx={{ mt: 1.5, color: "#64748B" }}>
        {description}
      </Typography>
    </Paper>
  );
}
