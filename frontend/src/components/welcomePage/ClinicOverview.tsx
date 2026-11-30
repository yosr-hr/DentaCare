import { IconButton } from "@mui/material";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
const appointments = [
  {
    time: "09:30",
    initials: "OM",
    name: "Olivia Martin",
    treatment: "Routine check-up",
    color: "bg-rose-100 text-rose-600",
  },
  {
    time: "10:15",
    initials: "NW",
    name: "Noah Williams",
    treatment: "Dental cleaning",
    color: "bg-blue-100 text-blue-600",
  },
  {
    time: "11:00",
    initials: "EJ",
    name: "Emma Johnson",
    treatment: "Follow-up visit",
    color: "bg-amber-100 text-amber-700",
  },
];

export default function ClinicOverview() {
  return (
    <section
      id="about"
      className="relative w-full max-w-lg sm:max-w-md"
    >
      <div className="absolute -inset-5 rounded-[40px] bg-teal-100/40 blur-3xl" />

      <div className="relative rounded-[24px] bg-white p-4 shadow-[0_20px_60px_rgba(31,65,100,0.08)] sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400">
              Welcome back, Doctor
            </p>
            <h2 className="mt-1 text-base font-bold">
              Clinic overview
            </h2>
          </div>

          <IconButton
            aria-label="Add appointment"
            onClick={() =>
              (window.location.href = "/appointments")
            }
            sx={{
              bgcolor: "#effbf8",
              borderRadius: "12px",
            }}
          >
            <AutoAwesomeRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            {
              label: "Patients",
              value: "248",
              caption: "+12 this month",
              bg: "bg-[#edfaf7]",
              color: "text-teal-700",
            },
            {
              label: "Appointments",
              value: "18",
              caption: "Today",
              bg: "bg-[#eef5ff]",
              color: "text-blue-700",
            },
            {
              label: "Collected",
              value: "1.8k",
              caption: "This month",
              bg: "bg-[#f5f0ff]",
              color: "text-violet-700",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-xl p-2.5 ${stat.bg}`}
            >
              <p className={`text-[10px] ${stat.color}`}>
                {stat.label}
              </p>
              <p className="mt-1 text-lg font-bold">
                {stat.value}
              </p>
              <p className={`mt-1 text-[9px] ${stat.color}`}>
                {stat.caption}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-xl border border-slate-100 p-2.5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold">
                Upcoming appointments
              </h3>
              <p className="mt-1 text-[9px] text-slate-400">
                A quick look at your schedule
              </p>
            </div>
            <span className="rounded-full bg-teal-50 px-2 py-1 text-[9px] text-teal-700">
              Today
            </span>
          </div>

          <div className="space-y-3">
            {appointments.map((appointment) => (
              <div
                key={appointment.initials}
                className="flex items-center gap-3"
              >
                <span className="w-9 text-[9px] text-slate-500">
                  {appointment.time}
                </span>

                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${appointment.color}`}
                >
                  {appointment.initials}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold">
                    {appointment.name}
                  </p>
                  <p className="text-[9px] text-slate-400">
                    {appointment.treatment}
                  </p>
                </div>

                <span className="h-2 w-2 rounded-full bg-teal-500" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#10182e] p-2.5 text-white">
          <div className="rounded-lg bg-white/10 p-2">
            <ShieldRoundedIcon sx={{ fontSize: 17 }} />
          </div>
          <div>
            <p className="text-[10px] font-semibold">
              Care that feels personal
            </p>
            <p className="text-[9px] text-slate-300">
              Everything your clinic needs, in one place.
            </p>
          </div>
        </div>
      </div>

      <div className="absolute -left-3 top-1/3 hidden items-center gap-3 rounded-xl bg-white p-3 shadow-lg sm:flex">
        <CheckCircleRoundedIcon sx={{ color: "#0d9488" }} />
        <div>
          <p className="text-[10px] font-bold">All caught up!</p>
          <p className="text-[9px] text-slate-400">
            Your day, organized.
          </p>
        </div>
      </div>
    </section>
  );
}
