import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function TermsPage() {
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

        <h1 className="mt-6 font-display text-3xl font-bold text-[#143D2B]">
          Terms of Service
        </h1>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#35423B]">
          <section>
            <h2 className="font-semibold text-[#143D2B]">
              1. Financial Estimates Disclaimer
            </h2>
            <p className="mt-1">
              MarginMind computes revenue, expenses, estimated net profit, profit margins,
              and What-If simulations directly from the transactions you confirm and record.
              Estimated profit is not a substitute for audited statutory accounting or tax
              filings when inventory valuation, depreciation, or tax schedules are not
              recorded.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-[#143D2B]">
              2. Confirmation Before Ledger Entry
            </h2>
            <p className="mt-1">
              Voice-extracted transactions require explicit user confirmation before being
              saved as confirmed ledger entries. Owners remain responsible for verifying
              amounts, categories, and dates.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
