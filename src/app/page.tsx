'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import CountUp from '@/components/count-up';
import { 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  FileText,
  Search, 
  Compass,
  FileSpreadsheet,
  Lock,
  Percent
} from 'lucide-react';

export default function Home() {
  const stats = [
    { label: 'Opportunities Indexed', end: 1200, prefix: '', suffix: '+', decimals: 0, icon: Search },
    { label: 'Central & State Cover', end: 36, prefix: '', suffix: ' Portals', decimals: 0, icon: Compass },
    { label: 'Rule Verification', end: 24, prefix: 'Every ', suffix: ' Hours', decimals: 0, icon: ShieldCheck },
  ];

  const trustFactors = [
    {
      title: 'Official Notification Sourcing',
      description: 'Every rule condition in our database is mapped directly to scanned central gazette items and official state scholarship notifications.',
      icon: FileSpreadsheet,
    },
    {
      title: 'Transparent Matching Logic',
      description: 'We show you exactly which age, location, and income criteria you satisfy. No black-box AI guessing, just absolute compliance.',
      icon: Percent,
    },
    {
      title: 'No Broker Commissions',
      description: 'Our service is completely free and public-spirited. We direct you straight to official government portals with zero commissions or fees.',
      icon: ShieldCheck,
    },
    {
      title: 'Privacy-First Profile Control',
      description: 'Your family income, category, and demographic details remain stored in your local browser cache. We never resell your profile.',
      icon: Lock,
    }
  ];

  const features = [
    {
      title: '1. DigiLocker Document Verification',
      description: 'Connect and authenticate your income, caste, and residency certificates via DigiLocker. Pre-verifying documents maximizes your application approval odds.',
      icon: FileText,
      color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
    },
    {
      title: '2. Eligibility Discovery Engine',
      description: 'Input your 5 core profile attributes. Our rules compiler scans hundreds of active schemes to calculate which benefits you can unlock.',
      icon: Sparkles,
      color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
    },
    {
      title: '3. Guided Application Assistant',
      description: 'Receive step-by-step guidance, pre-filled compliance checks, and clear document packaging checklists to make your official portal filing seamless.',
      icon: ShieldCheck,
      color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/30'
    }
  ];

  const popularSchemes = [
    {
      title: 'PM Yashasvi Financial Aid Scheme',
      value: '₹1,25,000 / yr',
      category: 'Scholarship',
      tag: 'OBC / EBC / DNT Students',
      source: 'Ministry of Social Justice & Empowerment'
    },
    {
      title: 'Pragati Technical Degree Grant for Girls',
      value: '₹50,000 / yr',
      category: 'Scholarship',
      tag: 'Female Engineering Students',
      source: 'AICTE'
    },
    {
      title: 'Post-Matric Tuition Waiver for SC',
      value: 'Full Tuition Waiver',
      category: 'Scholarship',
      tag: 'SC College Students',
      source: 'Ministry of Social Justice & Empowerment'
    }
  ];

  const scrollToSchemes = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('popular-schemes');
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative flex-grow flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center overflow-hidden">
        {/* Background gradient shapes */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-10 right-10 h-60 w-60 bg-emerald-500/5 rounded-full blur-3xl -z-10" />

        <div className="max-w-4xl space-y-8 animate-fade-in-up">
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary border border-border px-3 py-1 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 fill-indigo-500" />
            <span>Opportunity Copilot India • One Profile → Every Opportunity</span>
          </div>
 
          {/* Outcomes-focused Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.15]">
            Find ₹ Lakhs in Govt Jobs, Schemes, <br className="hidden sm:inline" />
            Scholarships & Subsidies <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-indigo-500 dark:from-indigo-400 dark:to-indigo-300">You Are Eligible For</span>
          </h1>
 
          {/* Subheading */}
          <p className="max-w-3xl mx-auto text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
            Tell us your state, age, education, and social category. Instantly discover central & state government jobs, welfare schemes, student scholarships, fellowships, and startup grants you qualify for.
          </p>

          {/* Call-to-actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/onboarding"
              className="w-full sm:w-auto rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-bold px-8 py-3.5 text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/25 transition-all duration-200 active:scale-98 cursor-pointer"
            >
              Find My Benefits <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#popular-schemes"
              onClick={scrollToSchemes}
              className="w-full sm:w-auto rounded-lg border border-border bg-card hover:bg-secondary text-foreground font-bold px-8 py-3.5 text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
            >
              See Example Results
            </a>
          </div>
        </div>
      </section>

      {/* Believable Metrics Banner */}
      <section className="border-t border-b border-border/60 bg-secondary/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div key={idx} className="flex flex-col items-center p-4 bg-card border border-border/40 rounded-xl shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-2xl font-extrabold text-foreground tracking-tight">
                    <CountUp end={stat.end} prefix={stat.prefix} suffix={stat.suffix} decimals={stat.decimals} />
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground mt-1.5 uppercase tracking-wide">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 bg-secondary/5 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Why Citizens Trust Opportunity Copilot
            </h2>
            <p className="text-sm text-muted-foreground">
              A transparent, privacy-first registry designed to guide you straight to official benefits without middlemen.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {trustFactors.map((factor, idx) => {
              const Icon = factor.icon;
              return (
                <div key={idx} className="rounded-xl border border-border bg-card p-6 flex gap-4 shadow-2xs">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-foreground">{factor.title}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{factor.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Prioritized Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Three Steps to Secure Your Funding</h2>
          <p className="text-sm text-muted-foreground">
            We guide you from credential verification to eligibility matching and final readiness preparation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div 
                key={idx} 
                className="rounded-xl border border-border bg-card p-6 space-y-4 shadow-2xs hover:border-primary/30 transition-all duration-200"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${feat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-foreground">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Schemes Showcase */}
      <section id="popular-schemes" className="border-t border-border/40 py-20 bg-secondary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
                <Compass className="h-5 w-5 text-primary" /> Active Government Support Schemes
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Dozens of central and state support schemes are indexed daily. Discover yours today.
              </p>
            </div>
            <Link 
              href="/onboarding" 
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1.5 shrink-0"
            >
              Verify My Profile <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularSchemes.map((scheme, idx) => (
              <div 
                key={idx}
                className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs hover:shadow-md transition-all duration-200"
              >
                <div className="flex justify-between items-start">
                  <span className="inline-flex items-center rounded-md bg-secondary px-2.5 py-0.5 text-[9px] font-bold text-secondary-foreground uppercase">
                    {scheme.category}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">{scheme.value}</span>
                </div>
                
                <h3 className="font-bold text-foreground text-sm line-clamp-1">{scheme.title}</h3>
                
                <div className="h-px bg-border/40" />
                
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Source: <strong>{scheme.source}</strong></span>
                  <span className="font-semibold text-primary">Details →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DPDP Trust Banner */}
      <section className="border-t border-border/40 py-6 bg-secondary/5 text-center text-[10px] sm:text-xs text-muted-foreground font-semibold flex items-center justify-center gap-2">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span>Welfare Data Secured under the Digital Personal Data Protection (DPDP) Act, 2023 🇮🇳</span>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 py-8 bg-card mt-auto text-center text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p>© 2026 Government Opportunity Copilot (India). Sourced from official notification indexes.</p>
          <p className="font-mono text-[9px]">Verified Scheme Engine • Privacy Secured Local cache</p>
        </div>
      </footer>
    </div>
  );
}
