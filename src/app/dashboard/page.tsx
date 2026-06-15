'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { 
  getSavedProfile, 
  getSavedDocuments, 
  saveDocuments, 
  getSavedOpportunities, 
  saveSavedOpportunities 
} from '@/lib/profile-store';
import { getAllOpportunities } from '@/lib/opportunities-store';
import { evaluateEligibility } from '@/lib/engine';
import { UserProfile, Opportunity, MatchResult } from '@/lib/types';
import { 
  CheckSquare, 
  Square, 
  Calendar, 
  FileText, 
  Award, 
  Bookmark, 
  BookmarkCheck,
  TrendingUp, 
  AlertCircle, 
  MapPin, 
  DollarSign, 
  Sparkles, 
  ArrowRight,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [availableDocs, setAvailableDocs] = useState<string[]>([]);
  const [savedOppIds, setSavedOppIds] = useState<string[]>([]);
  const [matchedResults, setMatchedResults] = useState<(MatchResult & { opportunity: Opportunity })[]>([]);
  
  // DigiLocker simulation state
  const [verifyingDoc, setVerifyingDoc] = useState<string | null>(null);
  const [verifiedDocs, setVerifiedDocs] = useState<string[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const recalculateMatches = useCallback((userProfile: UserProfile, docs: string[]) => {
    const results = getAllOpportunities().map(opp => {
      const evaluation = evaluateEligibility(userProfile, opp, docs);
      return {
        ...evaluation,
        opportunity: opp
      };
    });

    // Sort opportunities:
    // 1. Eligible first (fully eligible and missing_documents)
    // 2. High match score first
    // 3. Deadline urgency
    const sorted = results.sort((a, b) => {
      const statusOrder: Record<string, number> = {
        eligible: 0,
        missing_documents: 1,
        nearly_eligible: 2,
        profile_incomplete: 3,
        ineligible: 4,
      };
      const orderA = statusOrder[a.status] ?? 5;
      const orderB = statusOrder[b.status] ?? 5;
      if (orderA !== orderB) return orderA - orderB;
      return b.matchScore - a.matchScore;
    });

    setMatchedResults(sorted);
  }, []);

  const handleVerifyDigiLocker = (docName: string) => {
    setVerifyingDoc(docName);
    timerRef.current = setTimeout(() => {
      setVerifyingDoc(null);
      setVerifiedDocs(prev => [...prev, docName]);
      
      if (!availableDocs.includes(docName)) {
        const updatedDocs = [...availableDocs, docName];
        setAvailableDocs(updatedDocs);
        saveDocuments(updatedDocs);
        
        const activeProfile = getSavedProfile();
        recalculateMatches(activeProfile, updatedDocs);
      }
    }, 1200);
  };

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const loadDashboardData = useCallback(() => {
    const activeProfile = getSavedProfile();
    const activeDocs = getSavedDocuments();
    const activeSaved = getSavedOpportunities();
    
    setProfile(activeProfile);
    setAvailableDocs(activeDocs);
    setSavedOppIds(activeSaved);

    recalculateMatches(activeProfile, activeDocs);
  }, [recalculateMatches]);

  // On mount, pull profile, documents, and bookmarks
  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboardData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboardData]);

  const toggleDocument = (docName: string) => {
    const updatedDocs = availableDocs.includes(docName)
      ? availableDocs.filter(d => d !== docName)
      : [...availableDocs, docName];
    
    setAvailableDocs(updatedDocs);
    saveDocuments(updatedDocs);
    
    if (profile) {
      recalculateMatches(profile, updatedDocs);
    }
  };

  const toggleSaveOpportunity = (oppId: string, e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating card
    const updatedSaved = savedOppIds.includes(oppId)
      ? savedOppIds.filter(id => id !== oppId)
      : [...savedOppIds, oppId];
    
    setSavedOppIds(updatedSaved);
    saveSavedOpportunities(updatedSaved);
  };

  // Extract all unique required documents across all loaded opportunities
  const allPossibleDocs = Array.from(
    new Set(getAllOpportunities().flatMap(opp => opp.requiredDocuments))
  ).sort();

  // Format currency helper
  const formatINR = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // Format date helper
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getDaysRemaining = (isoString: string) => {
    const diffTime = new Date(isoString).getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} days left` : 'Expired';
  };

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center space-y-4">
            <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-muted-foreground text-sm font-medium">Loading your copilot dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Core profile completeness evaluation:
  const hasState = !!profile.state && profile.state !== '';
  const hasAge = typeof profile.age === 'number' && profile.age > 0;
  const hasEdu = !!profile.educationLevel && profile.educationLevel !== '';
  const hasCat = !!profile.category && profile.category !== '';
  const hasInc = typeof profile.familyIncome === 'number' && profile.familyIncome >= 0;

  const isProfileIncomplete = !hasState || !hasAge || !hasEdu || !hasCat || !hasInc;

  const matchedOpps = matchedResults.filter(r => r.status !== 'ineligible' && r.status !== 'profile_incomplete');
  const matchedRequiredDocs = Array.from(
    new Set(matchedOpps.flatMap(r => r.opportunity.requiredDocuments))
  ).sort();
  const documentListToEvaluate = matchedRequiredDocs.length > 0 ? matchedRequiredDocs : allPossibleDocs;

  const verifiedCount = documentListToEvaluate.filter(doc => availableDocs.includes(doc)).length;
  const docCompletionRatio = documentListToEvaluate.length > 0 ? verifiedCount / documentListToEvaluate.length : 0;
  
  const completedFieldsCount = [hasState, hasAge, hasEdu, hasCat, hasInc].filter(Boolean).length;
  const baseScore = completedFieldsCount * 10; // Up to 50%
  const profileCompletion = Math.round(baseScore + (isProfileIncomplete ? 0 : docCompletionRatio * 50));

  const missingDocsCount = documentListToEvaluate.filter(doc => !availableDocs.includes(doc)).length;

  const appReadiness = profileCompletion >= 90 ? 'High' : profileCompletion >= 65 ? 'Medium' : 'Low';

  // Money calculations:
  // "Potential Benefits Available" - Total benefits where status is eligible, missing_documents, or nearly_eligible
  const activeOpportunities = matchedResults.filter(r => r.status === 'eligible' || r.status === 'missing_documents' || r.status === 'nearly_eligible');
  const potentialBenefitsAvailable = activeOpportunities.reduce((sum, r) => sum + r.opportunity.estimatedBenefitValue, 0);
  const potentialBenefitsCount = activeOpportunities.length;

  // "Potential Benefits You Can Unlock" - Total benefits where status is missing_documents or nearly_eligible (locked by docs/minor parameters)
  const potentialBenefitsLocked = matchedResults
    .filter(r => r.status === 'missing_documents' || r.status === 'nearly_eligible')
    .reduce((sum, r) => sum + r.opportunity.estimatedBenefitValue, 0);

  // "Potential Annual Support" - Total benefits where status is eligible (fully unlocked!)
  const potentialAnnualSupport = matchedResults
    .filter(r => r.status === 'eligible')
    .reduce((sum, r) => sum + r.opportunity.estimatedBenefitValue, 0);

  const missingProfileFields = [];
  if (!hasState) missingProfileFields.push('State of Residence');
  if (!hasAge) missingProfileFields.push('Age Verification');
  if (!hasEdu) missingProfileFields.push('Education Level');
  if (!hasCat) missingProfileFields.push('Social Category (Caste)');
  if (!hasInc) missingProfileFields.push('Family Income Details');

  const missingDocsList = documentListToEvaluate.filter(doc => !availableDocs.includes(doc));
  const allMissingItems = [...missingProfileFields, ...missingDocsList];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'eligible':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-500/20">
            Eligible
          </span>
        );
      case 'missing_documents':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400 border border-amber-500/20">
            Missing Documents
          </span>
        );
      case 'nearly_eligible':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400 border border-blue-500/20">
            Nearly Eligible
          </span>
        );
      case 'profile_incomplete':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black bg-zinc-100 text-zinc-800 dark:bg-zinc-500/10 dark:text-zinc-400 border border-zinc-500/20">
            Profile Incomplete
          </span>
        );
      case 'ineligible':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400 border border-red-500/20">
            Not Eligible
          </span>
        );
      default:
        return null;
    }
  };

  const handleCardClick = (oppSlug: string, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    // Prevent routing if user clicks an interactive sub-element (buttons or links)
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    router.push(`/opportunities/${oppSlug}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in-up">
        {/* Header Hero Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border/60 pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
              Financial Opportunities Dashboard <Sparkles className="h-5 w-5 text-indigo-500 fill-indigo-500 animate-pulse-slow" />
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Personalized direct benefit transfers, subsidies, and grants for <span className="font-semibold text-foreground">{profile.name}</span>.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/onboarding" className="text-xs font-bold text-primary hover:underline bg-secondary/80 px-3.5 py-2 rounded-lg border border-border">
              Modify Core Profile
            </Link>
          </div>
        </div>

        {/* Top Summary Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Potential Benefits Available */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
            <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Potential Benefits Available</span>
            <div className="text-xl sm:text-2xl font-black text-foreground">
              {formatINR(potentialBenefitsAvailable)}
            </div>
            <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Across {potentialBenefitsCount} Opportunities
            </span>
          </div>
 
          {/* Card 2: Profile Completion */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
            <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Profile Completion</span>
            <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
              {profileCompletion}%
            </div>
            <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
              <div className="bg-indigo-600 h-full transition-all duration-500" style={{ width: `${profileCompletion}%` }} />
            </div>
          </div>
 
          {/* Card 3: Missing Documents */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
            <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Missing Documents</span>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-500">
              {missingDocsCount} Remaining
            </div>
            <span className="block text-[10px] text-muted-foreground font-medium">
              Verify via DigiLocker below
            </span>
          </div>
 
          {/* Card 4: Application Readiness */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
            <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Application Readiness</span>
            <div className={`text-xl sm:text-2xl font-black ${
              appReadiness === 'High' ? 'text-emerald-600' : appReadiness === 'Medium' ? 'text-amber-600' : 'text-red-600'
             }`}>
              {appReadiness}
            </div>
            <span className="block text-[10px] text-muted-foreground font-medium">
              {appReadiness === 'High' ? 'Ready to apply now' : 'Verify missing docs to unlock'}
            </span>
          </div>
        </div>
 
        {/* Opportunity Breakdown Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-border/40 pt-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Scholarships</span>
              <span className="text-sm font-extrabold text-foreground">
                {activeOpportunities.filter(r => r.opportunity.category === 'Scholarship' || r.opportunity.category === 'Fellowship').length} Matches
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex items-center gap-3">
            <span className="text-2xl">💼</span>
            <div>
              <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Govt Jobs</span>
              <span className="text-sm font-extrabold text-foreground">
                {activeOpportunities.filter(r => r.opportunity.category === 'Government Job').length} Matches
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex items-center gap-3">
            <span className="text-2xl">🏛</span>
            <div>
              <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Govt Schemes</span>
              <span className="text-sm font-extrabold text-foreground">
                {activeOpportunities.filter(r => r.opportunity.category === 'Government Scheme' || r.opportunity.category === 'Pension Scheme' || r.opportunity.category === 'Skill Program').length} Matches
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex items-center gap-3">
            <span className="text-2xl">🚜</span>
            <div>
              <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Subsidies & Grants</span>
              <span className="text-sm font-extrabold text-foreground">
                {activeOpportunities.filter(r => r.opportunity.category === 'Subsidy' || r.opportunity.category === 'Startup Grant').length} Matches
              </span>
            </div>
          </div>
        </div>
 
        {/* Money Focus Banner */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gradient-to-r from-emerald-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-15 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />
          <div className="space-y-2.5">
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-200 bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-400/20 inline-block">
              Direct Benefit Transfer (DBT) Potential
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">{formatINR(potentialAnnualSupport)}<span className="text-lg font-normal"> / year</span></h2>
            <p className="text-xs text-indigo-100 font-medium max-w-md leading-relaxed">
              Your active annual support based on eligible government schemes. Apply now to route these funds directly to your bank account.
            </p>
          </div>
          
          <div className="flex flex-col justify-between items-start md:items-end gap-4 border-t border-white/10 md:border-t-0 md:border-l md:pl-6 pt-4 md:pt-0">
            <div className="space-y-1 text-left md:text-right">
              <span className="text-xs font-bold text-indigo-200">Potential Benefits You Can Unlock</span>
              <div className="text-2xl sm:text-3xl font-black text-amber-300">+{formatINR(potentialBenefitsLocked)}</div>
              <p className="text-[10px] text-indigo-100">
                Unlock by completing profile details and uploading missing certificates via DigiLocker.
              </p>
            </div>
            
            <a 
              href="#opportunities-section"
              className="rounded-lg bg-white text-indigo-900 px-4 py-2.5 text-xs font-black shadow-md hover:bg-indigo-50 active:scale-95 transition-all"
            >
              Unlock My Benefits Now →
            </a>
          </div>
        </div>

        {/* 3-Column Layout */}
        <div id="opportunities-section" className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Left Column: Documents & Profile Checklist */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Profile Health System Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs relative overflow-hidden bg-gradient-to-br from-indigo-500/5 to-transparent">
              <h3 className="font-bold text-foreground text-sm uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-indigo-500" /> Profile Readiness Health
              </h3>
              
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="relative flex items-center justify-center shrink-0">
                  <svg className="w-16 h-16 transform -rotate-90">
                    <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="4" className="text-secondary" fill="transparent" />
                    <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="4" className="text-indigo-600 transition-all duration-500" fill="transparent"
                      strokeDasharray={2 * Math.PI * 26}
                      strokeDashoffset={2 * Math.PI * 26 * (1 - profileCompletion / 100)} />
                  </svg>
                  <span className="absolute text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{profileCompletion}%</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Benefits Locked</span>
                  <span className="text-lg font-black text-amber-600 dark:text-amber-500">{formatINR(potentialBenefitsLocked)}</span>
                </div>
              </div>

              {allMissingItems.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Resolve to Unlock Benefits:</span>
                  <ul className="space-y-1.5">
                    {allMissingItems.map(item => (
                      <li key={item} className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span className="font-medium">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2.5 text-center">
                  🎉 Profile is 100% complete! No missing credentials.
                </div>
              )}
            </div>

            {/* Profile Overview Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Profile Overview</h3>
                <Link href="/onboarding" className="text-xs font-semibold text-primary hover:underline">
                  Edit
                </Link>
              </div>
              
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-muted-foreground w-16">Age:</span>
                  <span className="font-semibold text-foreground">{profile.age} Years</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-muted-foreground w-16">State:</span>
                  <span className="font-semibold text-foreground line-clamp-1">{profile.state}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-muted-foreground w-16">Category:</span>
                  <span className="font-semibold text-foreground">{profile.category}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-muted-foreground w-16">Income:</span>
                  <span className="font-semibold text-foreground">{formatINR(profile.familyIncome)}/yr</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-muted-foreground w-16">Education:</span>
                  <span className="font-semibold text-foreground line-clamp-1">{profile.educationLevel} ({profile.currentCourse})</span>
                </div>
              </div>
            </div>

            {/* Document Checklist Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-5 w-5 text-indigo-500" />
                <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Required Certificates</h3>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">
                Verify certificates via DigiLocker. Matches recalculate instantly upon verification.
              </p>

              <div className="space-y-2.5">
                {allPossibleDocs.map(doc => {
                  const hasDoc = availableDocs.includes(doc);
                  const isVerifying = verifyingDoc === doc;
                  const isVerified = verifiedDocs.includes(doc) || (hasDoc && !isVerifying);
                  
                  return (
                    <div
                      key={doc}
                      className="flex flex-col gap-1.5 p-2.5 rounded-lg border border-border bg-background hover:bg-secondary/20 transition-all duration-200"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-semibold text-foreground pr-2">{doc}</span>
                        <button
                          onClick={() => toggleDocument(doc)}
                          type="button"
                          className="text-muted-foreground hover:text-foreground focus:outline-none cursor-pointer"
                        >
                          {hasDoc ? (
                            <CheckSquare className="h-4 w-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-muted-foreground shrink-0" />
                          )}
                        </button>
                      </div>
                      
                      {/* DigiLocker Button/Badge */}
                      <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10px]">
                        {isVerifying ? (
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1 animate-pulse">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-ping" />
                            Connecting DigiLocker...
                          </span>
                        ) : isVerified && hasDoc ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1.5 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/20">
                            Verified DigiLocker 🇮🇳
                          </span>
                        ) : (
                          <button
                            onClick={() => handleVerifyDigiLocker(doc)}
                            type="button"
                            className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold hover:underline cursor-pointer"
                          >
                            Verify with DigiLocker →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Center Column: Matched Opportunities list */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" /> Matched Opportunities
              </h2>
              <span className="text-xs font-semibold text-muted-foreground">{activeOpportunities.length} Active Matches</span>
            </div>

            {matchedResults.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-4">
                <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto" />
                <h3 className="font-bold text-foreground text-lg">No matches found</h3>
                <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                  Try revising your onboarding profile details or toggle documents in the checklist on the left.
                </p>
                <Link 
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/20"
                >
                  Edit Profile <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {matchedResults.map(({ opportunity: opp, isEligible, status, missingDocuments }) => {
                  const isSaved = savedOppIds.includes(opp.id);
                  
                  // Status-based color borders
                  const getBorderColor = (s: string) => {
                    switch (s) {
                      case 'eligible': return 'bg-emerald-500';
                      case 'missing_documents': return 'bg-amber-500';
                      case 'nearly_eligible': return 'bg-blue-500';
                      case 'profile_incomplete': return 'bg-zinc-400 dark:bg-zinc-600';
                      case 'ineligible': return 'bg-red-500';
                      default: return 'bg-zinc-300';
                    }
                  };
                  
                  return (
                    <div
                      key={opp.id}
                      onClick={(e) => handleCardClick(opp.slug, e)}
                      className="block rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:border-primary/40 hover:shadow-md hover:translate-y-[-2px] relative overflow-hidden group cursor-pointer"
                    >
                      {/* Left color bar based on match status */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-all duration-200 ${getBorderColor(status)}`} />

                      <div className="space-y-3.5">
                        {/* Upper row */}
                        <div className="flex items-start justify-between gap-4 pl-1.5">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                                {opp.category}
                              </span>
                              
                              <a 
                                href={opp.officialSourceLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 text-[11px] font-semibold"
                              >
                                {opp.source}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                            
                            <h3 className="text-base sm:text-lg font-bold text-foreground mt-1.5 group-hover:text-primary transition-colors line-clamp-1">
                              <Link href={`/opportunities/${opp.slug}`}>
                                {opp.title}
                              </Link>
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {/* Clear State Badge */}
                            <div>
                              {getStatusBadge(status)}
                            </div>

                            {/* Bookmark Button */}
                            <button
                              onClick={(e) => toggleSaveOpportunity(opp.id, e)}
                              type="button"
                              className="text-muted-foreground hover:text-indigo-600 focus:outline-none p-1 rounded-md hover:bg-secondary/80 transition-colors"
                              aria-label={isSaved ? 'Unsave opportunity' : 'Save opportunity'}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="h-5 w-5 text-indigo-600" />
                              ) : (
                                <Bookmark className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 pl-1.5 leading-relaxed">
                          {opp.shortDescription}
                        </p>

                        {/* Required Documents check indicator */}
                        <div className="space-y-1.5 pl-1.5 pt-1.5">
                          <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Required Certificates Checklist</span>
                          <div className="flex flex-wrap gap-1.5">
                            {opp.requiredDocuments.map(doc => {
                              const isDocAvailable = availableDocs.includes(doc);
                              return (
                                <span 
                                  key={doc} 
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                    isDocAvailable 
                                      ? 'bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' 
                                      : 'bg-zinc-500/5 text-zinc-500 border-zinc-500/15'
                                  }`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${isDocAvailable ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                                  {doc}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Mid Row: Info Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-border/40 pt-3.5 pl-1.5 text-xs">
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <DollarSign className="h-4 w-4 text-emerald-500" />
                            <div>
                              <span className="block text-[9px] uppercase font-bold text-muted-foreground/85 tracking-wider">Direct Benefit Value</span>
                              <span className="font-extrabold text-foreground">{formatINR(opp.estimatedBenefitValue)}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Calendar className="h-4 w-4 text-indigo-500" />
                            <div>
                              <span className="block text-[9px] uppercase font-bold text-muted-foreground/85 tracking-wider">Deadline</span>
                              <span className="font-semibold text-foreground">{formatDate(opp.deadline)}</span>
                            </div>
                          </div>

                          <div className="hidden sm:flex items-center gap-1.5 text-muted-foreground">
                            <MapPin className="h-4 w-4 text-amber-500" />
                            <div>
                              <span className="block text-[9px] uppercase font-bold text-muted-foreground/85 tracking-wider">Applicable State</span>
                              <span className="font-semibold text-foreground line-clamp-1">
                                {opp.eligibilityRules.state ? opp.eligibilityRules.state.val : 'All India'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Unmet checklist flags */}
                        {isEligible && missingDocuments.length > 0 && (
                          <div className="mt-2 pl-1.5 flex items-start gap-1.5 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5">
                            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                            <div className="text-[11px]">
                              <span className="font-bold text-amber-800 dark:text-amber-400">Missing documents required: </span>
                              <span className="text-muted-foreground">{missingDocuments.join(', ')}</span>
                            </div>
                          </div>
                        )}
                        
                        {status === 'ineligible' && (
                          <div className="mt-2 pl-1.5 flex items-start gap-1.5 bg-red-500/5 border border-red-500/20 rounded-lg p-2.5">
                            <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                            <div className="text-[11px]">
                              <span className="font-bold text-red-800 dark:text-red-400">Ineligible: </span>
                              <span className="text-muted-foreground">Does not satisfy profile parameters.</span>
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end pt-2 pl-1.5 border-t border-border/40">
                          <Link 
                            href={`/opportunities/${opp.slug}`}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black shadow-xs transition-all ${
                              status === 'eligible' 
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/10'
                                : status === 'missing_documents'
                                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/10'
                                  : status === 'nearly_eligible'
                                    ? 'border border-blue-600 text-blue-600 hover:bg-blue-500/5 dark:text-blue-400 dark:border-blue-400'
                                    : status === 'profile_incomplete'
                                      ? 'bg-zinc-700 hover:bg-zinc-800 text-white dark:bg-zinc-800 dark:hover:bg-zinc-700'
                                      : 'bg-zinc-100 text-zinc-400 cursor-not-allowed dark:bg-zinc-850 dark:text-zinc-600 shadow-none'
                            }`}
                          >
                            {status === 'eligible' && 'Apply Now →'}
                            {status === 'missing_documents' && 'Verify via DigiLocker →'}
                            {status === 'nearly_eligible' && 'View Official Guidelines →'}
                            {status === 'profile_incomplete' && 'Complete Profile to Match →'}
                            {status === 'ineligible' && 'Ineligible'}
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Deadlines Timeline & Bookmarked List */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Timeline view of deadlines */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-indigo-500" />
                <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Urgent Deadlines</h3>
              </div>

              <div className="space-y-4 relative border-l border-border pl-4 ml-2.5">
                {matchedResults
                  .filter(r => r.status === 'eligible' || r.status === 'missing_documents' || r.status === 'nearly_eligible')
                  .map(({ opportunity: opp }) => {
                    const daysLeft = getDaysRemaining(opp.deadline);
                    const isUrgent = daysLeft.includes('days') && parseInt(daysLeft) <= 60;
                    return (
                      <div key={opp.id} className="relative">
                        {/* Timeline Node dot */}
                        <div className={`absolute -left-[21.5px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-card ${
                          isUrgent ? 'bg-red-500 pulse-emerald' : 'bg-primary'
                        }`} />
                        
                        <div className="text-xs">
                          <span className={`font-bold block text-[10px] tracking-wide uppercase ${
                            isUrgent ? 'text-red-500' : 'text-primary'
                          }`}>
                            {daysLeft}
                          </span>
                          <Link href={`/opportunities/${opp.slug}`} className="font-bold text-foreground hover:underline line-clamp-1 mt-0.5">
                            {opp.title}
                          </Link>
                          <span className="text-muted-foreground text-[10px] block mt-0.5">{formatDate(opp.deadline)}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Saved Opportunities Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <BookmarkCheck className="h-4 w-4 text-indigo-500" />
                <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Bookmarked</h3>
              </div>

              {savedOppIds.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No bookmarks added yet.</p>
              ) : (
                <div className="space-y-3">
                  {getAllOpportunities()
                    .filter(opp => savedOppIds.includes(opp.id))
                    .map(opp => (
                      <Link
                        key={opp.id}
                        href={`/opportunities/${opp.slug}`}
                        className="flex items-start gap-2.5 hover:bg-secondary/50 p-2 rounded-lg transition-all"
                      >
                        <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                        <div>
                          <span className="text-xs font-bold text-foreground block line-clamp-1 hover:underline">
                            {opp.title}
                          </span>
                          <span className="text-[10px] text-muted-foreground block mt-0.5">{formatINR(opp.estimatedBenefitValue)} • {opp.category}</span>
                        </div>
                      </Link>
                    ))}
                </div>
              )}
            </div>

            {/* B2B2C Pre-Approved Student Loan Widget */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs bg-gradient-to-br from-indigo-500/5 to-emerald-500/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 h-16 w-16 bg-primary/10 rounded-full blur-xl" />
              
              <div className="space-y-3 relative">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-400">
                    Fintech Partner
                  </span>
                  <span className="text-[10px] font-bold text-muted-foreground ml-auto">Pre-Approved</span>
                </div>
                
                <h4 className="font-bold text-sm text-foreground">Auxilo Student Credit Line</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Based on your matched scholarships and {profile.educationLevel} course profile, you qualify for additional education credit.
                </p>

                <div className="rounded-lg bg-background p-2.5 border border-border flex items-center justify-between text-xs">
                  <div>
                    <span className="block text-[8px] uppercase font-bold text-muted-foreground/80 tracking-wider">Credit Limit</span>
                    <span className="font-extrabold text-foreground">{formatINR(1200000)}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[8px] uppercase font-bold text-muted-foreground/80 tracking-wider">Interest Rate</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">From 9.5% p.a.</span>
                  </div>
                </div>

                <button
                  onClick={() => alert("Redirecting to Auxilo FinTech Credit partner... Your pre-qualified profile details have been synchronized!")}
                  type="button"
                  className="w-full text-center py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/15 cursor-pointer active:scale-98 transition-all"
                >
                  Unlock Student Credit Line
                </button>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
