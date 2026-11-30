import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
} from "@mui/material";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import WelcomeHeader from "../../components/dashboard/overview/WelcomeHeader";
import StatCard from "../../components/dashboard/overview/StatCard";
import RevenueChart from "../../components/dashboard/overview/RevenueChart";
import AppointmentChart from "../../components/dashboard/overview/AppointmentChart";
import RecentAppointments from "../../components/dashboard/overview/RecentAppointments";
import QuickActions from "../../components/dashboard/overview/QuickActions";
import RecentActivity from "../../components/dashboard/overview/RecentActivity";
import { useAuth } from "../../context/AuthContext";
import { getAdminOverview, type AdminOverview } from "../../services/adminService";

const formatCount = (value: number | undefined) =>
  value === undefined ? "—" : value.toLocaleString("en");

const formatAmount = (value: number | string | undefined) =>
  value === undefined
    ? "—"
    : Number(value).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AdminDashboard() {
  const { getAccessToken } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      setOverview(await getAdminOverview(token));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the Admin Overview.");
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    // This effect intentionally initiates a server-data request for the view.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOverview();
  }, [loadOverview]);

  const summary = overview?.summary;
  const dataLoading = loading || !overview;
  const statistics = [
    {
      title: "Total Patients",
      value: formatCount(summary?.total_patients),
      description: "All registered patients",
      icon: <PeopleAltRoundedIcon />,
      iconColor: "#0D9488",
      iconBackground: "#E6F5F3",
    },
    {
      title: "Total Dentists",
      value: formatCount(summary?.total_dentists),
      description: "All dentist profiles",
      icon: <GroupsRoundedIcon />,
      iconColor: "#9333EA",
      iconBackground: "#F5F0FF",
    },
    {
      title: "Total Appointments",
      value: formatCount(summary?.total_appointments),
      description: "All appointment statuses",
      icon: <CalendarMonthRoundedIcon />,
      iconColor: "#2563EB",
      iconBackground: "#EFF6FF",
    },
    {
      title: "Completed Appointments",
      value: formatCount(summary?.completed_appointments),
      description: "Status: completed",
      icon: <CheckCircleRoundedIcon />,
      iconColor: "#15803D",
      iconBackground: "#E8F7EF",
    },
    {
      title: "Pending Appointments",
      value: formatCount(summary?.pending_appointments),
      description: "Scheduled or confirmed",
      icon: <PendingActionsRoundedIcon />,
      iconColor: "#B7791F",
      iconBackground: "#FFF7E6",
    },
    {
      title: "Total Collected",
      value: formatAmount(summary?.total_collected),
      description: "Completed payment records; currency not stored",
      icon: <PaymentsRoundedIcon />,
      iconColor: "#D97706",
      iconBackground: "#FFF7E6",
    },
  ];

  return (
    <DashboardLayout title="Overview">
      <Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexDirection: { xs: "column", sm: "row" }, gap: 2, mb: 3 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <WelcomeHeader />
          </Box>
          <Button
            variant="outlined"
            onClick={() => void loadOverview()}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} /> : null}
            sx={{ flexShrink: 0, textTransform: "none", borderColor: "#CBD5E1", color: "#475569", borderRadius: "9px" }}
          >
            Refresh
          </Button>
        </Box>

        {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              xl: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
            mb: 3,
          }}
        >
          {statistics.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "minmax(0, 1.8fr) minmax(280px, 1fr)",
            },
            gap: 2,
            mb: 3,
          }}
        >
          <RevenueChart revenue={overview?.revenue_trend ?? []} loading={dataLoading} />
          <AppointmentChart statuses={overview?.appointment_statuses ?? []} loading={dataLoading} />
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              xl: "minmax(0, 1.7fr) minmax(300px, 1fr)",
            },
            gap: 2,
            alignItems: "start",
          }}
        >
          <RecentAppointments appointments={overview?.recent_appointments ?? []} loading={dataLoading} />
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <QuickActions />
            <RecentActivity patients={overview?.recent_patients ?? []} loading={dataLoading} />
          </Box>
        </Box>
      </Box>
    </DashboardLayout>
  );
}
