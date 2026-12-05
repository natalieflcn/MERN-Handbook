import HomePageDashboard from "../components/HomePageDashboard";
import HomePageFooter from "../components/HomePageFooter";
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
      <HomePageFooter />
    </>
  );
}

export default HomePage;
