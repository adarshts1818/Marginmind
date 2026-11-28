"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button, Card, Input } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset link.");
        return;
      }
      setMessage(data.message);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF7F2] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[#143D2B]">
            Reset Your Password
          </h1>
          <p className="mt-1.5 text-sm text-[#54625A]">
            Enter the email address registered with your MarginMind account.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-3 text-sm text-[#9B2C2C]">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-4 rounded-xl border border-[#C9DBCF] bg-[#E7EFEA] px-4 py-3 text-sm text-[#143D2B]">
              <p>{message}</p>
              {devResetUrl && (
                <p className="mt-2 break-all text-xs">
                  Development reset link:{" "}
                  <a href={devResetUrl} className="font-semibold underline">
                    {devResetUrl}
                  </a>
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#7B8780]" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourstore.com"
                  className="pl-10"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Generating reset link..." : "Send Reset Link"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#54625A]">
            <Link href="/login" className="font-semibold text-[#143D2B] hover:underline">
              Back to Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
