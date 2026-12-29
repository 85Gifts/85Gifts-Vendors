'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Vendor, AuthContextType, RegisterData } from '../app/types/vendor';
import { apiClient, ApiError } from '../lib/api';

const VendorAuthContext = createContext<AuthContextType | undefined>(undefined);

function unwrapVendor(data: any): any {
  const payload = data?.data?.data ?? data?.data ?? data;
  return payload?.vendor ?? payload;
}

function persistVendorIdentity(vendor: any) {
  const vendorId = vendor?._id || vendor?.id;
  if (vendorId) {
    localStorage.setItem('vendorId', String(vendorId));
  }
  if (vendor?.name) {
    localStorage.setItem('vendorName', vendor.name);
  }
}

export function VendorAuthProvider({ children }: { children: ReactNode }) {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string>("");
  const [isMounted, setIsMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    // Skip auth check on login/register/auth pages and public pages
    const isAuthPage = pathname === '/login' || 
                       pathname === '/register' || 
                       pathname === '/forgot-password' ||
                       pathname?.startsWith('/auth/') ||
                       pathname?.startsWith('/reset-password') || 
                       pathname?.startsWith('/verify-email') ||
                       pathname === '/verifyEmail';
    
    // Public routes that don't require authentication
    const isPublicRoute = pathname?.startsWith("/events") || 
                         pathname?.startsWith('/event/') || 
                         pathname === '/' ||
                         pathname?.startsWith('/booking-success') ||
                         pathname?.startsWith('/inventory/') ||
                         pathname?.startsWith('/storefronts') ||
                         pathname?.startsWith('/store/') ||
                         pathname === '/developer' ||
                         pathname?.startsWith('/developer/') ||
                         pathname?.startsWith('/order/') ||
                         pathname?.startsWith('/reseller-dashboard') ||
                         pathname?.startsWith('/admin');

    // Pages that should still validate an existing session (logged-in users
    // get redirected or see session-aware CTAs). The check is silent: a 401
    // simply leaves `vendor` null.
    const isSessionAwarePage =
      pathname === '/' ||
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/developer' ||
      pathname?.startsWith('/developer/');

    if (!isAuthPage && !isPublicRoute) {
      checkAuth();
    } else if (isSessionAwarePage) {
      checkAuth();
    } else {
      // On other auth pages and public routes, just set loading to false
      setLoading(false);
    }
  }, [pathname, isMounted]);

  const checkAuth = async () => {
    try {
      setAuthError("");
      const data = await apiClient('/api/profile');
      const vendorData = unwrapVendor(data);
      setVendor(vendorData);
      persistVendorIdentity(vendorData);
    } catch (error: any) {
      const apiError = error as ApiError;
      console.error('Auth check failed:', error);
      if (apiError.status === 401 || apiError.status === 403) {
        setVendor(null);
        // Clear vendor data from localStorage if not authenticated
        localStorage.removeItem('vendorId');
        localStorage.removeItem('vendorName');
      } else {
        setAuthError(apiError.message || "Auth check failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshAuth = async () => {
    setLoading(true);
    await checkAuth();
  };

  const register = async (userData: RegisterData) => {
    const data = await apiClient('/api/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return data;
  };

  const login = async (email: string, password: string) => {
    const data = await apiClient('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    // The API route returns { success: true, vendor: {...}, message: '...' }
    if (data.vendor) {
      setVendor(data.vendor);
      persistVendorIdentity(data.vendor);
    }
    return data;
  };

  const logout = async () => {
    console.log('🔴 LOGOUT CALLED - Starting logout process...');
    
    // Clear vendor state
    setVendor(null);
    console.log('✓ Vendor state cleared');
    
    // Clear all localStorage
    localStorage.removeItem('vendorId');
    localStorage.removeItem('vendorName');
    console.log('✓ localStorage cleared');
    
    // Clear all client-accessible cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    console.log('✓ Client cookies cleared');
    
    // Call logout API to clear HttpOnly cookies on server
    try {
      console.log('🔄 Calling logout API to clear HttpOnly cookies...');
      await fetch('/api/logout', { 
        method: 'POST',
        credentials: 'include' 
      });
      console.log('✓ Server cookies cleared');
    } catch (error) {
      console.error('Logout API error (continuing anyway):', error);
    }
    
    console.log('🔄 Redirecting to /login...');
    // Hard redirect to login page
    window.location.href = '/login';
  };

  const updateProfile = async (updates: Partial<Vendor>) => {
    const data = await apiClient('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    
    // Update vendor state with the updated data
    if (data) {
      setVendor(data);
    }
    return data;
  };

  // Forgot password (sends reset email)
  const forgotPassword = async (email: string) => {
    const data = await apiClient('/api/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    return data;
  };

  // Google OAuth (server redirect flow via backend).
  // Navigates to /api/auth/google which 302s to
  // {BACKEND}/api/vendors/auth/google -> Google consent.
  const loginWithGoogle = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <VendorAuthContext.Provider
      value={{
        vendor,
        loading,
        authError,
        register,
        login,
        loginWithGoogle,
        logout,
        updateProfile,
        forgotPassword, // Add this line
        refreshAuth,
        isAuthenticated: !!vendor,
      }}
    >
      {children}
    </VendorAuthContext.Provider>
  );
}

export const useVendorAuth = () => {
  const context = useContext(VendorAuthContext);
  if (!context) {
    throw new Error('useVendorAuth must be used within VendorAuthProvider');
  }
  return context;
};
