import HomePageDashboard from "../components/HomePageDashboard";
import HomePageCTA from "../components/HomePageCTA";
import HomePageHero from "../components/HomePageHero";
import HomePageMission from "../components/HomePageMission";
import HomePageResources from "../components/HomePageResources";
import HomePageStudy from "../components/HomePageStudy";
import HomePageTest from "../components/HomePageTest";

function HomePage() {
  return (
    <>
      <HomePageHero />
      <HomePageMission />
      <HomePageStudy />
      <HomePageTest />
      <HomePageDashboard />
      <HomePageResources />
      <HomePageCTA />
    </>
  );
}

export default HomePage;
