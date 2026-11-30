import { Box, Paper, Typography } from "@mui/material";
import type { AdminOverview } from "../../../services/adminService";

interface RevenueChartProps {
  revenue: AdminOverview["revenue_trend"];
  loading: boolean;
}

const formatMonth = (month: string) =>
  new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(`${month}T00:00:00`));

export default function RevenueChart({ revenue, loading }: RevenueChartProps) {
  const amounts = revenue.map((item) => Number(item.amount));
  const maximum = Math.max(...amounts, 0);
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const points = amounts.map((amount, index) => {
    const x = revenue.length < 2 ? 40 : 40 + (575 * index) / (revenue.length - 1);
    const y = maximum === 0 ? 220 : 220 - (amount / maximum) * 175;
    return [x, y] as const;
  });
  const path = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");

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
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          mb: 2,
        }}
      >
        <Box>
          <Typography sx={{ fontWeight: 700, color: "#101A35", fontSize: 15 }}>
            Revenue Overview
          </Typography>
          <Typography sx={{ color: "#94A3B8", fontSize: 11, mt: 0.5 }}>
            Completed payments by month
          </Typography>
        </Box>

        <Box
          sx={{
            backgroundColor: "#F1F8F7",
            color: "#0D9488",
            borderRadius: "8px",
            px: 1.2,
            py: 0.6,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          Last 6 calendar months
        </Box>
      </Box>

      {loading ? (
        <Typography sx={{ py: 7, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
          Loading revenue data...
        </Typography>
      ) : maximum === 0 ? (
        <Typography sx={{ py: 7, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
          No completed payments in this period.
        </Typography>
      ) : (
      <>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1 }}>
          <Typography sx={{ color: "#101A35", fontSize: 24, fontWeight: 800 }}>
            {total.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
          <Typography sx={{ color: "#94A3B8", fontSize: 11 }}>
            recorded amount; currency not stored
          </Typography>
        </Box>
        <Box sx={{ width: "100%", overflow: "hidden" }}>
        <svg
          viewBox="0 0 640 250"
          width="100%"
          role="img"
          aria-label="Completed payment amounts for the last six calendar months"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[40, 85, 130, 175, 220].map((y) => (
            <line
              key={y}
              x1="35"
              y1={y}
              x2="620"
              y2={y}
              stroke="#E8EEF3"
              strokeDasharray="4 5"
            />
          ))}

          <path d={`${path} L 615 220 L 40 220 Z`} fill="url(#revenueGradient)" />
          <path d={path} fill="none" stroke="#0D9488" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {points.map(([x, y], index) => (
            <circle
              key={revenue[index].month}
              cx={x}
              cy={y}
              r="5"
              fill="#FFFFFF"
              stroke="#0D9488"
              strokeWidth="3"
            />
          ))}
        </svg>
        </Box>

        <Box sx={{ display: "flex", justifyContent: "space-between", px: 0.5 }}>
          {revenue.map((item) => (
            <Typography key={item.month} sx={{ color: "#94A3B8", fontSize: 11 }}>
              {formatMonth(item.month)}
            </Typography>
          ))}
        </Box>
      </>
      )}
    </Paper>
  );
}
