'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Save, ArrowLeft, BookOpen } from 'lucide-react';
import Button2 from '@/componets/Button2';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

interface Department {
  id?: number;
  name: string;
  code: string;
  description?: string;
  head_of_department?: string;
  email?: string;
  phone?: string;
  established_year?: string;
  is_active?: boolean;
}

export default function AddDepartmentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  const [form, setForm] = useState<Department>({
    name: '',
    code: '',
    description: '',
    head_of_department: '',
    email: '',
    phone: '',
    established_year: new Date().getFullYear().toString(),
    is_active: true,
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const addDebug = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const debugMessage = `[${timestamp}] ${message}`;
    console.log(debugMessage);
    setDebugInfo(prev => [...prev.slice(-10), debugMessage]);
  };

  // Enhanced authentication check
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      addDebug('🔄 Starting authentication check...');
      addDebug(`📡 API Base URL: ${API_BASE_URL}`);
      
      const response = await fetch(`${API_BASE_URL}/me/`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      addDebug(`📊 Auth response status: ${response.status}`);
      addDebug(`📊 Auth response OK: ${response.ok}`);
      addDebug(`📊 Auth response URL: ${response.url}`);
      
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        addDebug(`📊 Response content-type: ${contentType}`);
        
        if (contentType && contentType.includes('application/json')) {
          const userData = await response.json();
          addDebug(`📊 User data: ${JSON.stringify(userData)}`);
          
          if (userData.is_authenticated) {
            addDebug('✅ User authenticated successfully');
            setUser(userData);
            setError('');
            await fetchCsrfToken();
          } else {
            addDebug('❌ User not authenticated in response');
            handleAuthFailure();
          }
        } else {
          const textResponse = await response.text();
          addDebug(`❌ Non-JSON response: ${textResponse.substring(0, 200)}`);
          handleAuthFailure();
        }
      } else {
        const errorText = await response.text();
        addDebug(`❌ Auth failed - Status: ${response.status}, Response: ${errorText}`);
        handleAuthFailure();
      }
    } catch (error: any) {
      addDebug(`💥 Auth check error: ${error.message}`);
      addDebug(`💥 Error stack: ${error.stack}`);
      setError(`Connection error: ${error.message}. Please ensure Django server is running.`);
      setCheckingAuth(false);
    }
  };

  const fetchCsrfToken = async () => {
    try {
      addDebug('🛡️ Fetching CSRF token...');
      const csrfResponse = await fetch(`${API_BASE_URL}/csrf/`, {
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
        },
      });

      addDebug(`📊 CSRF response status: ${csrfResponse.status}`);
      
      if (csrfResponse.ok) {
        const contentType = csrfResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const csrfData = await csrfResponse.json();
          addDebug(`📊 CSRF data: ${JSON.stringify(csrfData)}`);
          
          if (csrfData.csrfToken) {
            addDebug('✅ CSRF token received successfully');
            setCsrfToken(csrfData.csrfToken);
          } else {
            addDebug('❌ No CSRF token in response');
          }
        } else {
          const textResponse = await csrfResponse.text();
          addDebug(`❌ CSRF non-JSON response: ${textResponse}`);
        }
      } else {
        addDebug(`❌ CSRF token fetch failed: ${csrfResponse.status}`);
      }
    } catch (error: any) {
      addDebug(`💥 CSRF token error: ${error.message}`);
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleAuthFailure = () => {
    setError('Session expired. Please log in again.');
    setTimeout(() => {
      addDebug('🔄 Redirecting to login...');
      router.push('/login');
    }, 2000);
  };

  const handleRetry = () => {
    addDebug('🔄 Retrying authentication check...');
    setError('');
    setCheckingAuth(true);
    checkAuthStatus();
  };

  const handleLoginRedirect = () => {
    addDebug('🔐 Redirecting to login...');
    router.push('/login');
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidPhone = (phone: string): boolean => {
    const phoneRegex = /^[+]?[(]?[-\s.]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const getFieldError = (name: keyof Department, value: string): string | null => {
    switch (name) {
      case 'name':
        if (!value.trim()) return 'Department name is required';
        if (value.length < 2) return 'Department name must be at least 2 characters';
        break;
      case 'code':
        if (!value.trim()) return 'Department code is required';
        if (value.length > 10) return 'Department code must be 10 characters or less';
        if (value.length < 2) return 'Department code must be at least 2 characters';
        break;
      case 'email':
        if (value && !isValidEmail(value)) return 'Please enter a valid email address';
        break;
      case 'phone':
        if (value && !isValidPhone(value)) return 'Please enter a valid phone number';
        break;
      case 'established_year':
        if (value) {
          const year = parseInt(value);
          const currentYear = new Date().getFullYear();
          if (year < 1900 || year > currentYear) {
            return `Please enter a valid establishment year (1900-${currentYear})`;
          }
        }
        break;
    }
    return null;
  };

  const validateForm = (): string | null => {
    const requiredFields: (keyof Department)[] = ['name', 'code'];
    
    for (const field of requiredFields) {
      const error = getFieldError(field, form[field] as string);
      if (error) return error;
    }

    const optionalFields: (keyof Department)[] = ['email', 'phone', 'established_year'];
    for (const field of optionalFields) {
      const error = getFieldError(field, form[field] as string);
      if (error) return error;
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user?.is_authenticated) {
      setError('Please log in to create departments');
      return;
    }

    const allTouched = Object.keys(form).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {} as Record<string, boolean>);
    setTouched(allTouched);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const submitData = {
        ...form,
        code: form.code.toUpperCase().trim(),
        name: form.name.trim(),
        description: form.description?.trim() || '',
        head_of_department: form.head_of_department?.trim() || '',
        email: form.email?.trim() || '',
        phone: form.phone?.trim() || '',
        established_year: form.established_year ? parseInt(form.established_year) : null,
      };

      addDebug('🚀 Submitting department data...');
      addDebug(`📡 Target URL: ${API_BASE_URL}/admin/departments/`);
      addDebug(`📊 CSRF Token: ${csrfToken ? 'Present' : 'Missing'}`);
      addDebug(`📊 Submit data: ${JSON.stringify(submitData)}`);

      const response = await fetch(`${API_BASE_URL}/admin/departments/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRFToken': csrfToken,
        },
        credentials: 'include',
        body: JSON.stringify(submitData),
      });

      addDebug(`📊 Response status: ${response.status}`);
      addDebug(`📊 Response OK: ${response.ok}`);
      addDebug(`📊 Response headers: ${JSON.stringify(Object.fromEntries(response.headers))}`);

      if (response.status === 401) {
        addDebug('❌ Unauthorized - session expired');
        handleAuthFailure();
        return;
      }

      if (response.status === 403) {
        throw new Error('You do not have permission to create departments. Please contact administrator.');
      }

      // Handle response parsing carefully
      const contentType = response.headers.get('content-type');
      addDebug(`📊 Response content-type: ${contentType}`);

      let data;
      if (contentType && contentType.includes('application/json')) {
        try {
          data = await response.json();
          addDebug(`📊 Response data: ${JSON.stringify(data)}`);
        } catch (parseError: any) {
          addDebug(`❌ JSON parse error: ${parseError.message}`);
          throw new Error('Server returned invalid JSON response');
        }
      } else {
        const textResponse = await response.text();
        addDebug(`❌ Non-JSON response: ${textResponse.substring(0, 500)}`);
        
        if (response.ok && textResponse === '') {
          // Empty response but status is OK
          data = { success: true };
        } else {
          throw new Error(`Server returned: ${textResponse.substring(0, 100)}`);
        }
      }

      if (!response.ok) {
        // Handle different error formats
        if (data.detail) {
          throw new Error(data.detail);
        } else if (data.message) {
          throw new Error(data.message);
        } else if (data.errors) {
          const errorMessages = Object.values(data.errors).flat();
          throw new Error(errorMessages.join(', '));
        } else {
          throw new Error(`Request failed with status ${response.status}`);
        }
      }

      setSuccess('Department created successfully! Redirecting...');
      
      setForm({
        name: '',
        code: '',
        description: '',
        head_of_department: '',
        email: '',
        phone: '',
        established_year: new Date().getFullYear().toString(),
        is_active: true,
      });
      setTouched({});

      setTimeout(() => {
        router.push('/appadmin/dashboard?message=department_created');
      }, 1500);

    } catch (err: any) {
      addDebug(`💥 Department creation error: ${err.message}`);
      setError(err.message || 'Failed to create department. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateDepartmentCode = () => {
    if (!form.name.trim()) {
      setError('Please enter a department name first');
      return;
    }

    const words = form.name.trim().split(/\s+/);
    let code = '';
    
    if (words.length === 1) {
      code = words[0].substring(0, 3).toUpperCase();
    } else {
      code = words.map(word => word[0]).join('').toUpperCase();
    }
    
    if (code.length > 6) {
      code = code.substring(0, 6);
    } else if (code.length < 2) {
      code = form.name.substring(0, 2).toUpperCase();
    }
    
    setForm(prev => ({ ...prev, code }));
  };

  const isFieldInvalid = (fieldName: keyof Department): boolean => {
    return !!touched[fieldName] && !!getFieldError(fieldName, form[fieldName] as string);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-800">Checking Authentication...</h2>
          <p className="text-gray-600 mt-2">Please wait while we verify your session</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Debug Panel - Always visible for debugging */}
        <div className="mb-4 p-4 bg-gray-800 text-white rounded-lg text-xs font-mono max-h-32 overflow-y-auto">
          <div className="font-bold mb-2">Debug Info (Check console for more details):</div>
          {debugInfo.map((info, index) => (
            <div key={index} className="truncate">{info}</div>
          ))}
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-6 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white/20 rounded-xl">
                  <Building2 className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                    Add New Department
                  </h1>
                  <p className="text-green-100 text-sm sm:text-lg">
                    Create a new academic department
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                {user && user.is_authenticated ? (
                  <div className="bg-white/20 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Welcome, {user.username}!
                  </div>
                ) : (
                  <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                    Not Logged In
                  </div>
                )}
                
                <button
                  onClick={() => router.push('/appadmin/dashboard')}
                  className="flex items-center justify-center px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors duration-200"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>

        {!user?.is_authenticated && (
          <div className="mb-6 p-6 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
            <h3 className="text-lg font-semibold text-yellow-800 mb-2">
              Authentication Required
            </h3>
            <p className="text-yellow-700 mb-4">
              You need to be logged in to create departments.
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleRetry}
                className="bg-yellow-500 text-white px-6 py-2 rounded-lg hover:bg-yellow-600 transition-colors"
              >
                Retry Connection
              </button>
              <button
                onClick={handleLoginRedirect}
                className="bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600 transition-colors"
              >
                Go to Login
              </button>
            </div>
          </div>
        )}

        {user?.is_authenticated && (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="p-6 sm:p-8">
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start">
                    <svg className="h-5 w-5 text-red-400 mt-0.5 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="text-sm text-red-700 font-medium">Error</p>
                      <p className="text-sm text-red-600 mt-1">{error}</p>
                    </div>
                  </div>
                </div>
              )}

              {success && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
                  <div className="flex items-start">
                    <svg className="h-5 w-5 text-green-400 mt-0.5 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <p className="text-sm text-green-700">{success}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Form sections remain the same as before */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-green-600" />
                    Basic Information
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                        Department Name *
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        required
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 ${
                          isFieldInvalid('name') 
                            ? 'border-red-300 bg-red-50' 
                            : 'border-gray-300'
                        }`}
                        placeholder="e.g., Computer Science"
                      />
                      {isFieldInvalid('name') && (
                        <p className="mt-1 text-sm text-red-600">{getFieldError('name', form.name)}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="code" className="block text-sm font-semibold text-gray-700 mb-2">
                        Department Code *
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          id="code"
                          name="code"
                          value={form.code}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          maxLength={10}
                          className={`flex-1 px-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 uppercase ${
                            isFieldInvalid('code') 
                              ? 'border-red-300 bg-red-50' 
                              : 'border-gray-300'
                          }`}
                          placeholder="e.g., CS"
                        />
                        <button
                          type="button"
                          onClick={generateDepartmentCode}
                          disabled={!form.name.trim()}
                          className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 whitespace-nowrap"
                        >
                          Generate
                        </button>
                      </div>
                      {isFieldInvalid('code') ? (
                        <p className="mt-1 text-sm text-red-600">{getFieldError('code', form.code)}</p>
                      ) : (
                        <p className="text-xs text-gray-500 mt-1">
                          Maximum 10 characters. Use Generate to auto-create from name.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                      placeholder="Brief description of the department..."
                    />
                  </div>
                </div>

                {/* Contact Information Section - Same as before */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                    <Building2 className="w-5 h-5 mr-2 text-green-600" />
                    Contact Information
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Head of Department */}
                    <div>
                      <label htmlFor="head_of_department" className="block text-sm font-semibold text-gray-700 mb-2">
                        Head of Department
                      </label>
                      <input
                        type="text"
                        id="head_of_department"
                        name="head_of_department"
                        value={form.head_of_department}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                        placeholder="e.g., Dr. John Smith"
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 ${
                          isFieldInvalid('email') 
                            ? 'border-red-300 bg-red-50' 
                            : 'border-gray-300'
                        }`}
                        placeholder="e.g., cs@university.edu"
                      />
                      {isFieldInvalid('email') && (
                        <p className="mt-1 text-sm text-red-600">{getFieldError('email', form.email || '')}</p>
                      )}
                    </div>

                    {/* Phone */}
                    <div>
                      <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 ${
                          isFieldInvalid('phone') 
                            ? 'border-red-300 bg-red-50' 
                            : 'border-gray-300'
                        }`}
                        placeholder="e.g., +265 123 456 789"
                      />
                      {isFieldInvalid('phone') && (
                        <p className="mt-1 text-sm text-red-600">{getFieldError('phone', form.phone || '')}</p>
                      )}
                    </div>

                    {/* Established Year */}
                    <div>
                      <label htmlFor="established_year" className="block text-sm font-semibold text-gray-700 mb-2">
                        Established Year
                      </label>
                      <input
                        type="number"
                        id="established_year"
                        name="established_year"
                        value={form.established_year}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        min="1900"
                        max={new Date().getFullYear()}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 ${
                          isFieldInvalid('established_year') 
                            ? 'border-red-300 bg-red-50' 
                            : 'border-gray-300'
                        }`}
                        placeholder="e.g., 2020"
                      />
                      {isFieldInvalid('established_year') && (
                        <p className="mt-1 text-sm text-red-600">
                          {getFieldError('established_year', form.established_year || '')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-center pt-4">
                  <Button2
                    type="submit"
                    disabled={loading || !user?.is_authenticated}
                    className="px-8 sm:px-12 py-3 sm:py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white text-lg font-semibold rounded-xl transition-all duration-200 min-w-[200px]"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Creating...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center">
                        <Save className="w-5 h-5 mr-2" />
                        Create Department
                      </div>
                    )}
                  </Button2>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="text-center mt-6">
          <p className="text-gray-600 text-sm">
            Fields marked with * are required. Department code should be unique and typically 2-6 characters.
          </p>
        </div>
      </div>
    </div>
  );
}