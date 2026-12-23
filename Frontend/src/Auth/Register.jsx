import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserPlus,
  UserRound,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../api";
import AuthHero from "./AuthHero";

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (form.password !== form.confirmPassword) {
      return toast.error("Passwords do not match");
    }
    if (form.password.length < 8 || form.password.length > 72) {
      return toast.error("Password must be between 8 and 72 characters");
    }

    setSubmitting(true);
    try {
      await api.post("/auth/register", {
        username: form.username,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success("Registration successful! Please login.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col overflow-x-hidden bg-white font-sans text-[#3B075B] selection:bg-[#D4A017] selection:text-[#26033D] lg:h-screen lg:flex-row lg:overflow-hidden">
      <AuthHero image="/Images/registerbanner.png" variant="register" />

      <section className="relative flex flex-1 items-center justify-center bg-gradient-to-br from-[#FFF9E9] via-white to-[#FFF1CF] px-4 py-12 sm:px-8 lg:min-h-screen lg:w-[42%] lg:overflow-y-auto lg:px-6 lg:py-6">
        <div className="pointer-events-none absolute -right-28 -top-32 h-72 w-72 rounded-full bg-[#D4A017]/15 blur-3xl" />

        <div className="relative mt-5 w-full max-w-[460px] rounded-[28px] border border-[#E8D7AD] bg-white px-5 pb-6 pt-12 shadow-[0_24px_70px_rgba(59,7,91,0.12)] sm:px-8 sm:pb-7 sm:pt-14">
          <div className="absolute left-1/2 top-0 h-[88px] w-[88px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[5px] border-white bg-[#3B075B] shadow-[0_0_0_4px_rgba(212,160,23,0.9),0_10px_25px_rgba(59,7,91,0.22)]">
            <img src="/Images/logo.png" alt="MIC Monaco Ice Cream" className="h-full w-full object-contain" />
          </div>

          <header className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#3B075B] sm:text-[30px]">
              Join the MIC Monaco Family
            </h2>
            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              Create an account and stay connected with our ice cream shop and sweet treats.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div className="space-y-1">
              <label htmlFor="register-username" className="block text-xs font-semibold text-[#3B075B]">
                Full name
              </label>
              <div className="relative">
                <UserRound className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9A6A00]" />
                <input
                  id="register-username"
                  name="username"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={form.username}
                  onChange={handleChange}
                  className="h-12 w-full rounded-2xl border border-[#D8C18A] bg-white pl-12 pr-4 text-sm text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="register-email" className="block text-xs font-semibold text-[#3B075B]">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9A6A00]" />
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={form.email}
                  onChange={handleChange}
                  className="h-12 w-full rounded-2xl border border-[#D8C18A] bg-white pl-12 pr-4 text-sm text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="register-phone" className="block text-xs font-semibold text-[#3B075B]">
                Mobile number
              </label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9A6A00]" />
                <input
                  id="register-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter your mobile number"
                  value={form.phone}
                  onChange={handleChange}
                  className="h-12 w-full rounded-2xl border border-[#D8C18A] bg-white pl-12 pr-4 text-sm text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <div className="min-w-0 space-y-1">
                <label htmlFor="register-password" className="block text-[11px] font-semibold text-[#3B075B] sm:text-xs">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A6A00]" />
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Password"
                    value={form.password}
                    onChange={handleChange}
                    className="h-12 min-w-0 w-full rounded-2xl border border-[#D8C18A] bg-white pl-8 pr-8 text-xs text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25 sm:text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6B2F] transition hover:text-[#6B4300]"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  </button>
                </div>
              </div>

              <div className="min-w-0 space-y-1">
                <label htmlFor="register-confirm-password" className="block text-[11px] font-semibold text-[#3B075B] sm:text-xs">
                  Confirm password
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A6A00]" />
                  <input
                    id="register-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    className="h-12 min-w-0 w-full rounded-2xl border border-[#D8C18A] bg-white pl-8 pr-8 text-xs text-[#2B2110] outline-none transition placeholder:text-[#8C7A58] focus:border-[#A66B00] focus:ring-4 focus:ring-[#D4A017]/25 sm:text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6B2F] transition hover:text-[#6B4300]"
                  >
                    {showConfirmPassword ? <EyeOff className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFD76A] to-[#D4A017] px-4 text-base font-bold text-[#26033D] shadow-lg shadow-[#D4A017]/30 transition hover:-translate-y-0.5 hover:from-[#FFE69A] hover:to-[#C28B00] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UserPlus className="h-5 w-5" />
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[#3B075B]">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-[#8A5A00] hover:text-[#5B3A00] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default Register;
