'use client';

import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Moon,
  Sun,
  Settings as SettingsIcon,
  User as UserIcon,
  LogOut,
} from 'lucide-react';
import Button from '@/componets/Button';

const Header2 = () => {
  const [user, setUser] = useState<{ firstname: string; lastname: string; email: string } | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const router = useRouter();

  useEffect(() => {
    const stored = Cookies.get('user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
      } catch {
        console.error('Invalid user cookie');
      }
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Get time-based greeting and current time
  useEffect(() => {
    const updateTimeAndGreeting = () => {
      const now = new Date();
      const hours = now.getHours();
      
      // Set greeting based on time of day
      if (hours < 12) {
        setGreeting('Good morning');
      } else if (hours < 18) {
        setGreeting('Good afternoon');
      } else {
        setGreeting('Good evening');
      }
      
      // Format current time
      const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      setCurrentTime(timeString);
    };

    // Update immediately
    updateTimeAndGreeting();

    // Update every minute
    const interval = setInterval(updateTimeAndGreeting, 60000);

    return () => clearInterval(interval);
  }, []);

  // Get user initials safely
  const getUserInitials = () => {
    if (!user) return 'U';
    
    const firstInitial = user.firstname?.[0]?.toUpperCase() || '';
    const lastInitial = user.lastname?.[0]?.toUpperCase() || '';
    
    if (firstInitial && lastInitial) {
      return `${firstInitial}${lastInitial}`;
    } else if (firstInitial) {
      return firstInitial;
    } else if (user.email?.[0]) {
      return user.email[0].toUpperCase();
    }
    
    return 'U';
  };

  // Get user display name
  const getUserDisplayName = () => {
    if (!user) return 'User';
    
    if (user.firstname && user.lastname) {
      return `${user.firstname} ${user.lastname}`;
    } else if (user.firstname) {
      return user.firstname;
    } else if (user.email) {
      return user.email.split('@')[0];
    }
    
    return 'User';
  };

  const handleLogout = () => {
    Cookies.remove('user');
    Cookies.remove('token');
    localStorage.removeItem('applicationType');
    router.push('/login');
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white py-4 shadow-md">
        <div className="container mx-auto px-4 flex justify-between items-center">
          {/* Left Section - Logo and Greeting */}
          <div className="flex items-center space-x-4">
            <h1 className="text-green-900 font-bold text-lg sm:text-xl">
              Mzuzu University
            </h1>
            
            {/* Greeting and Time - Only show when user is logged in */}
            {user && (
              <div className="hidden md:flex flex-col">
                <span className="text-sm text-gray-600 font-medium">
                  {greeting}, {getUserDisplayName()}!
                </span>
                <span className="text-xs text-gray-500">
                  {currentTime}
                </span>
              </div>
            )}
          </div>

          <nav className="flex items-center space-x-4">
            {/* Notifications - Hidden on mobile */}
            <Link
              href="#"
              className="hidden sm:flex relative items-center text-green-900 font-bold hover:underline transition-colors"
            >
              <Bell className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                3
              </span>
            </Link>

            {/* User Menu */}
            {user ? (
              <div className="relative">
                {/* User info and avatar */}
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  {/* User info - Hidden on mobile */}
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-medium text-gray-900">
                      {getUserDisplayName()}
                    </span>
                    <span className="text-xs text-gray-500">
                      {greeting}
                    </span>
                  </div>
                  
                  {/* User avatar */}
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-700 text-white font-bold flex items-center justify-center text-sm sm:text-base transition-colors">
                    {getUserInitials()}
                  </div>
                </button>

                {/* Dropdown menu */}
                {showMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-2">
                    {/* User info in dropdown */}
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-sm font-medium text-gray-900">
                        {getUserDisplayName()}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {user.email}
                      </p>
                    </div>

                    <Link
                      href="/profile"
                      className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                      onClick={() => setShowMenu(false)}
                    >
                      <UserIcon className="w-4 h-4" />
                      <span>Profile</span>
                    </Link>

                    <Link
                      href="/settings"
                      className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                      onClick={() => setShowMenu(false)}
                    >
                      <SettingsIcon className="w-4 h-4" />
                      <span>Settings</span>
                    </Link>

                    <button
                      onClick={() => {
                        setDarkMode(!darkMode);
                        setShowMenu(false);
                      }}
                      className="flex items-center gap-3 px-4 py-2 w-full text-left text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      {darkMode ? (
                        <>
                          <Sun className="w-4 h-4" />
                          <span>Light Mode</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-4 h-4" />
                          <span>Dark Mode</span>
                        </>
                      )}
                    </button>

                    <div className="border-t border-gray-200 my-1"></div>

                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 px-4 py-2 w-full text-left text-red-600 hover:bg-gray-100 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Login Button - Hidden on mobile */
              <div className="hidden sm:block">
                <Button
                  type="button"
                  title="Login"
                  icon="/user.svg"
                  variant="bg-gray-800"
                  href="/login"
                />
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Spacer */}
      <div className="h-16" />
    </>
  );
};

export default Header2;