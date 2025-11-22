'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { User, Phone, MapPin, IdCard, ArrowRight, Mail } from 'lucide-react';
import ProgressIndicator from '@/componets/ProgressIndicator';
import Button2 from '@/componets/Button2';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function ContactDetailsPage() {
  const router = useRouter();
  const token = Cookies.get('token');

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: '',
    phone: '',
    physical_address: '',
    home_district: '',
    national_id: '',
  });

  // Redirect if not logged in
  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchUserProfile();
  }, [token, router]);

  // Fetch user profile data
  const fetchUserProfile = async () => {
    try {
      setFetching(true);
      setError(null);

      console.log('Fetching user profile...');

      // Try multiple endpoints for compatibility
      let profileRes;
      let endpoint = `${API_BASE_URL}/user`;
      
      try {
        profileRes = await fetch(endpoint, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        });
      } catch (err) {
        console.log('Trying alternative endpoint...');
        endpoint = `${API_BASE_URL}/applicants/me`;
        profileRes = await fetch(endpoint, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        });
      }

      console.log('Profile response status:', profileRes.status);

      // Check if response is JSON
      const contentType = profileRes.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await profileRes.text();
        console.error('Non-JSON response:', text.substring(0, 200));
        throw new Error('Server returned non-JSON response. Please check if Laravel backend is running.');
      }

      if (!profileRes.ok) {
        const errData = await profileRes.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to fetch profile (${profileRes.status})`);
      }

      const data = await profileRes.json();
      console.log('Profile data received:', data);
      
      // Extract user data from response
      const userData = data.user || data;
      
      if (!userData) {
        throw new Error('No user data received');
      }

      // Prefill contact form with existing data
      setForm({
        email: userData.email || '',
        phone: userData.phone || '',
        physical_address: userData.physical_address || '',
        home_district: userData.home_district || '',
        national_id: userData.national_id || '',
      });

    } catch (err: any) {
      console.error('Error fetching profile:', err);
      setError(err.message || 'Failed to load profile data');
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null); // Clear error when user starts typing
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simple validation - check if required fields are filled
    if (!form.email || !form.phone || !form.physical_address || !form.home_district || !form.national_id) {
      setError('Please fill in all required fields');
      return;
    }

    // Simply navigate to next page without saving
    router.push('/application/next-of-kin');
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Progress Indicator */}
        <ProgressIndicator currentStep={4} />

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mt-6">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  Contact Details
                </h1>
                <p className="text-green-100 text-lg">Step 2 of 4 - Your contact information</p>
              </div>
            </div>
          </div>

          <div className="p-8">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-lg mr-3">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-red-700 font-medium">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleNext} className="space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    placeholder="Enter your email address"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    placeholder="Enter your phone number"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white"
                  />
                </div>
              </div>

              {/* Physical Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Physical Address *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    name="physical_address"
                    value={form.physical_address}
                    onChange={handleChange}
                    required
                    placeholder="Enter your physical address"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white"
                  />
                </div>
              </div>

              {/* Home District */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Home District *
                </label>
                <input
                  type="text"
                  name="home_district"
                  value={form.home_district}
                  onChange={handleChange}
                  required
                  placeholder="Enter your home district"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white"
                />
              </div>

              {/* National ID */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  National ID / Passport Number *
                </label>
                <div className="relative">
                  <IdCard className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    name="national_id"
                    value={form.national_id}
                    onChange={handleChange}
                    required
                    placeholder="Enter your National ID or Passport Number"
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white"
                  />
                </div>
              </div>

              {/* Next Button */}
              <div className="flex justify-end pt-6 border-t border-gray-200">
                <Button2
                  type="submit"
                  className="min-w-[200px] py-4 text-lg font-semibold bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-200"
                >
                  <div className="flex items-center justify-center">
                    Next: Next of Kin
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </div>
                </Button2>
              </div>
            </form>
          </div>
        </div>

        <div className="text-center mt-6">
          <p className="text-gray-600 text-sm">
            Fields marked with * are required. Your information is secure and encrypted.
          </p>
        </div>
      </div>
    </div>
  );
}