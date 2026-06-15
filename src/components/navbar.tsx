'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, Compass, LayoutDashboard, UserCheck, GraduationCap, ShieldCheck } from 'lucide-react';
import { getSavedProfile } from '@/lib/profile-store';
import { UserProfile } from '@/lib/types';

export default function Navbar() {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Initialize theme and load profile on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      // Check local storage or system preference
      const isDark = 
        localStorage.getItem('theme') === 'dark' || 
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
      setDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      setProfile(getSavedProfile());
    }, 0);

    // Listen for custom profile update events (so navbar updates when onboarding is completed)
    const handleProfileUpdate = () => {
      setProfile(getSavedProfile());
    };
    window.addEventListener('profile-updated', handleProfileUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('profile-updated', handleProfileUpdate);
    };
  }, []);

  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const navItems = [
    { name: 'Discover', href: '/', icon: Compass },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Update Profile', href: '/onboarding', icon: UserCheck },
    { name: 'Admin', href: '/admin', icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/35">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-bold tracking-tight text-foreground sm:text-lg">
                Govt Opportunity <span className="text-primary font-extrabold">Copilot</span>
                <span className="ml-1.5 inline-flex items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">India</span>
              </span>
            </Link>
          </div>

          {/* Navigation links & Theme toggle */}
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-secondary text-primary'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="h-6 w-px bg-border hidden md:block" />

            {/* Controls */}
            <div className="flex items-center gap-3">
              {/* Theme toggle button */}
              <button
                onClick={toggleTheme}
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-all duration-200 hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label="Toggle dark mode"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600" />
                )}
              </button>

              {/* User indicator / avatar */}
              {profile && (
                <div className="flex items-center gap-2 pl-1">
                  <div className="hidden lg:flex flex-col text-right">
                    <span className="text-xs font-semibold text-foreground line-clamp-1">{profile.name}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">{profile.category} • {profile.state}</span>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs shadow-inner dark:bg-indigo-900/60 dark:text-indigo-300">
                    {profile.name ? profile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'IN'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Nav row */}
        <div className="flex md:hidden border-t border-border/40 py-2 justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-all duration-200 ${
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
