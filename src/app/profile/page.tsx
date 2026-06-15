'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar';
import { getSavedProfile, saveProfile } from '@/lib/profile-store';
import { UserProfile } from '@/lib/types';
import { 
  User, 
  MapPin, 
  BookOpen, 
  DollarSign, 
  Briefcase, 
  ShieldAlert, 
  CheckCircle2, 
  ArrowLeft,
  Sparkles
} from 'lucide-react';

const STATES_IN = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
  'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
];

export default function ProfileManagement() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile & { occupation?: string } | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const saved = getSavedProfile() as any;
    // Set default occupation if missing
    if (!saved.occupation) saved.occupation = 'Student';
    setProfile(saved);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!profile) return;
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setProfile(prev => prev ? { ...prev, [name]: checked } : null);
    } else {
      setProfile(prev => prev ? { ...prev, [name]: name === 'age' || name === 'familyIncome' ? Number(value) : value } : null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      saveProfile(profile as UserProfile);
      
      // Also save the extended field "occupation" in the localStorage JSON string
      localStorage.setItem('goc_user_profile', JSON.stringify(profile));
      
      setStatusMessage({ type: 'success', text: '✅ Profile updated successfully! Recalculating matched opportunities...' });
      
      setTimeout(() => {
        setStatusMessage(null);
        router.push('/dashboard');
      }, 1500);
    } catch (err) {
      setStatusMessage({ type: 'error', text: '❌ Failed to save profile. Please try again.' });
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-muted-foreground text-sm font-medium">Loading your profile configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation back */}
        <div>
          <button 
            onClick={() => router.back()} 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
        </div>

        {/* Hero title */}
        <div className="border-b border-border/60 pb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Profile Configuration <Sparkles className="h-5 w-5 text-indigo-500 fill-indigo-500 animate-pulse-slow" />
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
            Keep your profile details verified and accurate. Our compiler maps these parameters to discover eligible schemes and government jobs.
          </p>
        </div>

        {statusMessage && (
          <div className={`rounded-xl border p-4 text-xs font-semibold ${
            statusMessage.type === 'success' 
              ? 'bg-emerald-500/5 text-emerald-600 border-emerald-500/20' 
              : 'bg-red-500/5 text-red-600 border-red-500/20'
          }`}>
            {statusMessage.text}
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Card 1: Core Credentials */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
              <User className="h-4 w-4" /> 1. Identity & Demographics
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  name="name" 
                  required
                  value={profile.name} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Age (in Years)</label>
                <input 
                  type="number" 
                  name="age" 
                  required
                  min="1"
                  max="120"
                  value={profile.age} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Gender</label>
                <select 
                  name="gender" 
                  value={profile.gender} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Geography */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> 2. Residential Location
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">State / Union Territory</label>
                <select 
                  name="state" 
                  value={profile.state} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  {STATES_IN.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">District</label>
                <input 
                  type="text" 
                  name="district" 
                  required
                  value={profile.district} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Education */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" /> 3. Academic Qualifications
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Highest Education Level</label>
                <select 
                  name="educationLevel" 
                  value={profile.educationLevel} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  <option value="Class 8">Class 8</option>
                  <option value="Class 10">Class 10</option>
                  <option value="Class 12">Class 12</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="PhD">PhD</option>
                  <option value="Uneducated">Uneducated</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Current Active Course</label>
                <input 
                  type="text" 
                  name="currentCourse" 
                  value={profile.currentCourse} 
                  onChange={handleChange}
                  placeholder="e.g. B.Tech / Class 12 Science"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Institution Type</label>
                <select 
                  name="institutionType" 
                  value={profile.institutionType} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  <option value="Government">Government</option>
                  <option value="Private">Private</option>
                  <option value="Government-aided">Government-aided</option>
                  <option value="None">None</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 4: Finance & Category */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
              <DollarSign className="h-4 w-4" /> 4. Socio-Economic Criteria
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Social Category (Caste)</label>
                <select 
                  name="category" 
                  value={profile.category} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  <option value="General">General</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="EWS">EWS</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Annual Family Income (INR)</label>
                <input 
                  type="number" 
                  name="familyIncome" 
                  required
                  min="0"
                  value={profile.familyIncome} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Employment Status</label>
                <select 
                  name="employmentStatus" 
                  value={profile.employmentStatus} 
                  onChange={handleChange}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                >
                  <option value="Student">Student</option>
                  <option value="Employed">Employed</option>
                  <option value="Unemployed">Unemployed</option>
                  <option value="Self-employed">Self-employed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 5: Professional & Physical Health */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
              <Briefcase className="h-4 w-4" /> 5. Occupation & Disability Status
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Occupation</label>
                <input 
                  type="text" 
                  name="occupation" 
                  required
                  value={profile.occupation} 
                  onChange={handleChange}
                  placeholder="e.g. Student, Farmer, Shopkeeper"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>

              <div className="flex items-center gap-3 pt-5">
                <input 
                  type="checkbox" 
                  name="disabilityStatus" 
                  id="disabilityStatus"
                  checked={profile.disabilityStatus} 
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-border bg-background text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="disabilityStatus" className="text-xs font-bold text-foreground cursor-pointer select-none">
                  Physically Disabled Category (PwD)
                </label>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
            <button 
              type="button" 
              onClick={() => router.back()}
              className="rounded-lg border border-border bg-card hover:bg-secondary text-foreground font-bold px-5 py-2.5 text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-black px-6 py-2.5 text-xs transition-all shadow-md shadow-primary/25 cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save Configuration
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
