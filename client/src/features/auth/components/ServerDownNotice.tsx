import { useAuth } from "../useAuth";

// Under the login, signup, forgot password and reset password forms when the
// server couldn't be reached. The form above is disabled meanwhile
// (`useAuth().unreachable`), so no request is sent that can only fail.
function ServerDownNotice({ action }: { action: string }) {
  const { unreachable } = useAuth();
  if (!unreachable) return null;

  return (
    <p
      role="alert"
      className="rounded-[10px] border border-red-edge bg-red-tint px-3.5 py-2.5 text-[14px] text-red-0"
    >
      Couldn&apos;t reach the server, so you can&apos;t {action} right now.
      Please try again later.
    </p>
  );
}

export default ServerDownNotice;
