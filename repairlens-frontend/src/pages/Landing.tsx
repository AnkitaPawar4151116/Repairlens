import { motion, useReducedMotion } from "framer-motion";
import { Bell, Calculator, FileText, Leaf, ScanLine, ShieldCheck, Stethoscope } from "lucide-react";
import { LinkButton } from "../components/ui";

const FEATURES = [
  { icon: ScanLine, title: "AI visual scanner", text: "Upload a photo. RepairLens separates what is visible, what may be inferred, and what a photo cannot prove." },
  { icon: Stethoscope, title: "Ranked diagnosis", text: "Possible causes with the evidence behind each one, plus honest limits, in plain language." },
  { icon: Calculator, title: "Repair or replace", text: "An indicative cost range and a transparent comparison, with every assumption shown." },
  { icon: FileText, title: "Quotation checker", text: "Upload a technician's quote. See parts, labour and totals, and get fair questions to ask." },
  { icon: ShieldCheck, title: "Safety first", text: "Risky jobs (mains power, microwaves, gas, batteries) are always routed to a professional." },
  { icon: Bell, title: "Health wallet", text: "Keep devices, warranties, repairs and maintenance reminders in one private place." },
];

const STEPS = [
  ["Pick your device", "Choose from home appliances, electronics, components or smart devices, or type your own."],
  ["Show and describe", "Add a photo, the symptoms, and any error code."],
  ["Read the report", "Understand likely causes, safe checks to try, and when to call a pro."],
  ["Decide with confidence", "Estimate the cost, compare repair vs replace, and review any quotation."],
];

export default function Landing() {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Leaf className="h-3.5 w-3.5" aria-hidden /> Repair more. Waste less.
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Fix before you <span className="gradient-text">replace.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
              RepairLens is an AI repair assistant. It explains what might be wrong with your appliance or gadget, what is safe to check, what a repair
              should roughly cost, and whether a technician's quote deserves a second question.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/signup">Diagnose a problem free</LinkButton>
              <LinkButton to="/login" variant="ghost">I already have an account</LinkButton>
            </div>
            <p className="mt-4 text-xs text-muted">AI guidance is a starting point, not a verdict. We always show our uncertainty.</p>
          </motion.div>

          <motion.div
            className="glass relative mx-auto w-full max-w-md overflow-hidden p-5 shadow-glow"
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            aria-hidden
          >
            <div className="mb-4 flex items-center justify-between text-xs text-muted">
              <span>Sample report</span>
              <span className="rounded-full bg-warning/15 px-2 py-0.5 text-warning">Illustration</span>
            </div>
            <p className="font-display text-lg font-semibold">Washing machine not draining</p>
            <div className="mt-4 space-y-3">
              {[["Blocked drain filter", 82], ["Kinked drain hose", 55], ["Worn drain pump", 38]].map(([name, pct]) => (
                <div key={name as string}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{name}</span>
                    <span className="text-muted">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-primary to-cyan" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-ink/90">
              Safe first check: unplug the machine, then clean the external drain filter.
            </p>
            {!reduce && <div className="pointer-events-none absolute inset-x-0 h-0.5 animate-scan bg-gradient-to-r from-transparent via-cyan to-transparent opacity-70" />}
          </motion.div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold sm:text-3xl">Everything you need before you spend</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass p-5 transition hover:border-primary/40">
              <Icon className="mb-3 h-5 w-5 text-primary" aria-hidden />
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="glass p-5">
              <span className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{i + 1}</span>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="about" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-14 text-center sm:px-6">
        <h2 className="text-2xl font-semibold sm:text-3xl">Why RepairLens exists</h2>
        <p className="mt-4 text-muted">
          Too many working devices are thrown away because a fault is confusing, a quote is hard to read, or nobody knows if a repair is worth it.
          RepairLens helps people understand the problem and their options so they can make safer, better-informed decisions. It supports a wide range of
          devices, but diagnosis quality varies: for unusual devices we say so and keep our confidence low.
        </p>
        <div className="mt-8">
          <LinkButton to="/signup">Create your free account</LinkButton>
        </div>
      </section>
    </>
  );
}
