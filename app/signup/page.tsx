"use client";

import { useState } from "react";
import { useAuth } from "@/app/contexts/AuthContext";
import { useTheme } from "@/app/contexts/ThemeContext";
import Link from "next/link";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const { theme } = useTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      login(data.user);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const bgColor = theme === "dark" ? "bg-black" : "bg-white";
  const textColor = theme === "dark" ? "text-white" : "text-gray-900";
  const inputBg = theme === "dark" ? "bg-gray-800" : "bg-gray-100";
  const inputBorder = theme === "dark" ? "border-gray-700" : "border-gray-300";

  return (
    <div className={`min-h-screen flex items-center justify-center ${bgColor}`}>
      <div className={`p-8 rounded-lg shadow-lg w-full max-w-md border ${inputBorder}`}>
        <h1 className={`text-2xl font-bold mb-6 text-center ${textColor}`}>Sign Up</h1>
        {error && <div className="bg-red-500/10 text-red-500 p-3 rounded mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={`block text-sm font-medium mb-1 ${textColor}`}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full p-2 rounded border ${inputBg} ${inputBorder} ${textColor} focus:ring-2 focus:ring-blue-500 outline-none`}
              required
            />
          </div>
          <div>
            <label className={`block text-sm font-medium mb-1 ${textColor}`}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full p-2 rounded border ${inputBg} ${inputBorder} ${textColor} focus:ring-2 focus:ring-blue-500 outline-none`}
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition-colors"
          >
            Create Account
          </button>
        </form>
        <p className={`mt-4 text-center text-sm ${theme === "dark" ? "text-gray-400" : "text-gray-600"}`}>
          Already have an account? <Link href="/login" className="text-blue-500 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
