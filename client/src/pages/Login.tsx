import { useAuth } from "../auth/useAuth";

// Placeholder until the real login form exists. Logs in whichever mock user
// `currentUser` points to in AuthProvider. GuestOnly then redirects to their home.
function Login() {
  const { login } = useAuth();

  return (
    <button type="button" onClick={login}>
      Log in (mock)
    </button>
  );
}

export default Login;
