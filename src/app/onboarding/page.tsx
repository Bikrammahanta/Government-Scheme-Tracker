'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar';
import GoogleLoader from '@/components/google-loader';
import { saveProfile, saveDocuments } from '@/lib/profile-store';
import { UserProfile } from '@/lib/types';
import { Send, ArrowRight, Sparkles, GraduationCap } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

interface Step {
  field: keyof UserProfile | 'done';
  question: string | ((profile: Partial<UserProfile>) => string);
  inputType: 'text' | 'number' | 'select' | 'buttons';
  options?: string[];
  placeholder?: string;
  validate?: (val: string | number) => string | null;
}

const STATES_IN = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
  'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
];

const steps: Step[] = [
  {
    field: 'state',
    question: "Answer a few quick questions and I'll find scholarships, grants, subsidies, and government benefits that match your profile.\n\nFirst, which State or Union Territory do you reside in? (Many benefits are state-specific).",
    inputType: 'select',
    options: STATES_IN,
    placeholder: 'Search or select your state...'
  },
  {
    field: 'age',
    question: "Got it. What is your age in years? (We use this for schemes with strict age limits).",
    inputType: 'number',
    placeholder: 'Enter your age...',
    validate: (val) => {
      const num = Number(val);
      return isNaN(num) || num <= 0 || num > 120 ? 'Please enter a valid age.' : null;
    }
  },
  {
    field: 'educationLevel',
    question: 'What is your highest education level completed or active?',
    inputType: 'buttons',
    options: ['Class 8', 'Class 10', 'Class 12', 'Undergraduate', 'Postgraduate', 'PhD', 'Uneducated']
  },
  {
    field: 'category',
    question: 'Which social category do you belong to? (Many government grants are category-specific).',
    inputType: 'buttons',
    options: ['General', 'OBC', 'SC', 'ST', 'EWS']
  },
  {
    field: 'familyIncome',
    question: 'Finally, what is your annual family income in Rupees? (We need this to evaluate income-based waivers and grants).',
    inputType: 'number',
    placeholder: 'Enter annual income in ₹...',
    validate: (val) => {
      const num = Number(val);
      return isNaN(num) || num < 0 ? 'Please enter a valid income amount.' : null;
    }
  },
  {
    field: 'done',
    question: "Excellent! I have compiled your profile.\n\nMatching you against all active financial opportunities in India now...",
    inputType: 'buttons',
    options: ['View My Benefits ✨']
  }
];

export default function Onboarding() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasMounted = useRef(false);
  
  const [stepIndex, setStepIndex] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Initialize profile builder with stable fallback defaults
  const [profileData, setProfileData] = useState<Partial<UserProfile>>({
    name: 'Citizen',
    gender: 'Other',
    district: 'General',
    currentCourse: 'None',
    institutionType: 'None',
    employmentStatus: 'Student',
    disabilityStatus: false,
    interests: [],
    careerGoals: []
  });

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const askNextQuestion = useCallback((index: number) => {
    setIsTyping(true);
    setTimeout(() => {
      const step = steps[index];
      let questionText = '';
      if (typeof step.question === 'function') {
        questionText = step.question(profileData);
      } else {
        questionText = step.question;
      }

      setMessages((prev) => {
        // Prevent duplicate questions from loading into list
        if (prev.some(m => m.text === questionText && m.sender === 'ai')) {
          return prev;
        }
        return [
          ...prev,
          { id: `ai-${index}-${Date.now()}-${Math.random()}`, sender: 'ai', text: questionText }
        ];
      });
      setIsTyping(false);
    }, 700);
  }, [profileData]);

  // Mount protection to prevent double greetings in strict mode
  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;
    askNextQuestion(0);
  }, [askNextQuestion]);

  const handleSend = (textToSend?: string) => {
    const text = (textToSend ?? inputValue).trim();
    if (!text) return;

    const currentStep = steps[stepIndex];
    let valueToStore: string | number = text;

    if (currentStep.field === 'familyIncome' || currentStep.field === 'age') {
      valueToStore = Number(text);
    }

    // Validation
    if (currentStep.validate) {
      const err = currentStep.validate(valueToStore);
      if (err) {
        setMessages((prev) => [
          ...prev,
          { id: `ai-err-${Date.now()}-${Math.random()}`, sender: 'ai', text: `⚠️ ${err}` }
        ]);
        return;
      }
    }

    // Display user message in chat
    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}-${Math.random()}`, sender: 'user', text }
    ]);

    // Save field in local memory
    if (currentStep.field !== 'done') {
      setProfileData((prev) => ({
        ...prev,
        [currentStep.field]: valueToStore
      }));
    }

    setInputValue('');

    const nextIndex = stepIndex + 1;
    setStepIndex(nextIndex);

    if (nextIndex < steps.length) {
      askNextQuestion(nextIndex);
    } else {
      completeOnboarding();
    }
  };

  const completeOnboarding = () => {
    setIsTyping(true);
    setTimeout(() => {
      // Sync local storage
      const finalProfile = profileData as UserProfile;
      saveProfile(finalProfile);

      // Default documents checklist seeding based on profile
      const prePopulatedDocs = ['Aadhaar Card', 'Marksheet'];
      if (finalProfile.category !== 'General') {
        prePopulatedDocs.push('Caste Certificate');
      }
      if (finalProfile.familyIncome <= 600000) {
        prePopulatedDocs.push('Income Certificate');
      }
      saveDocuments(prePopulatedDocs);

      // Notify Navbar updates
      window.dispatchEvent(new Event('profile-updated'));

      setMessages((prev) => [
        ...prev,
        { id: `ai-success-${Date.now()}-${Math.random()}`, sender: 'ai', text: '✅ Profile verified! Directing you to your potential benefits...' }
      ]);
      setIsTyping(false);

      setTimeout(() => {
        router.push('/dashboard');
      }, 1200);
    }, 900);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const currentStep = steps[stepIndex];
  // Calculate progress on the 5 core questions (excluding done step)
  const progressPercent = Math.min(100, Math.round((stepIndex / 5) * 100));

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 gap-6 h-[calc(100vh-4rem)] overflow-hidden">
        
        {/* Onboarding Sidebar */}
        <div className="w-full md:w-80 flex flex-col justify-between p-6 rounded-xl border border-border bg-card shadow-xs shrink-0 md:h-full">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-foreground text-sm uppercase tracking-wider">Benefits Discovery</h2>
                <span className="text-[10px] text-muted-foreground font-semibold">Eligibility Verification</span>
              </div>
            </div>

            {/* Stepper Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                <span>Profile Setup</span>
                <span>{progressPercent}% Complete</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300 ease-out" 
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* 5 Core Steps List */}
            <div className="hidden md:block space-y-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Required Details</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${stepIndex > 0 ? 'bg-emerald-500' : 'bg-primary'}`} />
                  <span className={stepIndex > 0 ? 'text-muted-foreground line-through' : 'text-foreground font-medium'}>Residency State</span>
                </li>
                <li className="flex items-center gap-2.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${stepIndex > 1 ? 'bg-emerald-500' : stepIndex >= 1 ? 'bg-primary' : 'bg-border'}`} />
                  <span className={stepIndex > 1 ? 'text-muted-foreground line-through' : stepIndex >= 1 ? 'text-foreground font-medium' : 'text-muted-foreground'}>Age Limit</span>
                </li>
                <li className="flex items-center gap-2.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${stepIndex > 2 ? 'bg-emerald-500' : stepIndex >= 2 ? 'bg-primary' : 'bg-border'}`} />
                  <span className={stepIndex > 2 ? 'text-muted-foreground line-through' : stepIndex >= 2 ? 'text-foreground font-medium' : 'text-muted-foreground'}>Education Level</span>
                </li>
                <li className="flex items-center gap-2.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${stepIndex > 3 ? 'bg-emerald-500' : stepIndex >= 3 ? 'bg-primary' : 'bg-border'}`} />
                  <span className={stepIndex > 3 ? 'text-muted-foreground line-through' : stepIndex >= 3 ? 'text-foreground font-medium' : 'text-muted-foreground'}>Social Category</span>
                </li>
                <li className="flex items-center gap-2.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${stepIndex > 4 ? 'bg-emerald-500' : stepIndex >= 4 ? 'bg-primary' : 'bg-border'}`} />
                  <span className={stepIndex > 4 ? 'text-muted-foreground line-through' : stepIndex >= 4 ? 'text-foreground font-medium' : 'text-muted-foreground'}>Family Income</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="hidden md:block text-center p-4 rounded-lg bg-secondary/40 text-[10px] text-muted-foreground border border-border/40 font-semibold">
            🔒 Privacy First • Profile details are stored locally.
          </div>
        </div>

        {/* Chat Frame */}
        <div className="flex-1 flex flex-col rounded-xl border border-border bg-card shadow-xs h-full overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border bg-secondary/30 px-6 py-4">
            <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
              <GraduationCap className="h-4 w-4" />
              <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-card" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-xs uppercase tracking-wider">Discovery Assistant</h3>
              <span className="text-[10px] text-muted-foreground font-semibold">Active • Matching central & state schemas</span>
            </div>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex w-full animate-fade-in-up ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[70%] rounded-xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'bg-secondary text-foreground whitespace-pre-wrap'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            
            {/* Loading Indicator */}
            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-xl bg-secondary px-4 py-2.5 shadow-xs flex items-center">
                  <GoogleLoader />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Panel */}
          {currentStep && (
            <div className="border-t border-border p-4 bg-secondary/10">
              {/* Option Selector Buttons */}
              {currentStep.inputType === 'buttons' && currentStep.options && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {currentStep.options.map((option) => (
                    <button
                      key={option}
                      onClick={() => handleSend(option)}
                      type="button"
                      className="rounded-lg border border-border bg-card px-4 py-2 text-xs font-bold text-foreground transition-all duration-200 hover:bg-secondary hover:text-primary active:scale-95 shadow-2xs cursor-pointer"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}

              {/* State Selector Dropdown */}
              {currentStep.inputType === 'select' && currentStep.options && (
                <div className="flex flex-col sm:flex-row gap-2 mb-3">
                  <select
                    className="flex-1 rounded-lg border border-border bg-card px-4 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                  >
                    <option value="">{currentStep.placeholder || 'Select...'}</option>
                    {currentStep.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleSend()}
                    disabled={!inputValue}
                    className="rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground px-5 py-2.5 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all active:scale-98 shadow-md shadow-primary/20 cursor-pointer"
                  >
                    Confirm <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Plain Text or Number Input Bar */}
              {(currentStep.inputType === 'text' || currentStep.inputType === 'number') && (
                <div className="flex gap-2">
                  <input
                    type={currentStep.inputType}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={currentStep.placeholder || 'Type your message...'}
                    className="flex-1 rounded-lg border border-border bg-card px-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-inner"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!inputValue.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all duration-200 hover:bg-primary/95 active:scale-95 disabled:opacity-50 shadow-md shadow-primary/20 cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
