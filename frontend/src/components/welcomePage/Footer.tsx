import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";

export default function Footer() {
  return (
    <footer
      id="contact"
      className="border-t border-green-300/20 bg-slate-950 text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-5 sm:flex-row sm:justify-between sm:gap-6 sm:px-8">
        <a
          href="/"
          className="flex items-center gap-3 text-sm font-bold text-white transition-opacity hover:opacity-80"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-base text-white shadow-sm">
            ✦
          </span>
          <span>DentaCare</span>
        </a>

        <p className="text-[11px] text-slate-400">
          A healthier workflow starts here.
        </p>

        <a
          href="#contact"
          className="group flex items-center gap-1.5 text-xs font-semibold text-green-300 transition-colors hover:text-green-100"
        >
          Contact us
          <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-green-100 text-green-800 transition-all group-hover:-translate-y-0.5 group-hover:shadow-sm">
            <ArrowOutwardRoundedIcon sx={{ fontSize: 11 }} />
          </span>
        </a>
      </div>
    </footer>
  );
}
