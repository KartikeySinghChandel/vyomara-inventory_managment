import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Barcode,
  Boxes,
  Check,
  ChevronDown,
  Factory,
  Layers,
  MessageCircle,
  Package,
  Receipt,
  ShieldCheck,
  Upload,
  Warehouse,
} from 'lucide-react';

type PlanPlatform = 'combo' | 'desktop' | 'mobile';

const PRICING_BY_PLATFORM: Record<
  PlanPlatform,
  {
    label: string;
    subtitle: string;
    beginner: { price: string; gstNote: string };
    silver: { price: string; gstNote: string };
    gold: { price: string; gstNote: string };
  }
> = {
  combo: {
    label: 'Desktop + Mobile',
    subtitle: 'Sync across PC and phone in real time',
    beginner: { price: '₹2,199', gstNote: '+ 18% GST · billed yearly' },
    silver: { price: '₹4,399', gstNote: '+ 18% GST · billed yearly' },
    gold: { price: '₹4,799', gstNote: '+ 18% GST · billed yearly' },
  },
  desktop: {
    label: 'Desktop Only',
    subtitle: 'Full web & desktop ERP experience',
    beginner: { price: '₹1,899', gstNote: '+ 18% GST · billed yearly' },
    silver: { price: '₹3,799', gstNote: '+ 18% GST · billed yearly' },
    gold: { price: '₹4,099', gstNote: '+ 18% GST · billed yearly' },
  },
  mobile: {
    label: 'Mobile Only',
    subtitle: 'Fast on-the-go stock & billing app',
    beginner: { price: '₹349', gstNote: 'billed yearly' },
    silver: { price: '₹699', gstNote: 'billed yearly' },
    gold: { price: '₹799', gstNote: 'billed yearly' },
  },
};

const FEATURES = [
  {
    icon: Package,
    title: 'Real-Time Stock Tracking',
    desc: 'Inventory auto-updates the instant a purchase bill, sales invoice, transfer, or build order is saved.',
  },
  {
    icon: AlertTriangle,
    title: 'Low Stock Alerts',
    desc: 'Set minimum stock thresholds per item and get immediate visual alerts before best-sellers run out.',
  },
  {
    icon: Warehouse,
    title: 'Multi-Godown & Transfers',
    desc: 'Track exact quantities across multiple warehouses and move stock atomically between locations.',
  },
  {
    icon: Layers,
    title: 'Batch, Serial & Expiry (FEFO)',
    desc: 'Track lot numbers, manufacturing/expiry dates, and IMEI/serial numbers to eliminate dead stock.',
  },
  {
    icon: Barcode,
    title: 'Barcode Studio & Scanner',
    desc: 'Generate scannable Code128 SVG labels, print sticker sheets, and scan items for instant stock in/out.',
  },
  {
    icon: Factory,
    title: 'Manufacturing & BOM',
    desc: 'Build multi-component Bill of Materials recipes and convert raw materials into finished goods in one click.',
  },
  {
    icon: Receipt,
    title: 'GST Billing & WhatsApp Share',
    desc: 'Generate GST-ready tax invoices and purchase bills, print cleanly, and share summaries on WhatsApp.',
  },
  {
    icon: Upload,
    title: 'Bulk CSV Import & Export',
    desc: 'Upload hundreds of SKUs from Excel or Google Sheets with live validation preview and duplicate handling.',
  },
  {
    icon: BarChart3,
    title: 'Ageing & Velocity Insights',
    desc: 'Spot fast-moving vs slow-moving items, 0–90+ day stock ageing, and godown-wise valuation reports.',
  },
  {
    icon: ShieldCheck,
    title: 'Custom Panels & Access Control',
    desc: 'Admin can create unlimited custom panels, assign exact module permissions, and manage user accounts.',
  },
];

const FAQS = [
  {
    q: 'Is there a free trial before I pay?',
    a: 'Yes! Every new account gets a full 15-day free trial with no credit card required. Explore stock tracking, GST billing, bulk CSV import, barcodes, and panels before choosing Beginner, Silver, or Gold.',
  },
  {
    q: 'How does Vyomara Inventory pricing compare to Vyapar?',
    a: 'Silver and Gold match Vyapar India plans exactly — Mobile ₹699/₹799, Desktop ₹3,799/₹4,099, and Desktop + Mobile ₹4,399/₹4,799 per year. Our Beginner plan is half the price of Silver in every section (₹349 Mobile, ₹1,899 Desktop, ₹2,199 Combo).',
  },
  {
    q: 'Can I import my existing items from Excel or another software?',
    a: 'Yes. Inside Items & Catalog, click Bulk Import to upload a CSV file or paste rows directly from Excel or Google Sheets. You can preview every row and choose whether to skip or update duplicate SKUs.',
  },
  {
    q: 'Can the Admin create separate staff panels with limited access?',
    a: 'Yes. Only the Admin sees the Panels & Access manager, where you can create custom panels (such as Accountant, Dispatch, or Godown Manager), pick exact module permissions with checkboxes, and assign accounts.',
  },
  {
    q: 'Do users see a list of panels on the login screen?',
    a: 'No. Everyone signs in from one clean login page. The system detects which panel belongs to their email and password (or Gmail account) and opens only their permitted workspace.',
  },
  {
    q: 'What if a user forgets their password?',
    a: 'Click "Forgot password? Login with OTP" on the login page to verify with a 6-digit one-time password and optionally set a new password right away.',
  },
];

export const LandingPage: React.FC = () => {
  const [platform, setPlatform] = useState<PlanPlatform>('combo');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const currentPricing = PRICING_BY_PLATFORM[platform];

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur border-b border-line">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
              <Boxes className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[14px] font-semibold text-ink leading-tight">
                Vyomara Inventory
              </div>
              <div className="text-[10.5px] text-muted leading-tight">Vyomara ERP Suite</div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-ink-soft">
            <button onClick={() => scrollTo('features')} className="hover:text-ink transition">
              Features
            </button>
            <button onClick={() => scrollTo('how-it-works')} className="hover:text-ink transition">
              How It Works
            </button>
            <button onClick={() => scrollTo('pricing')} className="hover:text-ink transition">
              Pricing
            </button>
            <button onClick={() => scrollTo('faq')} className="hover:text-ink transition">
              FAQ
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/login" className="v-btn-secondary">
              Sign In
            </Link>
            <Link to="/login" className="v-btn-primary hidden sm:inline-flex">
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div
          className="absolute inset-0 opacity-[0.45] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(#E6E8EC 1px, transparent 1px), linear-gradient(90deg, #E6E8EC 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="v-badge-accent">Part of the Vyomara ERP Suite · 15-Day Free Trial</span>
            <h1 className="text-[34px] sm:text-[44px] font-semibold text-ink tracking-tight leading-[1.12]">
              Inventory management built for fast-growing businesses
            </h1>
            <p className="text-[15.5px] text-muted leading-relaxed max-w-xl">
              Track stock across multiple godowns in real time, bill with GST, scan barcodes,
              manage batches & expiry, run BOM manufacturing, and control team access with custom
              Admin panels — all in one clean workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/login" className="v-btn-primary px-5 py-2.5 text-[14px]">
                Start 15-Day Free Trial
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => scrollTo('pricing')}
                className="v-btn-secondary px-5 py-2.5 text-[14px]"
              >
                View Pricing
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[12.5px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-ok" /> 15 Days Free · No Card Needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-ok" /> GST Ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-ok" /> Bulk CSV Import
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-ok" /> Role-Based Panels
              </span>
            </div>
          </div>

          {/* Crisp IntelliCRM-style Live Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-line-strong bg-paper p-3 shadow-modal">
              <div className="rounded-lg bg-surface border border-line overflow-hidden">
                {/* Mock app topbar */}
                <div className="h-9 bg-paper border-b border-line px-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-danger/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-warn/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-ok/70" />
                  </div>
                  <span className="text-[11px] font-mono text-muted">
                    vyomara-inventory.app
                  </span>
                  <span className="text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-ok-soft text-ok">
                    Live Sync
                  </span>
                </div>

                {/* Mock KPI grid */}
                <div className="p-4 space-y-3.5">
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Stock Value', val: '₹3,92,670', cls: 'text-ink' },
                      { label: 'Active Units', val: '912 PCS', cls: 'text-ink' },
                      { label: 'Low Stock', val: '4 Alerts', cls: 'text-warn' },
                    ].map((k) => (
                      <div key={k.label} className="rounded-lg border border-line p-2.5 bg-paper/50">
                        <div className="text-[10.5px] text-muted">{k.label}</div>
                        <div className={`text-[14px] font-mono font-semibold mt-0.5 ${k.cls}`}>
                          {k.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Mock table rows */}
                  <div className="border border-line rounded-lg overflow-hidden text-[11.5px]">
                    <div className="bg-paper px-3 py-1.5 border-b border-line flex justify-between text-muted font-semibold uppercase text-[10px]">
                      <span>Item</span>
                      <span>Stock · Status</span>
                    </div>
                    {[
                      { name: 'Thermal Receipt Printer 80mm', qty: '27 PCS', badge: 'Healthy', tone: 'v-badge-ok' },
                      { name: 'Wireless Barcode Scanner 2D', qty: '10 PCS', badge: 'Low Stock', tone: 'v-badge-warn' },
                      { name: 'Thermal Paper Roll 80×65mm', qty: '65 BOX', badge: 'Healthy', tone: 'v-badge-ok' },
                      { name: 'Industrial 4G LTE Router', qty: '0 PCS', badge: 'Out of Stock', tone: 'v-badge-danger' },
                    ].map((r) => (
                      <div
                        key={r.name}
                        className="px-3 py-2 border-b last:border-b-0 border-line flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-ink truncate">{r.name}</span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-muted">{r.qty}</span>
                          <span className={r.tone}>{r.badge}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-ok" />
                      WhatsApp invoices & challans enabled
                    </span>
                    <span className="font-mono">3 Godowns</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-line bg-paper">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { num: '10+', label: 'Integrated ERP Modules' },
            { num: 'Unlimited', label: 'Godowns & Custom Panels' },
            { num: 'Code128', label: 'Barcode Labels & Scanner' },
            { num: '100%', label: 'Real-Time Ledger Accuracy' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-[24px] font-semibold font-mono text-ink tracking-tight">
                {stat.num}
              </div>
              <div className="text-[12.5px] text-muted mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <span className="v-badge-neutral mb-2.5">Complete Feature Suite</span>
          <h2 className="text-[28px] sm:text-[32px] font-semibold text-ink tracking-tight">
            Everything you need to replace manual stock registers
          </h2>
          <p className="text-[14.5px] text-muted mt-2">
            Designed with every workflow Indian retailers, wholesalers, distributors, and
            manufacturers depend on — in the crisp Vyomara IntelliCRM interface.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="v-card p-5 hover:border-line-strong transition">
                <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-3.5">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-[14.5px] font-semibold text-ink">{feat.title}</h3>
                <p className="text-[13px] text-muted mt-1.5 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-line bg-surface">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-[26px] sm:text-[30px] font-semibold text-ink tracking-tight">
              Up and running in 3 simple steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Import Your Catalog',
                desc: 'Add items manually or bulk import hundreds of SKUs via CSV / Excel with opening stock mapped straight to your godowns.',
              },
              {
                step: '02',
                title: 'Assign Team Panels',
                desc: 'Create custom panels inside Admin → Panels & Access and pick the exact modules each staff member can use.',
              },
              {
                step: '03',
                title: 'Bill, Transfer & Analyze',
                desc: 'Issue GST invoices, run BOM production, transfer between godowns, and monitor ageing & fast-moving reports live.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-line bg-paper p-6">
                <span className="font-mono text-[12px] font-semibold text-accent">
                  STEP {item.step}
                </span>
                <h3 className="text-[16px] font-semibold text-ink mt-2">{item.title}</h3>
                <p className="text-[13px] text-muted mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section — Matched to Vyapar India Pricing */}
      <section id="pricing" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="v-badge-ok mb-2.5">15-Day Free Trial · No Credit Card Required</span>
          <h2 className="text-[28px] sm:text-[34px] font-semibold text-ink tracking-tight">
            Simple yearly plans for every business size
          </h2>
          <p className="text-[14.5px] text-muted mt-2">
            Try everything free for 15 days. Continue on Beginner (half the price of Silver), or
            upgrade to Silver & Gold matched to Vyapar India yearly pricing.
          </p>

          {/* Platform Toggle */}
          <div className="inline-flex rounded-xl bg-well p-1 mt-6 border border-line">
            {(['combo', 'desktop', 'mobile'] as PlanPlatform[]).map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p)}
                className={`px-3.5 py-2 rounded-lg text-[12.5px] font-medium transition ${
                  platform === p
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {PRICING_BY_PLATFORM[p].label}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-muted mt-2">{currentPricing.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* Beginner Plan (Half of Silver) */}
          <div className="v-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-ink">Beginner</h3>
                <span className="v-badge-neutral">{currentPricing.label}</span>
              </div>
              <p className="text-[12.5px] text-muted mt-1">
                Essential inventory & GST billing for small shops getting started.
              </p>
              <div className="mt-5 pb-5 border-b border-line">
                <span className="text-[32px] font-semibold font-mono text-ink">
                  {currentPricing.beginner.price}
                </span>
                <span className="text-[12.5px] text-muted ml-1.5">/ year</span>
                <div className="text-[11px] text-muted mt-0.5">
                  {currentPricing.beginner.gstNote}
                </div>
              </div>
              <ul className="space-y-2.5 mt-5 text-[13px] text-ink-soft">
                {[
                  '1 Business / Company',
                  'Basic Items & Stock Tracking',
                  'Low Stock Alerts',
                  'GST Sales & Purchase Bills',
                  'Bulk CSV Import & Export',
                  'Local Backup & Restore',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-ok shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/login" className="v-btn-secondary w-full mt-7 py-2.5">
              Start 15-Day Free Trial
            </Link>
            <p className="text-center text-[11px] text-muted mt-2">
              15 days free · No card required
            </p>
          </div>

          {/* Silver Plan */}
          <div className="v-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-ink">Silver Plan</h3>
                <span className="v-badge-neutral">{currentPricing.label}</span>
              </div>
              <p className="text-[12.5px] text-muted mt-1">
                Ideal for growing retail stores & single-team distributors.
              </p>
              <div className="mt-5 pb-5 border-b border-line">
                <span className="text-[32px] font-semibold font-mono text-ink">
                  {currentPricing.silver.price}
                </span>
                <span className="text-[12.5px] text-muted ml-1.5">/ year</span>
                <div className="text-[11px] text-muted mt-0.5">
                  {currentPricing.silver.gstNote}
                </div>
              </div>
              <ul className="space-y-2.5 mt-5 text-[13px] text-ink-soft">
                {[
                  'Up to 3 Companies / Firms',
                  'Real-Time Stock & Godown Transfers',
                  'Barcode Generation & Quick Scanner',
                  'Batch, Serial & Expiry (FEFO) Tracking',
                  'Stock Ageing & Fast/Slow Reports',
                  '10 E-Way Bills / month included',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/login" className="v-btn-primary w-full mt-7 py-2.5">
              Start 15-Day Free Trial
            </Link>
            <p className="text-center text-[11px] text-muted mt-2">
              15 days free · No card required
            </p>
          </div>

          {/* Gold Plan */}
          <div className="v-card p-6 border-2 border-accent flex flex-col justify-between relative shadow-pop">
            <span className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-accent text-white text-[11px] font-semibold">
              Most Popular
            </span>
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-ink">Gold Plan</h3>
                <span className="v-badge-accent">{currentPricing.label}</span>
              </div>
              <p className="text-[12.5px] text-muted mt-1">
                Complete power for multi-godown businesses & manufacturers.
              </p>
              <div className="mt-5 pb-5 border-b border-line">
                <span className="text-[32px] font-semibold font-mono text-ink">
                  {currentPricing.gold.price}
                </span>
                <span className="text-[12.5px] text-muted ml-1.5">/ year</span>
                <div className="text-[11px] text-muted mt-0.5">
                  {currentPricing.gold.gstNote}
                </div>
              </div>
              <ul className="space-y-2.5 mt-5 text-[13px] text-ink-soft">
                {[
                  'Up to 5 Companies / Firms',
                  'Unlimited Custom Panels & Permissions',
                  'Full Manufacturing & BOM Build Orders',
                  'Unlimited E-Way Bills & Data Restores',
                  'WhatsApp Connect & Invoice Sharing',
                  'Tally / CSV Exports & Priority Support',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-ok shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/login" className="v-btn-accent w-full mt-7 py-2.5">
              Start 15-Day Free Trial <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <p className="text-center text-[11px] text-muted mt-2">
              15 days free · Cancel anytime
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-line bg-surface">
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-[26px] font-semibold text-ink tracking-tight text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="rounded-xl border border-line bg-paper overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-medium text-[14px] text-ink"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-muted shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[13px] text-muted leading-relaxed border-t border-line/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl bg-primary text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight">
              Start your 15-day free trial today
            </h2>
            <p className="text-[14px] text-white/70 mt-2">
              Sign in with your assigned Vyomara account to start your 15-day free trial — no credit card required.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/login" className="v-btn-accent px-5 py-2.5 text-[14px]">
              Start 15-Day Free Trial <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-muted">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-white">
              <Boxes className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-ink">Vyomara Inventory</span>
            <span>· Vyomara Technologies Pvt. Ltd.</span>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={() => scrollTo('features')} className="hover:text-ink">
              Features
            </button>
            <button onClick={() => scrollTo('pricing')} className="hover:text-ink">
              Pricing
            </button>
            <Link to="/login" className="hover:text-ink">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
