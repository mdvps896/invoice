"use client";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { Asterisk, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label, Toaster } from "@/components/ui";

// Underlined, borderless field style
const fieldClass =
  "h-12 rounded-none border-0 border-b border-gray-300 bg-transparent px-1 text-base shadow-none focus-visible:border-gray-900 focus-visible:ring-0";

const Login = () => {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({ userId, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.error(data.message || "Login failed");
      }
    } catch (error) {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left: brand panel */}
      <div className="relative hidden w-[58%] overflow-hidden bg-linear-to-b from-indigo-600 to-blue-900 lg:flex lg:flex-col lg:justify-center lg:px-24">
        {/* decorative curved lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          viewBox="0 0 800 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M ${-100 + i * 40} 900 Q ${300 + i * 60} ${380 - i * 40} ${520 + i * 50} ${40 + i * 70}`}
              stroke="white"
              strokeWidth="1"
            />
          ))}
        </svg>

        <div className="relative">
          <Asterisk className="h-20 w-20 text-white" strokeWidth={2.5} />
          <h1 className="mt-16 text-6xl font-bold leading-tight text-white">
            Hello
            <br />
            MD Consultancy! <span className="inline-block">👋</span>
          </h1>
          <p className="mt-10 max-w-xl text-xl leading-relaxed text-blue-100">
            Create invoices, track payments and manage customers for all your
            businesses in one place. Save hours of manual work every week.
          </p>
        </div>

        <p className="absolute bottom-8 left-24 text-sm text-blue-200/80">
          © {new Date().getFullYear()} MD Consultancy. All rights reserved.
        </p>
      </div>

      {/* Right: login form */}
      <div className="flex flex-1 flex-col px-8 py-10 sm:px-16 lg:px-20">
        <div className="text-2xl font-bold text-gray-900">MD Consultancy</div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <h2 className="text-4xl font-bold text-gray-900">Welcome Back!</h2>
          <p className="mt-3 text-sm text-gray-500">
            Sign in with your User ID and password to open your dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <div className="space-y-1">
              <Label htmlFor="userId" className="text-xs uppercase tracking-wide text-gray-500">
                User ID
              </Label>
              <Input
                id="userId"
                type="text"
                autoComplete="username"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className={fieldClass}
                placeholder="Enter your User ID"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="text-xs uppercase tracking-wide text-gray-500">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${fieldClass} pr-10`}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-900"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-lg bg-gray-950 text-base font-semibold text-white hover:bg-gray-800"
            >
              {loading ? "Logging in..." : "Login Now"}
            </Button>
          </form>
        </div>

        <div className="space-y-1 text-center text-xs text-gray-400">
          <p>Secure login • MD Consultancy Invoice System</p>
          <p>
            <a href="/privacy-policy" className="hover:text-gray-600 hover:underline">Privacy Policy</a>
            {" · "}
            <a href="/terms-and-conditions" className="hover:text-gray-600 hover:underline">Terms &amp; Conditions</a>
          </p>
        </div>
      </div>

      <Toaster />
    </div>
  );
};

export default Login;
