import { Box, Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
  iconColor: string;
  iconBackground: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon,
  iconColor,
  iconBackground,
}: StatCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        border: "1px solid #E1E7EF",
        borderRadius: "14px",
        backgroundColor: "#FFFFFF",
        height: "100%",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Typography sx={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>
          {title}
        </Typography>

        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: "10px",
            backgroundColor: iconBackground,
            color: iconColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </Box>
      </Box>

      <Typography
        sx={{
          mt: 1.5,
          color: "#101A35",
          fontSize: 25,
          fontWeight: 800,
        }}
      >
        {value}
      </Typography>

      <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 1 }}>
        {description}
      </Typography>
    </Paper>
  );
}
