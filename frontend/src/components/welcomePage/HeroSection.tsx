import { Button, Chip } from "@mui/material";
import { useAuth } from "../../context/AuthContext";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

export default function HeroSection() {
  const { login } = useAuth();
  return (
    <main className="w-full px-0 py-8 sm:py-10 sm:pr-4 lg:py-12">
      <section>
        <Chip
          icon={
            <CheckCircleRoundedIcon
              sx={{ color: "#0d9488 !important", fontSize: 14 }}
            />
          }
          label="A smarter way to care"
          size="small"
          sx={{
            bgcolor: "white",
            border: "1px solid #dcefeb",
            color: "#0f766e",
            fontSize: 10,
            mb: 2,
          }}
        />

        <h1 className="max-w-lg text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
          Better care starts with a{" "}
          <span className="text-teal-600">brighter</span> smile.
        </h1>

        <p className="mt-4 max-w-md text-[11px] leading-5 text-slate-500 sm:text-xs sm:leading-6">
          Meet your all-in-one dental clinic workspace. Keep patient
          records, appointments, treatments and payments organized,
          so you can focus on what matters most: your patients.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            variant="contained"
            onClick={login}
            endIcon={<ArrowForwardRoundedIcon />}
            sx={{
              bgcolor: "#0d9488",
              borderRadius: "24px",
              px: 2,
              py: 0.9,
              fontSize: 11,
              textTransform: "none",
              boxShadow: "none",
              "&:hover": { bgcolor: "#0f766e" },
            }}
          >
            Get started
          </Button>

          <Button
            variant="outlined"
            href="#features"
            sx={{
              bgcolor: "white",
              borderColor: "#e1e7ef",
              color: "#101a35",
              borderRadius: "24px",
              px: 2,
              fontSize: 11,
              textTransform: "none",
            }}
          >
            Explore <span className="text-teal-600">features</span>
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-slate-500">
          <span>✓ Simple patient records</span>
          <span>✓ Organized appointments</span>
          <span>✓ Clear clinic overview</span>
        </div>
      </section>

    </main>
  );
}
