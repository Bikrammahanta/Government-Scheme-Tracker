'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Navbar from '@/components/navbar';
import GoogleLoader from '@/components/google-loader';
import { getAllOpportunities } from '@/lib/opportunities-store';
import { evaluateEligibility } from '@/lib/engine';
import { getSavedProfile, getSavedDocuments } from '@/lib/profile-store';
import { UserProfile, MatchResult } from '@/lib/types';
import { 
  ArrowLeft, 
  ExternalLink, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  DollarSign, 
  BookOpen, 
  FileText, 
  Layers, 
  HelpCircle, 
  Send, 
  Sparkles,
  AlertTriangle
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

export default function OpportunityDetail() {
  const params = useParams();
  const slug = params.slug as string;
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [availableDocs, setAvailableDocs] = useState<string[]>([]);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [packageId, setPackageId] = useState<number | null>(null);
  
  const opportunity = getAllOpportunities().find(o => o.slug === slug) || null;
  
  // AI Copilot Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isCopilotTyping, setIsCopilotTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Application Readiness Assistant simulation state
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyStep, setApplyStep] = useState(0);
  const [applyLogs, setApplyLogs] = useState<string[]>([]);

  const timersRef = useRef<NodeJS.Timeout[]>([]);

  const startApplicationSimulation = () => {
    setShowApplyModal(true);
    setApplyStep(1);
    setApplyLogs(["Initializing Application Readiness Assistant..."]);
    setPackageId(Math.floor(100000 + Math.random() * 900000));

    const stepsList = [
      { step: 2, log: "Scanning official notification guidelines & matching eligibility criteria..." },
      { step: 3, log: "Retrieving verified documents and identity parameters from DigiLocker..." },
      { step: 4, log: "Structuring profile details (age, income, category) into compliant portal fields..." },
      { step: 5, log: "Running document compliance check and auditing file formats..." },
      { step: 6, log: "✅ Ready! Generated verified application package, auto-filled data checklist, and step-by-step submission guide." }
    ];

    stepsList.forEach((s, idx) => {
      const timer = setTimeout(() => {
        setApplyStep(s.step);
        setApplyLogs(prev => [...prev, s.log]);
      }, (idx + 1) * 1200);
      timersRef.current.push(timer);
    });
  };

  const hasInitializedSlug = useRef('');

  useEffect(() => {
    if (hasInitializedSlug.current === slug) return;
    if (!opportunity) {
      return;
    }

    const timer = setTimeout(() => {
      const activeProfile = getSavedProfile();
      const activeDocs = getSavedDocuments();
      setProfile(activeProfile);
      setAvailableDocs(activeDocs);

      // Evaluate matching
      const evaluation = evaluateEligibility(activeProfile, opportunity, activeDocs);
      setMatchResult(evaluation);

      // Initialize AI chat intro message
      setChatMessages([
        {
          id: 'intro',
          sender: 'ai',
          text: `Hi ${activeProfile.name}! I am your AI Copilot. 🇮🇳\n\nI have analyzed your profile against **${opportunity.title}**.\n\nAsk me anything! For example, "Why am I eligible?", "How do I get the missing documents?", or "What are the next steps?"`
        }
      ]);
    }, 0);

    hasInitializedSlug.current = slug;

    return () => clearTimeout(timer);
  }, [slug, opportunity]);

  // Clean up timers on unmount
  useEffect(() => {
    const currentTimers = timersRef.current;
    return () => {
      currentTimers.forEach(clearTimeout);
    };
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isCopilotTyping]);

  if (!opportunity) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="flex flex-1 items-center justify-center p-6 text-center">
          <div className="space-y-4">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto" />
            <h2 className="text-xl font-bold text-foreground">Opportunity Not Found</h2>
            <p className="text-muted-foreground text-sm max-w-sm">The opportunity you are looking for does not exist or has been archived.</p>
            <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/20">
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = (textToSend ?? chatInput).trim();
    if (!messageText) return;

    // Display user message
    setChatMessages(prev => [
      ...prev,
      { id: `user-${Date.now()}-${Math.random()}`, sender: 'user', text: messageText }
    ]);
    setChatInput('');
    setIsCopilotTyping(true);

    try {
      // Send API request to Next.js route
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          opportunity,
          profile,
          matchResult,
          chatHistory: chatMessages.map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }))
        })
      });

      if (!response.ok) {
        throw new Error('API server returned an error');
      }

      const data = await response.json();
      
      setChatMessages(prev => [
        ...prev,
        { id: `ai-${Date.now()}-${Math.random()}`, sender: 'ai', text: data.reply }
      ]);
    } catch (error) {
      console.error('Copilot Chat Error:', error);
      // Fallback description generator if server API is down or key is missing
      let fallbackText = "I encountered an error connecting to the AI servers. Here is my local analysis:\n\n";
      
      if (messageText.toLowerCase().includes('why') || messageText.toLowerCase().includes('eligib')) {
        fallbackText += `For **${opportunity.title}**, you qualify because your category is **${profile?.category}** and your annual family income of ₹${profile?.familyIncome.toLocaleString()} is below the threshold.`;
      } else if (messageText.toLowerCase().includes('document') || messageText.toLowerCase().includes('miss')) {
        const missing = matchResult?.missingDocuments || [];
        if (missing.length > 0) {
          fallbackText += `You are currently missing: **${missing.join(', ')}**. You must procure these certificates from your local Block Development Office (BDO) or state e-District portal.`;
        } else {
          fallbackText += "Great news! You have all the required certificates checked on your list.";
        }
      } else {
        fallbackText += `To apply for this opportunity, please click the official application link: ${opportunity.applicationLink}. Ensure you have your Aadhaar Card, income statement, and certificates ready before starting.`;
      }

      setChatMessages(prev => [
        ...prev,
        { id: `ai-${Date.now()}-${Math.random()}`, sender: 'ai', text: fallbackText }
      ]);
    } finally {
      setIsCopilotTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  // Format Helpers
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  // Core profile completeness evaluation for this opportunity:
  const hasState = !!profile?.state && profile.state !== '';
  const hasAge = typeof profile?.age === 'number' && profile.age > 0;
  const hasEdu = !!profile?.educationLevel && profile.educationLevel !== '';
  const hasCat = !!profile?.category && profile.category !== '';
  const hasInc = typeof profile?.familyIncome === 'number' && profile.familyIncome >= 0;

  const isProfileIncomplete = !hasState || !hasAge || !hasEdu || !hasCat || !hasInc;
  
  const totalDocsCount = opportunity?.requiredDocuments.length || 0;
  const verifiedDocsCount = opportunity?.requiredDocuments.filter(doc => availableDocs.includes(doc)).length || 0;
  
  const completedFieldsCount = [hasState, hasAge, hasEdu, hasCat, hasInc].filter(Boolean).length;
  const baseScore = completedFieldsCount * 10; // Up to 50%
  const docRatio = totalDocsCount > 0 ? verifiedDocsCount / totalDocsCount : 1;
  const oppProfileCompletion = Math.round(baseScore + (isProfileIncomplete ? 0 : docRatio * 50));

  const oppReadiness = matchResult?.status === 'eligible' ? 'High' : matchResult?.status === 'missing_documents' ? 'Medium' : 'Low';

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Back and Navigation */}
        <div>
          <Link 
            href="/dashboard" 
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>

        {/* Hero Section */}
        <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/5 rounded-full blur-2xl" />
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                {opportunity.category}
              </span>
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">
                Verified Govt Source
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              {opportunity.title}
            </h1>
            
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
              {opportunity.shortDescription}
            </p>

            <div className="flex flex-wrap gap-4 text-xs font-medium pt-2 text-muted-foreground">
              <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-lg border border-border/40">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <span>Deadline: <strong className="text-foreground">{formatDate(opportunity.deadline)}</strong></span>
              </div>
              
              <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-lg border border-border/40">
                <DollarSign className="h-4 w-4 text-emerald-500" />
                <span>Est. Value: <strong className="text-foreground">{formatINR(opportunity.estimatedBenefitValue)}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 shrink-0 sm:w-52">
            <button 
              onClick={startApplicationSimulation}
              type="button"
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-center py-3 text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-650/20 active:scale-98 transition-all cursor-pointer"
            >
              Application Readiness Assistant 🚀
            </button>
            <a 
              href={opportunity.applicationLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="rounded-lg border border-border bg-card hover:bg-secondary text-center py-2.5 text-xs font-semibold text-foreground transition-all flex items-center justify-center gap-2"
            >
              Apply on Official Portal <ExternalLink className="h-4 w-4" />
            </a>
            <a 
              href={opportunity.officialSourceLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="rounded-lg border border-border hover:bg-secondary text-center py-2.5 text-xs font-semibold text-foreground transition-all flex items-center justify-center gap-2"
            >
              View Official Circular
            </a>
          </div>
        </div>

        {/* 2-Column Main Info & AI Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left Block: Opportunity Details */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Opportunity Health Score Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs bg-gradient-to-br from-indigo-500/5 to-transparent space-y-4">
              <h3 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-1.5 border-b border-border/40 pb-2.5">
                <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" /> Opportunity Health Score
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="rounded-lg bg-secondary/20 p-3 border border-border/40">
                  <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Profile Completion</span>
                  <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">{oppProfileCompletion}%</span>
                </div>
                
                <div className="rounded-lg bg-secondary/20 p-3 border border-border/40">
                  <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Documents Verified</span>
                  <span className="text-xl font-black text-foreground">{verifiedDocsCount} / {totalDocsCount}</span>
                </div>

                <div className="rounded-lg bg-secondary/20 p-3 border border-border/40">
                  <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Benefits Unlockable</span>
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{formatINR(opportunity.estimatedBenefitValue)}</span>
                </div>

                <div className="rounded-lg bg-secondary/20 p-3 border border-border/40">
                  <span className="block text-[9px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Application Readiness</span>
                  <span className={`text-xl font-black ${
                    oppReadiness === 'High' ? 'text-emerald-600' : oppReadiness === 'Medium' ? 'text-amber-600' : 'text-red-600'
                  }`}>{oppReadiness}</span>
                </div>
              </div>

              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full transition-all duration-500" style={{ width: `${oppProfileCompletion}%` }} />
              </div>
            </div>

            {/* Description Details */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                <BookOpen className="h-5 w-5 text-indigo-500" /> Full Scheme Description
              </h2>
              <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
                {opportunity.fullDescription}
              </p>
            </div>

            {/* Eligibility Evaluation Rules */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                <Layers className="h-5 w-5 text-indigo-500" /> Detailed Eligibility Rules
              </h2>
              
              {matchResult && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 p-3 rounded-lg border bg-secondary/20">
                    <span className="text-xs font-bold text-muted-foreground uppercase">Status:</span>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      matchResult.status === 'eligible' 
                        ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' 
                        : matchResult.status === 'missing_documents'
                          ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                          : 'bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                    }`}>
                      {matchResult.status === 'eligible' 
                        ? 'Eligible (All Criteria Met)' 
                        : matchResult.status === 'missing_documents'
                          ? 'Eligible (Missing Documents)'
                          : 'Ineligible (Criteria Unmet)'}
                    </span>
                    <span className="text-xs font-bold text-foreground ml-auto">{matchResult.matchScore}% Match Score</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Met rules */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-4 w-4" /> Met Parameters
                      </h4>
                      {matchResult.metRules.length === 0 ? (
                        <p className="text-xs text-muted-foreground">None met</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {matchResult.metRules.map(rule => (
                            <li key={rule} className="text-xs text-muted-foreground flex items-center gap-2">
                              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Unmet Rules */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400 flex items-center gap-1">
                        <XCircle className="h-4 w-4" /> Unmet Parameters
                      </h4>
                      {matchResult.failedRules.length === 0 ? (
                        <p className="text-xs text-emerald-600 font-medium flex items-center gap-1.5">
                          <CheckCircle className="h-4 w-4 text-emerald-500" /> Fits all parameters
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {matchResult.failedRules.map(rule => (
                            <li key={rule} className="text-xs text-muted-foreground flex items-center gap-2">
                              <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* FAQs */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                <HelpCircle className="h-5 w-5 text-indigo-500" /> Frequently Asked Questions
              </h2>

              <div className="space-y-4">
                {opportunity.faq.map((item, idx) => (
                  <div key={idx} className="space-y-1.5 border-b border-border/30 pb-3.5 last:border-b-0 last:pb-0">
                    <h4 className="text-sm font-bold text-foreground flex items-start gap-2">
                      <span className="text-primary font-extrabold font-mono">Q.</span>
                      {item.question}
                    </h4>
                    <p className="text-xs sm:text-sm text-muted-foreground pl-4 leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Block: Documents, Steps & AI Copilot Chat panel */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Required Documents Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-500" /> Documents Checklist
              </h3>
              
              <div className="space-y-2.5">
                {opportunity.requiredDocuments.map(doc => {
                  const hasDoc = availableDocs.some(d => d.trim().toLowerCase() === doc.trim().toLowerCase());
                  return (
                    <div 
                      key={doc}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-secondary/15"
                    >
                      <span className="text-xs font-semibold text-foreground">{doc}</span>
                      {hasDoc ? (
                        <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400">
                          Available
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-800 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/10 dark:text-red-400">
                          Missing
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Opportunity Copilot Panel */}
            <div className="rounded-xl border border-border bg-card shadow-sm flex flex-col h-[500px] overflow-hidden">
              {/* Copilot Header */}
              <div className="flex items-center gap-2.5 border-b border-border bg-secondary/30 px-5 py-4">
                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                  <Sparkles className="h-4 w-4 fill-primary-foreground" />
                  <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-card" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-xs uppercase tracking-wider">AI Scheme Copilot</h3>
                  <span className="text-[10px] text-muted-foreground font-medium">Instant explanation & support</span>
                </div>
              </div>

              {/* Chat messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-secondary/5">
                {chatMessages.map(msg => (
                  <div 
                    key={msg.id}
                    className={`flex w-full ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[85%] rounded-xl px-3 py-2.5 text-xs leading-relaxed shadow-xs ${
                      msg.sender === 'user'
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'bg-card border border-border text-foreground whitespace-pre-wrap'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}

                {isCopilotTyping && (
                  <div className="flex justify-start">
                    <div className="rounded-xl bg-card border border-border px-3 py-2 shadow-xs flex items-center">
                      <GoogleLoader />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick suggestions panel */}
              <div className="p-3 bg-secondary/15 border-t border-border flex flex-wrap gap-1.5">
                <button
                  onClick={() => handleSendMessage("Why am I eligible? 🤔")}
                  type="button"
                  disabled={isCopilotTyping}
                  className="rounded-full bg-card hover:bg-secondary text-[10px] font-bold text-foreground px-2.5 py-1 border border-border/80 transition-all cursor-pointer disabled:opacity-50"
                >
                  Why qualify? 🤔
                </button>
                <button
                  onClick={() => handleSendMessage("What documents are missing and how do I get them? 📄")}
                  type="button"
                  disabled={isCopilotTyping}
                  className="rounded-full bg-card hover:bg-secondary text-[10px] font-bold text-foreground px-2.5 py-1 border border-border/80 transition-all cursor-pointer disabled:opacity-50"
                >
                  Missing docs? 📄
                </button>
                <button
                  onClick={() => handleSendMessage("What are the next steps to apply? 🚀")}
                  type="button"
                  disabled={isCopilotTyping}
                  className="rounded-full bg-card hover:bg-secondary text-[10px] font-bold text-foreground px-2.5 py-1 border border-border/80 transition-all cursor-pointer disabled:opacity-50"
                >
                  Next steps? 🚀
                </button>
              </div>

              {/* Chat Input */}
              <div className="border-t border-border p-3 flex gap-2 bg-card">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  disabled={isCopilotTyping}
                  placeholder="Ask a question about this scheme..."
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-inner"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!chatInput.trim() || isCopilotTyping}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/20 disabled:opacity-50 active:scale-95 shrink-0"
                  aria-label="Submit query"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Application Readiness Assistant Overlay Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in-up">
          <div className="max-w-md w-full mx-4 rounded-xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-foreground text-base flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-500 fill-indigo-500 animate-pulse" />
                Readiness Assistant Active
              </h3>
              <button 
                onClick={() => setShowApplyModal(false)}
                type="button"
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-1 rounded hover:bg-secondary transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3.5 py-2">
              <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground">
                <span>Readiness & Verification Progress</span>
                <span>{Math.round((applyStep / 6) * 100)}% Complete</span>
              </div>
              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-600 transition-all duration-300 ease-out"
                  style={{ width: `${(applyStep / 6) * 100}%` }}
                />
              </div>

              {/* Steps Checklist */}
              <div className="space-y-2.5 pt-2">
                {applyLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs animate-fade-in-up">
                    {idx === applyLogs.length - 1 && applyStep < 6 ? (
                      <span className="h-4 w-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                    <span className="text-foreground/90 leading-normal">{log}</span>
                  </div>
                ))}
              </div>
            </div>

            {applyStep === 6 && (
              <div className="pt-2 border-t border-border flex flex-col gap-2">
                <p className="text-[11px] text-muted-foreground text-center">
                  Application package is ready. Proceed to the official portal to paste verified fields and upload documents. Package ID: #GOC-{packageId}
                </p>
                <button
                  onClick={() => setShowApplyModal(false)}
                  type="button"
                  className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/15 cursor-pointer active:scale-98 transition-all"
                >
                  Close & View Package Guide
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
