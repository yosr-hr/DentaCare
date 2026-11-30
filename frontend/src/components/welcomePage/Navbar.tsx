import { AppBar, Button, Toolbar } from "@mui/material";
import MedicalServicesRoundedIcon from "@mui/icons-material/MedicalServicesRounded";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";


export default function Navbar() {
  const { login, isAuthenticated, username, roles } = useAuth();
  console.log("Authenticated:", isAuthenticated);
  console.log("Username:", username);
  console.log("Roles:", roles);
  return (
    <AppBar position="static" elevation={0} sx={{ bgcolor: "transparent", color: "#101a35" }}>
      <Toolbar className="mx-auto flex w-full max-w-6xl justify-between px-5 py-1 sm:px-8">
        <Link to="/" className="flex items-center gap-2 no-underline">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <MedicalServicesRoundedIcon sx={{ fontSize: 17 }} />
          </div>
          <div>
            <p className="text-xs font-bold">DentaCare</p>
            <p className="text-[7px] tracking-widest text-slate-500">CLINIC MANAGEMENT</p>
          </div>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-7">
          <a href="/#features" className="text-[9px] no-underline hover:text-teal-600 sm:text-xs">Features</a>
          <a href="/dashboard#about" className="text-[9px] no-underline hover:text-teal-600 sm:text-xs">About</a>
          <a href="/#contact" className="text-[9px] no-underline hover:text-teal-600 sm:text-xs">Contact</a>
        </nav>

        <Button onClick={login} variant="outlined" sx={{ borderRadius: "24px", borderColor: "#e1e7ef", color: "#101a35", textTransform: "none", minWidth: 0, px: 1.5, py: 0.5, fontSize: 10 }}>
          Sign in →
        </Button>
      </Toolbar>
    </AppBar>
  );
}
