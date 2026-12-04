import { Outlet } from "react-router";
import MainNavBar from "./MainNavBar";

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
