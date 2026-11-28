import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Globe2,
  Mic,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C2420]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-[#FAF7F2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#35423B] md:flex">
            <a href="#what-it-does" className="hover:text-[#143D2B]">
              About
            </a>
            <a href="#features" className="hover:text-[#143D2B]">
              Features
            </a>
            <a href="#languages" className="hover:text-[#143D2B]">
              Languages
            </a>
            <a href="#benefits" className="hover:text-[#143D2B]">
              Benefits
            </a>
            <a href="#contact" className="hover:text-[#143D2B]">
              Contact
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-[#D5CFC2] bg-white px-4 py-2 text-sm font-semibold text-[#143D2B] transition hover:bg-[#E7EFEA]/60"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#143D2B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D523A]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E4DFD5] bg-gradient-to-b from-[#FAF7F2] via-[#FAF7F2] to-[#E7EFEA]/55 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C9DBCF] bg-[#E7EFEA] px-3.5 py-1.5 text-xs font-semibold text-[#143D2B]">
              <Sparkles className="h-3.5 w-3.5 text-[#C4833D]" />
              Built for Shopkeepers, Retailers &amp; Small Manufacturers
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-[#143D2B] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Your Business Has a Voice. Now Your Profits Do Too.
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#46534C] sm:text-xl">
              Track your money, discover hidden profit leaks and make smarter business
              decisions simply by speaking.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#143D2B] px-6 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-[#1D523A]"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#D5CFC2] bg-white px-6 py-3.5 text-base font-semibold text-[#143D2B] transition hover:bg-[#E7EFEA]/50"
              >
                Login
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-base font-semibold text-[#9A5E1F] transition hover:bg-[#F7ECDF]"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-[#54625A]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#143D2B]" />
                No accounting jargon
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#143D2B]" />
                6 Indian Languages + Code-Switching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#143D2B]" />
                100% Private Store Isolation
              </span>
            </div>
          </div>

          {/* Interactive Voice Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#D5E4DB] bg-white p-6 shadow-[0_20px_50px_rgba(20,61,43,0.09)]">
              <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#C4833D]">
                    Voice Profit Detective
                  </p>
                  <p className="font-display text-lg font-bold text-[#143D2B]">
                    Speak Naturally, Confirm &amp; Save
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143D2B] text-white">
                  <Mic className="h-5 w-5 text-[#C4833D]" />
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-2xl bg-[#FAF7F2] p-3.5 border border-[#E4DFD5]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#54625A]">
                    Tamil-English (Tanglish)
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#1C2420]">
                    &ldquo;Innikki 5000 rupees sales aachu.&rdquo;
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-[#1D6F42]">
                    → Detected: Product sales · ₹5,000 · Today (Awaiting Confirmation)
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FAF7F2] p-3.5 border border-[#E4DFD5]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#54625A]">
                    Hindi-English (Hinglish)
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#1C2420]">
                    &ldquo;Aaj 2000 rupaye ka maal kharida.&rdquo;
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-[#9A5E1F]">
                    → Detected: Purchases Expense · ₹2,000 · Today
                  </p>
                </div>

                <div className="rounded-2xl bg-[#E7EFEA] p-3.5 border border-[#C9DBCF]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#143D2B]">
                    Profit Leak Alert
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#1C2420]">
                    &ldquo;Your electricity expenses increased by 22% compared with the
                    previous month.&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: What MarginMind Does */}
      <section id="what-it-does" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#C4833D]">
              What MarginMind Does
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#143D2B] sm:text-4xl">
              An Intelligent Business Partner, Not Complicated Accounting Software
            </h2>
            <p className="mt-4 text-base text-[#54625A]">
              Designed for busy owners who run grocery stores, textile shops, restaurants,
              pharmacies, electronics stores, and workshops without needing a finance degree.
            </p>
          </div>

          <div id="features" className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Mic,
                title: "Voice-Powered Financial Tracking",
                desc: "Speak naturally about daily sales, supplier payments, rent, or wages. MarginMind extracts amount, category, and date—then asks for your confirmation before saving.",
              },
              {
                icon: AlertTriangle,
                title: "Profit Leak Detection",
                desc: "Automatically compares periods from your real records to spot sudden expense spikes, rising transport or electricity bills, declining sales, and shrinking margins.",
              },
              {
                icon: SlidersHorizontal,
                title: "What-If Financial Simulator",
                desc: "Test decisions safely before acting: What if you raise prices 10%, cut supplier costs 15%, offer a festive discount, or hire another employee?",
              },
              {
                icon: Bot,
                title: "AI Business Advisor",
                desc: "Ask plain questions like 'How much did I earn this week?' or 'What was my highest expense?' and receive answers grounded strictly in your store's actual ledger.",
              },
              {
                icon: BarChart3,
                title: "Deterministic Profit Analytics",
                desc: "Clear daily, weekly, and monthly revenue charts, category breakdowns, cash flow vs estimated profit clarity, and CSV/print-ready reports.",
              },
              {
                icon: Sparkles,
                title: "Daily & Weekly Smart Briefings",
                desc: "Generate read-aloud daily and weekly financial summaries highlighting sales, expenses, profit trends, and actionable next steps in your chosen language.",
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-[#E4DFD5] bg-white p-6 shadow-sm transition hover:border-[#C9DBCF] hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7EFEA] text-[#143D2B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#143D2B]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#54625A]">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: Multilingual Support */}
      <section id="languages" className="border-y border-[#E4DFD5] bg-[#E7EFEA]/55 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#C4833D]">
                <Globe2 className="h-4 w-4" />
                Multilingual Voice Support
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#143D2B]">
                Speak in Your Own Language — Even Code-Mixed
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#46534C]">
              Supports Tamil, Hindi, English, Kannada, Malayalam, Telugu, and mixed
              expressions like Tanglish or Hinglish with full text fallback whenever needed.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_LANGUAGES.filter((l) => l.code !== "auto").map((lang) => (
              <div
                key={lang.code}
                className="rounded-2xl border border-[#C9DBCF] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#143D2B]">{lang.name}</span>
                  <span className="rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-xs font-semibold text-[#143D2B]">
                    {lang.nativeName}
                  </span>
                </div>
                <p className="mt-3 rounded-xl bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#1C2420]">
                  &ldquo;{lang.samplePrompt}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Benefits for Small Businesses */}
      <section id="benefits" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#C4833D]">
                Benefits for Small Businesses
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#143D2B]">
                Protect Every Rupee Without Spreadsheets
              </h2>
              <div className="mt-6 space-y-4">
                {[
                  {
                    icon: TrendingUp,
                    title: "Know Your Real Daily Margin",
                    text: "Stop guessing whether busy sales days actually left profit after supplier and utility bills.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Zero Duplicate or Accidental Entries",
                    text: "Every voice-extracted sale or expense shows a clear confirmation card before touching your ledger.",
                  },
                  {
                    icon: CheckCircle2,
                    title: "Multi-Store Isolation & Privacy",
                    text: "Manage multiple shops under one account with strict separation of financial records and zero raw audio storage.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#143D2B] text-white">
                        <Icon className="h-5 w-5 text-[#C4833D]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#143D2B]">{item.title}</h3>
                        <p className="mt-1 text-sm text-[#54625A]">{item.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-[#143D2B] p-8 text-white shadow-xl sm:p-10">
              <p className="text-xs font-bold uppercase tracking-widest text-[#C4833D]">
                Ready in Under 2 Minutes
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                Set up your store profile and start speaking to your ledger today.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                Create your account, add your store name, and experience your personalized
                MarginMind financial command center.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C4833D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#AE7130]"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Owner Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-[#E4DFD5] bg-white py-12">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row lg:px-8">
          <div>
            <BrandLogo />
            <p className="mt-3 max-w-sm text-sm text-[#54625A]">
              MarginMind – Your Voice-Powered Business Profit Detective. Built to make
              financial intelligence accessible to every shopkeeper.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
            <div>
              <p className="font-semibold text-[#143D2B]">Product</p>
              <ul className="mt-2 space-y-2 text-[#54625A]">
                <li>
                  <a href="#what-it-does" className="hover:text-[#143D2B]">
                    About
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-[#143D2B]">
                    Features
                  </a>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#143D2B]">
                    Get Started
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#143D2B]">Legal &amp; Trust</p>
              <ul className="mt-2 space-y-2 text-[#54625A]">
                <li>
                  <Link href="/privacy" className="hover:text-[#143D2B]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#143D2B]">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#143D2B]">Contact</p>
              <ul className="mt-2 space-y-2 text-[#54625A]">
                <li>support@marginmind.app</li>
                <li>Bengaluru &amp; Chennai, India</li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
