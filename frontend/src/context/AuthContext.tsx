'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  onAuthStateChanged,
  updateProfile,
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
  description?: string;
  isSystem?: boolean;
  permissions: Record<string, SectionPermissions>;
}

export interface UserProfile {
  _id: string;
  firebaseUid: string;
  email: string;
  name: string;
  department?: string;
  membershipId?: string;
  isSuperAdmin?: boolean;
  isCoreMember?: boolean;
  designation?: string;
  tier?: string;
  roleId?: RoleData | null;
  memberDoc?: any;
}

interface AuthContextType {
  fbUser: FirebaseUser | null;
  user: UserProfile | null;
  role: RoleData | null;
  isSuperAdmin: boolean;
  loading: boolean;
  hasPermission: (section: string, action?: keyof SectionPermissions) => boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const authActionInFlightRef = useRef(false);

  const fetchProfile = async (throwOnError = false): Promise<UserProfile | null> => {
    try {
      const res = await api.get('/auth/me');
      if (res.success && res.data) {
        setUser(res.data);
        return res.data;
      }
      if (throwOnError) {
        throw new Error(res.message || 'Unable to verify your member profile.');
      }
      return null;
    } catch (err: any) {
      const msg = String(err.message || '');
      if (msg.includes('deactivated') || msg.includes('not a registered member')) {
        await fbSignOut(auth).catch(() => {});
        setUser(null);
        setFbUser(null);
        throw new Error(msg);
      }
      if (err.status === 403) {
        await fbSignOut(auth).catch(() => {});
        setUser(null);
        setFbUser(null);
        throw new Error(
          msg || 'You are not a registered member of IEEE STB. Only verified members can access this portal.'
        );
      }
      setUser(null);
      if (throwOnError) {
        throw err;
      }
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFbUser(currentUser);
      if (currentUser) {
        if (!authActionInFlightRef.current) {
          try {
            await fetchProfile(false);
          } catch {
            // Handled safely inside fetchProfile
          }
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    setLoading(true);
    authActionInFlightRef.current = true;
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      await fetchProfile(true);
    } catch (err: any) {
      await fbSignOut(auth).catch(() => {});
      setUser(null);
      setFbUser(null);
      throw err;
    } finally {
      authActionInFlightRef.current = false;
      setLoading(false);
    }
  };

  const register = async (email: string, pass: string, name: string) => {
    setLoading(true);
    authActionInFlightRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });
      // Sync user into Mongo (verifies member status cleanly without concurrent onAuthStateChanged race)
      await api.post('/auth/sync', { name });
      await fetchProfile(true);
    } catch (err: any) {
      await fbSignOut(auth).catch(() => {});
      setUser(null);
      setFbUser(null);
      throw err;
    } finally {
      authActionInFlightRef.current = false;
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    authActionInFlightRef.current = true;
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      await api.post('/auth/sync', { name: cred.user.displayName || '' });
      await fetchProfile(true);
    } catch (err: any) {
      await fbSignOut(auth).catch(() => {});
      setUser(null);
      setFbUser(null);
      throw err;
    } finally {
      authActionInFlightRef.current = false;
      setLoading(false);
    }
  };

  const logout = async () => {
    await fbSignOut(auth);
    setUser(null);
    setFbUser(null);
  };

  const isSuperAdmin = Boolean(user?.isSuperAdmin);
  const role = (user?.roleId as RoleData) || null;

  const hasPermission = (section: string, action: keyof SectionPermissions = 'view'): boolean => {
    if (!user) return false;
    if (user.isSuperAdmin) return true;
    if (!role || !role.permissions) return false;
    const sectionPerm = role.permissions[section];
    return Boolean(sectionPerm && sectionPerm[action]);
  };

  return (
    <AuthContext.Provider
      value={{
        fbUser,
        user,
        role,
        isSuperAdmin,
        loading,
        hasPermission,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshProfile: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
