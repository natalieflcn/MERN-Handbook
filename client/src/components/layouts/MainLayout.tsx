import { Outlet } from "react-router";
import MainNavBar from "../ui/navigation/MainNavBar";

function MainLayout() {
  return (
    <>
      <MainNavBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default MainLayout;
