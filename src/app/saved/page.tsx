'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { getSavedProfile, getSavedDocuments, getSavedOpportunities, saveSavedOpportunities } from '@/lib/profile-store';
import { getAllOpportunities } from '@/lib/opportunities-store';
import { evaluateEligibility } from '@/lib/engine';
import { UserProfile, Opportunity, MatchResult } from '@/lib/types';
import { 
  BookmarkCheck, 
  Trash2, 
  DollarSign, 
  Calendar, 
  ArrowLeft,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export default function SavedOpportunities() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [availableDocs, setAvailableDocs] = useState<string[]>([]);
  const [savedOppIds, setSavedOppIds] = useState<string[]>([]);
  const [savedOpportunities, setSavedOpportunities] = useState<(MatchResult & { opportunity: Opportunity })[]>([]);

  useEffect(() => {
    const activeProfile = getSavedProfile();
    const activeDocs = getSavedDocuments();
    const activeSaved = getSavedOpportunities();

    setProfile(activeProfile);
    setAvailableDocs(activeDocs);
    setSavedOppIds(activeSaved);

    // Compute matches for saved IDs
    const matched = getAllOpportunities()
      .filter(opp => activeSaved.includes(opp.id))
      .map(opp => {
        const evaluation = evaluateEligibility(activeProfile, opp, activeDocs);
        return {
          ...evaluation,
          opportunity: opp
        };
      });

    setSavedOpportunities(matched);
  }, []);

  const handleRemoveBookmark = (oppId: string) => {
    const updated = savedOppIds.filter(id => id !== oppId);
    setSavedOppIds(updated);
    saveSavedOpportunities(updated);
    
    // Remove from local list state
    setSavedOpportunities(prev => prev.filter(item => item.opportunity.id !== oppId));
  };

  // Format currency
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

  const totalSavedValue = savedOpportunities.reduce((sum, r) => sum + r.opportunity.estimatedBenefitValue, 0);

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-muted-foreground text-sm font-medium">Loading bookmarks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation back */}
        <div>
          <Link 
            href="/dashboard" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>

        {/* Hero title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
              Saved Opportunities <BookmarkCheck className="h-6 w-6 text-indigo-500" />
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
              A curated checklist of schemes and jobs you bookmarked for tracking.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3 flex items-center gap-3 shrink-0">
            <DollarSign className="h-5 w-5 text-emerald-500" />
            <div>
              <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Total Saved Value</span>
              <span className="text-lg font-black text-foreground">{formatINR(totalSavedValue)}</span>
            </div>
          </div>
        </div>

        {/* Bookmarked list */}
        {savedOpportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-16 text-center space-y-4">
            <BookmarkCheck className="h-12 w-12 text-muted-foreground mx-auto" />
            <h3 className="font-bold text-foreground text-lg">No bookmarked opportunities</h3>
            <p className="text-muted-foreground text-xs max-w-sm mx-auto">
              Opportunities you save from the matching directory will appear here for deadline and readiness tracking.
            </p>
            <Link 
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-black text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/20"
            >
              Explore Opportunities <Sparkles className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedOpportunities.map(({ opportunity: opp, status }) => (
              <div 
                key={opp.id} 
                className="rounded-xl border border-border bg-card p-5 space-y-4 hover:border-primary/30 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center rounded bg-secondary px-2 py-0.5 text-[10px] font-bold text-secondary-foreground uppercase">
                      {opp.category}
                    </span>
                    {getStatusBadge(status)}
                  </div>
                  
                  <h3 className="font-extrabold text-foreground text-base line-clamp-1 hover:underline">
                    <Link href={`/opportunities/${opp.slug}`}>
                      {opp.title}
                    </Link>
                  </h3>
                  
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {opp.shortDescription}
                  </p>
                </div>

                <div className="border-t border-border/40 pt-3 flex flex-wrap justify-between items-center gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {formatINR(opp.estimatedBenefitValue)}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-semibold">
                      <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                      <span>{formatDate(opp.deadline)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <a 
                      href={opp.officialSourceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded border border-border bg-secondary/40 text-muted-foreground hover:text-foreground transition cursor-pointer"
                      title="Visit Portal"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    
                    <button 
                      onClick={() => handleRemoveBookmark(opp.id)}
                      className="p-1.5 rounded border border-red-200 dark:border-red-950 text-red-500 hover:bg-red-500/5 transition cursor-pointer"
                      title="Remove Bookmark"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
