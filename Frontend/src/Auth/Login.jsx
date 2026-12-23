import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../api";
import { AuthContext } from "../PrivateRouter/AuthContext.jsx";
import AuthHero from "./AuthHero";

function Login() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const completeLogin = (user, token, message) => {
    login(user, token);
    toast.success(message);
    const role = String(user.role || "").toLowerCase().replace(/[\s_-]/g, "");
    navigate(role === "superadmin" ? "/superadmin" : role === "admin" ? "/admin" : "/", { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const response = await api.post("/auth/login", form);
      if (response.data?.loginBlocked) {
        const message = response.data.reason === "subscription_expired"
          ? response.data.message || "Your subscription has expired. Please contact support."
          : response.data.message || "This account is inactive.";
        toast.error(message);
        return;
      }
      completeLogin(response.data.user, response.data.token, "Login successful!");
    } catch (error) {
      console.error("Login Error:", error);
      const message = error.response?.data?.message || "Login failed";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await api.post("/auth/google-login", {
        credential: credentialResponse.credential,
      });
      completeLogin(response.data.user, response.data.token, "Google Login Successful!");
    } catch (error) {
      console.error("Google Login Error:", error);
      const message = error.response?.data?.message || error.message || "Google Login Failed";
      toast.error(message);
    }
  };

  return (
    <main className="flex min-h-screen flex-col overflow-x-hidden bg-white font-sans text-[#3B075B] selection:bg-[#D4A017] selection:text-[#26033D] lg:h-screen lg:flex-row lg:overflow-hidden">
      <AuthHero image="/Images/loginbanner.png" />

      <section className="relative flex flex-1  items-center justify-center bg-gradient-to-br from-[#FFF9E9] via-white to-[#FFF1CF] px-4 py-12 sm:px-8 lg:min-h-screen lg:w-[42%] lg:overflow-y-auto lg:px-6 lg:py-8">
        <div className="pointer-events-none absolute -right-28 -top-32 h-72 w-72 rounded-full bg-[#D4A017]/15 blur-3xl" />

        <div className="relative w-full max-w-[460px]  rounded-[28px] border border-[#E8D7AD] bg-white px-5 pb-6 pt-12 shadow-[0_24px_70px_rgba(59,7,91,0.12)] sm:px-8 sm:pb-8 sm:pt-14">
          <div className="absolute left-1/2 top-0 h-[88px] w-[88px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[5px] border-white bg-[#3B075B] shadow-[0_0_0_4px_rgba(212,160,23,0.9),0_10px_25px_rgba(59,7,91,0.22)]">
            <img src="/Images/logo.png" alt="MIC Monaco Ice Cream" className="h-full w-full object-contain" />
          </div>

          <header className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#3B075B] sm:text-[30px]">
              Welcome Back to MIC Monaco
            </h2>
            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              Sign in and stay close to your favorite ice cream and shop updates.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="block text-sm font-semibold text-[#3B075B]">
                Email address, username, or mobile number
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9A6A00]" />
                <input
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your email address"
                  value={form.identifier}
                  onChange={handleChange}
                  className="h-[52px] w-full rounded-2xl border border-[#D8C18A] bg-white pl-12 pr-4 text-sm text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#3B075B]">
                Password
              </label>
              <div className="relative">
                <LockKeyhole className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9A6A00]" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  className="h-[52px] w-full rounded-2xl border border-[#D8C18A] bg-white pl-12 pr-12 text-sm text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8C6B2F] transition hover:text-[#6B4300]"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 py-0.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3B075B]">
                <input type="checkbox" className="h-5 w-5 rounded accent-[#D4A017]" />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => toast.error("Password reset is not available yet. Please contact support.")}
                className="text-xs font-bold text-[#8A5A00] hover:text-[#5B3A00] hover:underline sm:text-sm"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFD76A] to-[#D4A017] px-4 text-base font-bold text-[#26033D] shadow-lg shadow-[#D4A017]/30 transition hover:-translate-y-0.5 hover:from-[#FFE69A] hover:to-[#C28B00] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-5 w-5" />
              {submitting ? "Signing In..." : "Login Now"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#3B075B] sm:text-sm">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-bold text-[#8A5A00] hover:text-[#5B3A00] hover:underline">
              Create Account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
