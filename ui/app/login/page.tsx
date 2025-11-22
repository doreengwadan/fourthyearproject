'use client';

import { useState, useEffect, useRef } from 'react';
import { Mail, Lock, ArrowRightIcon, Shield, AlertTriangle, Zap, Brain } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FcGoogle } from 'react-icons/fc';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [mlInsights, setMlInsights] = useState<string[]>([]);
  const [securityLevel, setSecurityLevel] = useState<'low' | 'medium' | 'high'>('low');
  const [typingTimestamps, setTypingTimestamps] = useState<number[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Extract features from password for analysis
  function extractPasswordFeatures(password: string) {
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return {
      hasUpper,
      hasLower,
      hasNumber,
      hasSpecial,
    };
  }

  // Calculate traditional password score
  function calculateTraditionalScore(password: string): number {
    let score = 0;
    
    // Length points
    if (password.length >= 12) score += 30;
    else if (password.length >= 8) score += 20;
    else if (password.length >= 6) score += 10;
    
    // Character variety points
    if (/[A-Z]/.test(password)) score += 15;
    if (/[a-z]/.test(password)) score += 10;
    if (/\d/.test(password)) score += 15;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 20;
    
    // Entropy bonus
    const charSet = new Set(password);
    const entropy = password.length * Math.log2(charSet.size || 1);
    score += Math.min(entropy, 10);
    
    return Math.min(score, 100);
  }

  // Analyze typing patterns
  function analyzeTypingPattern(timestamps: number[]) {
    const insights: string[] = [];
    
    if (timestamps.length < 3) return { insights, isSuspicious: false };

    const intervals = [];
    for (let i = 1; i < timestamps.length; i++) {
      intervals.push(timestamps[i] - timestamps[i - 1]);
    }

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    
    if (avgInterval < 50) {
      insights.push('⚡ Very fast typing detected');
    } else if (avgInterval > 2000) {
      insights.push('🐌 Unusually slow typing');
    }

    return { insights, isSuspicious: avgInterval < 50 };
  }

  // Detect common weak patterns
  function detectCommonPatterns(password: string): string[] {
    const patterns: string[] = [];
    
    const commonPasswords = [
      'password', '123456', '12345678', '123456789', 'admin', 'welcome',
      'qwerty', 'abc123', 'password1', '12345', '000000', '111111'
    ];
    
    if (commonPasswords.includes(password.toLowerCase())) {
      patterns.push('🚫 This is a very common password');
    }
    
    if (/(123|234|345|456|567|678|789|abc|bcd|cde|def)/i.test(password)) {
      patterns.push('🔢 Sequential pattern detected');
    }
    
    if (/(.)\1{2,}/.test(password)) {
      patterns.push('🔄 Repeated characters found');
    }
    
    return patterns;
  }

  // Main analysis function
  function analyzePassword(password: string) {
    setIsAnalyzing(true);
    
    setTimeout(() => {
      try {
        const features = extractPasswordFeatures(password);
        const insights: string[] = [];
        const finalScore = calculateTraditionalScore(password);

        // Set security level based on final score
        if (finalScore >= 70) setSecurityLevel('high');
        else if (finalScore >= 40) setSecurityLevel('medium');
        else setSecurityLevel('low');

        // Generate insights
        if (password.length < 8) insights.push('🔒 Use at least 8 characters');
        if (!features.hasUpper) insights.push('🔠 Add uppercase letters');
        if (!features.hasNumber) insights.push('🔢 Include numbers');
        if (!features.hasSpecial) insights.push('⚡ Add special characters');

        // Add common pattern detection
        const commonPatterns = detectCommonPatterns(password);
        insights.push(...commonPatterns);

        // Add typing analysis
        if (typingTimestamps.length >= 3) {
          const typingAnalysis = analyzeTypingPattern(typingTimestamps);
          insights.push(...typingAnalysis.insights);
        }

        setMlInsights(insights.slice(0, 4));
      } catch (error) {
        console.error('Password analysis error:', error);
        // Fallback to simple analysis
        const simpleScore = calculateTraditionalScore(password);
        if (simpleScore >= 70) setSecurityLevel('high');
        else if (simpleScore >= 40) setSecurityLevel('medium');
        else setSecurityLevel('low');
        
        setMlInsights(['🔒 Make password longer', '🔠 Mix character types']);
      } finally {
        setIsAnalyzing(false);
      }
    }, 100);
  }

  // Track typing behavior
  function trackTypingBehavior(field: string, value: string) {
    const currentTime = Date.now();
    
    if (field === 'password') {
      setTypingTimestamps(prev => [...prev.slice(-9), currentTime]);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (field === 'password' && value.length > 0) {
        analyzePassword(value);
      }
    }, 600);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    trackTypingBehavior(name, value);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (securityLevel === 'low' && form.password.length > 0) {
      setError('Please improve your password strength based on security recommendations');
      setIsLoading(false);
      return;
    }

    try {
      // Get CSRF token first
      const csrfResponse = await fetch('http://127.0.0.1:8000/api/csrf/');
      const csrfData = await csrfResponse.json();

      const response = await fetch('http://127.0.0.1:8000/api/login/', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRFToken': csrfData.csrfToken,
        },
        credentials: 'include', // Important for session cookies
        body: JSON.stringify(form),
      });

      const data = await response.json();
      console.log('Login response:', data);

      if (!response.ok || !data.success) {
        setError(data.message || 'Login failed');
        setIsLoading(false);
        return;
      }

      setError('Success! Redirecting to your dashboard...');

      // Redirect to items page (since we don't have role-based dashboards yet)
      setTimeout(() => {
        router.push('/application/dashboard');
      }, 1200);

    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleGoogleLogin() {
    // For now, redirect to register page since Google OAuth might not be fully set up
    router.push('/apply');
  }

  const getSecurityColor = () => {
    switch (securityLevel) {
      case 'high': return 'text-green-600 bg-green-50 border-green-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSecurityIcon = () => {
    switch (securityLevel) {
      case 'high': return <Shield className="h-4 w-4" />;
      case 'medium': return <AlertTriangle className="h-4 w-4" />;
      case 'low': return <AlertTriangle className="h-4 w-4" />;
      default: return <Shield className="h-4 w-4" />;
    }
  };

  return (
    <main className="flex min-h-screen flex-col p-6 bg-gray-100">
      {/* Header */}
      <div className="flex h-20 shrink-0 items-end rounded-lg bg-blue-600 p-4 md:h-32">
        <div className="w-full flex justify-between items-center">
          <h1 className="text-white text-2xl md:text-3xl font-bold">Django + Next.js App</h1>
          <Link 
            href="/"
            className="text-white/90 hover:text-white text-sm font-medium transition-colors"
          >
            ← Back to Home
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="mt-4 flex grow flex-col gap-4 md:flex-row">
        {/* Login Section */}
        <div className="flex flex-col justify-center gap-6 rounded-lg bg-white px-6 py-10 shadow-md md:w-2/5 md:px-12">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-800">Welcome Back</h2>
            <p className="text-gray-600">
              Sign in to access your dashboard and manage your account.
            </p>
            <div className="flex items-center gap-2 text-sm text-purple-600">
              <Brain className="h-4 w-4" />
              <span>Advanced Security Active</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block mb-2 text-sm font-medium text-gray-700">
                Username
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Enter your username"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block mb-2 text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  disabled={isLoading}
                />
              </div>

              {/* Security Indicator */}
              {form.password.length > 0 && (
                <div className={`mt-2 flex items-center gap-2 px-3 py-2 rounded-lg border ${getSecurityColor()}`}>
                  {getSecurityIcon()}
                  <span className="text-sm font-medium">
                    Security: {securityLevel.toUpperCase()}
                    {isAnalyzing && ' (Analyzing...)'}
                  </span>
                </div>
              )}

              {/* Security Insights */}
              {mlInsights.length > 0 && (
                <div className="mt-3 space-y-2">
                  {mlInsights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-gray-600">
                      <Zap className="h-4 w-4 mt-0.5 flex-shrink-0 text-blue-500" />
                      <span>{insight}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div className={`p-3 rounded-lg text-center font-medium ${
                error.includes('Success') 
                  ? 'bg-green-100 text-green-700 border border-green-200' 
                  : 'bg-red-100 text-red-700 border border-red-200'
              }`}>
                {error}
              </div>
            )}

            <div className="flex items-center justify-between">
              <Link 
                href="/apply" 
                className="text-sm text-blue-600 hover:text-blue-500 font-medium transition-colors"
              >
                Don't have an account?
              </Link>
            </div>

            <button
              type="submit"
              disabled={(securityLevel === 'low' && form.password.length > 0) || isLoading}
              className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm hover:shadow-md"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Signing In...
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex items-center my-6">
              <hr className="flex-grow border-gray-300" />
              <span className="px-3 text-gray-500 text-sm">OR CONTINUE WITH</span>
              <hr className="flex-grow border-gray-300" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="flex items-center justify-center gap-3 w-full border border-gray-300 hover:border-gray-400 bg-white text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FcGoogle className="h-5 w-5" />
              <span>Sign in with Google</span>
            </button>
          </form>

          <p className="text-center text-gray-600 mt-8">
            Don&apos;t have an account?{' '}
            <Link 
              href="/apply" 
              className="text-blue-600 hover:text-blue-700 font-semibold transition-colors"
            >
              Create account
            </Link>
          </p>
        </div>

        {/* Hero/Info Section */}
        <div className="flex items-center justify-center p-6 md:w-3/5 md:px-12 md:py-8">
          <div className="w-full max-w-2xl space-y-6 text-center md:text-left">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 leading-tight">
              Welcome to <span className="text-blue-600">Django + Next.js App</span>
            </h1>
            <p className="text-lg text-gray-600 leading-relaxed">
              A full-stack application with Django backend and Next.js frontend.
              Enhanced security features for your protection.
            </p>
            
            {/* Security Features Highlight */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6">
              <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-600" />
                Advanced Security Features
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Real-time security analysis</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Behavioral pattern recognition</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Advanced threat detection</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Smart security scoring</span>
                </div>
              </div>
            </div>

            <blockquote className="italic text-gray-500 border-l-4 border-blue-500 pl-4 py-2">
              "The only truly secure system is one that is powered off, cast in a block of concrete and sealed in a lead-lined room with armed guards."
              <br />
              <span className="text-sm text-gray-400">— Gene Spafford</span>
            </blockquote>
            
            {/* Feature Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
              <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-600" />
                  Advanced Security
                </h3>
                <p className="text-sm text-gray-600">Real-time security monitoring</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-2">Real-time Analysis</h3>
                <p className="text-sm text-gray-600">Continuous security monitoring</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-2">Smart Validation</h3>
                <p className="text-sm text-gray-600">Advanced security scoring</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-2">Behavior Analysis</h3>
                <p className="text-sm text-gray-600">Pattern recognition</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-gray-500 text-sm">© 2024 Django + Next.js App. All rights reserved.</p>
        <p className="text-gray-400 text-xs mt-1">Enhanced Security Features</p>
      </div>
    </main>
  );
}