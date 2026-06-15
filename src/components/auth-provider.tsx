'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, LogOut, ShieldCheck, Mail, Phone, Settings } from 'lucide-react';

interface MockUser {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  primaryEmailAddress: string;
  primaryPhoneNumber: string;
}

interface AuthContextType {
  isSignedIn: boolean;
  user: MockUser | null;
  signOut: () => void;
  signIn: (phone: string, name: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isSignedIn, setIsSignedIn] = useState(true); // Default to signed in for high-fidelity discovery demonstration
  const [user, setUser] = useState<MockUser | null>(null);

  // Initialize mock user profile
  useEffect(() => {
    const cachedProfile = localStorage.getItem('goc_user_profile');
    let name = 'Aarav Sharma';
    let phone = '+919876543210';

    if (cachedProfile) {
      try {
        const parsed = JSON.parse(cachedProfile);
        if (parsed.name) name = parsed.name;
      } catch (e) {
        // ignore
      }
    }

    const first = name.split(' ')[0] || 'Citizen';
    const last = name.split(' ').slice(1).join(' ') || 'User';

    setUser({
      id: 'usr_clerk_mock_9938827',
      fullName: name,
      firstName: first,
      lastName: last,
      primaryEmailAddress: `${first.toLowerCase()}@copilot.in`,
      primaryPhoneNumber: phone
    });
  }, []);

  const signOut = () => {
    setIsSignedIn(false);
    setUser(null);
    router.push('/');
  };

  const signIn = (phone: string, name: string) => {
    const first = name.split(' ')[0] || 'Citizen';
    const last = name.split(' ').slice(1).join(' ') || 'User';
    
    setUser({
      id: 'usr_clerk_mock_9938827',
      fullName: name,
      firstName: first,
      lastName: last,
      primaryEmailAddress: `${first.toLowerCase()}@copilot.in`,
      primaryPhoneNumber: phone
    });
    setIsSignedIn(true);
    router.push('/dashboard');
  };

  return (
    <AuthContext.Provider value={{ isSignedIn, user, signOut, signIn }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useUser() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useUser must be used within an AuthProvider');
  return {
    isSignedIn: context.isSignedIn,
    user: context.user,
    isLoaded: true
  };
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return {
    userId: context.user?.id || null,
    isSignedIn: context.isSignedIn,
    signOut: context.signOut,
    isLoaded: true
  };
}

// Clerk SignedIn simulation component
export function SignedIn({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useUser();
  if (!isSignedIn) return null;
  return <>{children}</>;
}

// Clerk SignedOut simulation component
export function SignedOut({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useUser();
  if (isSignedIn) return null;
  return <>{children}</>;
}

// Clerk UserButton simulation widget
export function UserButton() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const initials = (user.firstName[0] || 'C') + (user.lastName[0] || 'U');

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        className="flex items-center justify-center h-8 w-8 rounded-full bg-indigo-600 text-white font-extrabold text-xs border border-indigo-400 focus:outline-none hover:bg-indigo-700 transition cursor-pointer"
        aria-expanded={isOpen}
      >
        {initials}
      </button>

      {isOpen && (
        <>
          {/* Invisible background overlay to close dropdown */}
          <div onClick={() => setIsOpen(false)} className="fixed inset-0 z-30" />
          
          <div className="absolute right-0 mt-2.5 w-64 origin-top-right rounded-xl border border-border bg-card p-4 shadow-xl ring-1 ring-black/5 focus:outline-none z-40 space-y-3">
            <div className="flex items-center gap-3 border-b border-border/60 pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-extrabold text-sm border border-indigo-200 dark:border-indigo-800">
                {initials}
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold text-foreground truncate">{user.fullName}</span>
                <span className="block text-[10px] text-muted-foreground truncate">{user.primaryEmailAddress}</span>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition">
                <Mail className="h-3.5 w-3.5" />
                <span>{user.primaryEmailAddress}</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition">
                <Phone className="h-3.5 w-3.5" />
                <span>{user.primaryPhoneNumber}</span>
              </div>
              <a href="/profile" onClick={() => setIsOpen(false)} className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold transition">
                <Settings className="h-3.5 w-3.5" />
                <span>Manage Profile</span>
              </a>
            </div>

            <button
              onClick={() => {
                setIsOpen(false);
                signOut();
              }}
              type="button"
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-950 hover:bg-red-500/5 text-red-600 dark:text-red-400 py-2 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// Clerk SignInButton simulation widget
export function SignInButton() {
  const { signIn } = useContext(AuthContext) || { signIn: () => {} };
  return (
    <button
      onClick={() => signIn('+919876543210', 'Aarav Sharma')}
      className="inline-flex items-center justify-center rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-bold px-4 py-2 text-xs transition cursor-pointer"
    >
      Sign In
    </button>
  );
}

// Clerk SignUpButton simulation widget
export function SignUpButton() {
  const { signIn } = useContext(AuthContext) || { signIn: () => {} };
  return (
    <button
      onClick={() => signIn('+919876543210', 'Aarav Sharma')}
      className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-secondary text-foreground font-bold px-4 py-2 text-xs transition cursor-pointer"
    >
      Create Account
    </button>
  );
}
