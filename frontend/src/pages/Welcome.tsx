import FeaturesSection from "../components/welcomePage/FeaturesSection";
import Navbar from "../components/welcomePage/Navbar";
import Footer from "../components/welcomePage/Footer";
import ClinicOverview from "../components/welcomePage/ClinicOverview";
import HeroSection from "../components/welcomePage/HeroSection";
import LearnMore from "../components/welcomePage/LearnMore";

function Welcome() {
  return (
    <>
      <Navbar />
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-0 px-5 sm:flex-row sm:px-8">
        {/* Left side — Hero section */}
        <div className="min-w-0 flex-1">
          <HeroSection />
        </div>
        {/* Right side — Clinic overview */}
        <main className="w-full shrink-0 py-8 sm:w-1/2 sm:py-10 lg:w-[32rem]">
          <ClinicOverview />
        </main>
      </div>
      <FeaturesSection />
      <LearnMore />
      <Footer />
    </>
  );
}

export default Welcome;
