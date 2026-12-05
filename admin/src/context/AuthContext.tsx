'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { api } from '../lib/api';

export interface SectionPermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  publish: boolean;
}

export interface RoleData {
  _id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: Record<string, SectionPermissions>;
}

export interface UserProfile {
  _id: string;
  firebaseUid: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  avatar?: string;
  roleId?: RoleData;
}

const DEVELOPER_ACCESS_EMAIL = 'developer.access@admin';
const FACULTY_SUPERADMIN_EMAIL = 'nitin.saxena@kiet.edu';
const ALLOWED_SUPER_ADMIN_EMAILS = [FACULTY_SUPERADMIN_EMAIL, DEVELOPER_ACCESS_EMAIL];

interface AuthContextType {
  fbUser: FirebaseUser | null;
  user: UserProfile | null;
  role: RoleData | null;
  isSuperAdmin: boolean;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (section: string, action?: keyof SectionPermissions) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const clearInvalidSession = async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('dev_admin_token');
    }
    await fbSignOut(auth).catch(() => {});
    setUser(null);
    setFbUser(null);
  };

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/me');
      const profile = res?.data;
      const emailLower = (profile?.email || '').toLowerCase().trim();
      if (
        res.success &&
        profile &&
        profile.isSuperAdmin === true &&
        ALLOWED_SUPER_ADMIN_EMAILS.includes(emailLower)
      ) {
        setUser(profile);
        return profile;
      }
      await clearInvalidSession();
      throw new Error('Access denied: Only authorized Super Admin accounts can sign in.');
    } catch (err) {
      await clearInvalidSession();
      throw err;
    }
  };

  useEffect(() => {
    // Check if signed developer admin session is active
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('dev_admin_token');
      if (storedToken) {
        if (storedToken.startsWith('adm1.')) {
          fetchProfile()
            .catch(() => {})
            .finally(() => setLoading(false));
          return;
        }
        localStorage.removeItem('dev_admin_token');
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const emailLower = (currentUser.email || '').toLowerCase().trim();
        if (!ALLOWED_SUPER_ADMIN_EMAILS.includes(emailLower)) {
          await clearInvalidSession();
          setLoading(false);
          return;
        }
        setFbUser(currentUser);
        try {
          await fetchProfile();
        } catch {
          // Handled safely via clearInvalidSession inside fetchProfile
        }
      } else {
        setFbUser(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, pass: string) => {
    const normalizedEmail = email.toLowerCase().trim();
    if (!ALLOWED_SUPER_ADMIN_EMAILS.includes(normalizedEmail)) {
      throw new Error(
        'Access denied: Only authorized Super Admin credentials are valid for this portal.'
      );
    }

    setLoading(true);
    try {
      if (normalizedEmail === DEVELOPER_ACCESS_EMAIL) {
        await fbSignOut(auth).catch(() => {});
        const res = await api.post('/auth/admin-login', {
          email: normalizedEmail,
          password: pass,
        });
        if (!res?.token) {
          throw new Error(res?.message || 'Invalid Super Admin credentials.');
        }
        if (typeof window !== 'undefined') {
          localStorage.setItem('dev_admin_token', res.token);
        }
        await fetchProfile();
      } else {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('dev_admin_token');
        }
        await signInWithEmailAndPassword(auth, normalizedEmail, pass);
        await fetchProfile();
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('dev_admin_token');
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ login_hint: FACULTY_SUPERADMIN_EMAIL });
      const cred = await signInWithPopup(auth, provider);
      const signedEmail = (cred.user?.email || '').toLowerCase().trim();
      if (signedEmail !== FACULTY_SUPERADMIN_EMAIL) {
        await fbSignOut(auth).catch(() => {});
        throw new Error(
          `Access denied: Google login is restricted exclusively to ${FACULTY_SUPERADMIN_EMAIL}.`
        );
      }
      await fetchProfile();
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await clearInvalidSession();
  };

  const isSuperAdmin = Boolean(
    user?.isSuperAdmin && ALLOWED_SUPER_ADMIN_EMAILS.includes((user.email || '').toLowerCase().trim())
  );
  const role = (user?.roleId as RoleData) || null;

  const hasPermission = (section: string, action: keyof SectionPermissions = 'view'): boolean => {
    if (!user || !isSuperAdmin) return false;
    if (isSuperAdmin) return true;
    if (!role || !role.permissions) return false;

    const sectionPerm = role.permissions[section];
    if (!sectionPerm) return false;
    return Boolean(sectionPerm[action]);
  };

  return (
    <AuthContext.Provider
      value={{
        fbUser,
        user,
        role,
        isSuperAdmin,
        loading,
        login,
        loginWithGoogle,
        logout,
        hasPermission,
        refreshUser: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

