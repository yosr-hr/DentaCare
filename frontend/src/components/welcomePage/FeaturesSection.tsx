import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import CalendarViewMonthRoundedIcon from "@mui/icons-material/CalendarViewMonthRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";

const features = [
  {
    title: "Patient records",
    description: "Keep patient details and treatment history organized.",
    icon: PersonOutlineRoundedIcon,
  },
  {
    title: "Appointments",
    description: "Schedule visits and keep your daily agenda clear.",
    icon: CalendarViewMonthRoundedIcon,
  },
  {
    title: "Treatments",
    description: "Track care plans, procedures and follow-up notes.",
    icon: FavoriteBorderRoundedIcon,
  },
  {
    title: "Billing & payments",
    description: "Get a clearer view of clinic income and payments.",
    icon: ArrowOutwardRoundedIcon,
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-8 bg-white px-5 py-8 text-center sm:px-8 sm:py-9"
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-teal-600">
        Made for your practice
      </p>

      <h2 className="mt-2 text-[23px] font-bold leading-tight tracking-[-0.02em] text-slate-950">
        Everything in one place
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-[10px] leading-5 text-slate-500 sm:text-[11px]">
        Less time managing paperwork. More time creating healthy smiles.
      </p>

      <div className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {features.map(({ title, description, icon: Icon }) => (
          <article
            key={title}
            className="group min-h-[112px] rounded-2xl border border-slate-100 bg-white px-3 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:px-4"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-teal-100">
              <Icon sx={{ fontSize: 15 }} />
            </span>

            <h3 className="mt-3 text-[11px] font-bold leading-4 text-slate-950">
              {title}
            </h3>

            <p className="mt-1 text-[10px] leading-4 text-slate-600">
              {description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
