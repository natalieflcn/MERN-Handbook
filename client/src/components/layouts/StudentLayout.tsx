import { Outlet } from "react-router";
import StudentNavBar from "../ui/navigation/StudentNavBar";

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
