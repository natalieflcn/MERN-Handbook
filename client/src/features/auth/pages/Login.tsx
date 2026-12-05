import { useAuth } from "../../../auth/useAuth";

// Placeholder until the real login form exists. Logs in whichever mock user
// `currentUser` points to in AuthProvider. GuestOnly then redirects to their home.
function Login() {
  const { login } = useAuth();

  return (
    <button
      type="button"
      onClick={login}
      className="cursor-pointer rounded border border-light-200 px-4 py-2 hover:bg-dark-100"
    >
      Log in (mock)
    </button>
  );
}

export default Login;
