import { Outlet } from "react-router";
import StudentNavBar from "./StudentNavBar";

function StudentLayout() {
  return (
    <>
      <StudentNavBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default StudentLayout;
