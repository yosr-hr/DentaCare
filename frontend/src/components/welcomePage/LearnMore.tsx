import { useState } from "react";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";

export default function LearnMore() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section
      id="learn-more"
      className="border-y border bg-green-100/30 px-5 py-14 sm:px-8 sm:py-16"
    >
      <div className="mx-auto grid max-w-6xl gap-10 rounded-2xl sm:gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-teal-600">
            Your clinic, simplified
          </p>
          <h2 className="mt-4 max-w-xl text-3xl font-extrabold leading-tight tracking-[-0.03em] text-slate-950 sm:text-4xl">
            A little more time for every smile.
          </h2>
        </div>

        <div className="max-w-xl text-sm leading-7 text-slate-600">
          <p>
            DentaCare brings your everyday clinic tasks together in a clear,
            approachable workspace designed to help you stay on top of each
            visit.
          </p>

          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls="learn-more-details"
            onClick={() => setIsExpanded((expanded) => !expanded)}
            className="group mt-4 inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-300 focus-visible:ring-offset-2"
          >
            {isExpanded ? "Show less" : "Learn more about DentaCare"}
            {isExpanded ? (
              <KeyboardArrowUpRoundedIcon
                sx={{ fontSize: 17 }}
                className="transition-transform group-hover:-translate-y-0.5"
              />
            ) : (
              <ArrowForwardRoundedIcon
                sx={{ fontSize: 16 }}
                className="transition-transform group-hover:translate-x-0.5"
              />
            )}
          </button>

          {isExpanded && (
            <div
              id="learn-more-details"
              className="mt-4 rounded-2xl border border-green-300 bg-white px-4 py-4 text-[13px] leading-6 text-slate-600 shadow-[0_8px_20px_rgba(15,118,110,0.06)] transition-shadow hover:shadow-[0_10px_24px_rgba(15,118,110,0.1)] sm:px-5"
            >
              From the first patient record to the final payment, DentaCare
              keeps your clinic workflow easy to follow. Use the dashboard to
              get a quick overview, then move into the section you need.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
