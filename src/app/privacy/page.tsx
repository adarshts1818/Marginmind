import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#E4DFD5] bg-white p-8 shadow-sm sm:p-10">
        <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-6">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="text-sm font-semibold text-[#143D2B] hover:underline"
          >
            Back to Home
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
          <ShieldCheck className="h-4 w-4" />
          Privacy &amp; Data Security
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#143D2B]">
          MarginMind Privacy Policy
        </h1>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#35423B]">
          <section>
            <h2 className="font-semibold text-[#143D2B]">
              1. How Audio &amp; Voice Transcriptions Are Processed
            </h2>
            <p className="mt-1">
              When you speak to MarginMind, audio is transmitted solely in memory to the
              configured speech recognition provider (or processed locally in your browser
              when supported) to produce a text transcript. MarginMind does{" "}
              <strong>not</strong> persist raw audio recordings in the database or disk
              storage. Transcriptions and extracted intents are stored in your private
              business conversation history so you can review and confirm entries.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#143D2B]">
              2. Financial Record Isolation
            </h2>
            <p className="mt-1">
              Every store profile and financial transaction is strictly isolated by owner
              account and business ID. Server-side authorization verifies ownership on
              every read, write, update, delete, and export operation. One business owner
              can never access another owner&rsquo;s records.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#143D2B]">
              3. Data Deletion &amp; Control
            </h2>
            <p className="mt-1">
              You can clear your voice conversation history, delete individual stores, or
              permanently delete your entire account and all associated financial data at
              any time from the Settings page.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
