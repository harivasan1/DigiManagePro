import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { ENV_CONFIG } from '../config/env';
import {
  canSwitchAccountType,
  needsAccountTypeSetup,
  normalizeGstin,
  type AccountType,
  type CompanyDetails,
  type SoloDetails,
} from '../config/accountSetup';
import type { PlanId } from '../config/plans';
import {
  auth,
  db,
  functions,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type { DemoRole } from '../types/app';

export interface ActiveMembership {
  orgId: string;
  uid: string;
  displayName: string;
  role: DemoRole;
  assignedClientIds: string[];
  status: 'active' | 'suspended' | 'invited';
}

export interface OrganizationSummary {
  orgId: string;
  name: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  defaultTimezone: string;
  planTier: string;
  accountType?: AccountType;
  companyDetails?: CompanyDetails;
  soloDetails?: SoloDetails;
  chosenPlan?: PlanId;
  createdAt?: unknown;
  isDemo: boolean;
}

export interface CreateOrgParams {
  name: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  defaultTimezone: string;
  accountType?: AccountType;
  companyDetails?: CompanyDetails;
  soloDetails?: SoloDetails;
  chosenPlan?: PlanId;
  isDemo?: boolean;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isEmailVerified: boolean;
  membership: ActiveMembership | null;
  organization: OrganizationSummary | null;
  memberCount: number;
  needsAccountSetup: boolean;
  firestoreOnline: boolean;
  loadingOrg: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  createOrgForUser: (params: CreateOrgParams) => Promise<string>;
  updateOrganizationAccountType: (params: {
    accountType: AccountType;
    companyDetails?: CompanyDetails;
    soloDetails?: SoloDetails;
    chosenPlan?: PlanId;
    memberCountOverride?: number;
  }) => Promise<void>;
  acceptOrgInvite: (inviteId: string) => Promise<{ orgId: string; role: DemoRole }>;
  refreshMembership: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please sign in with email and password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Google sign-in is blocked because "${host}" is not in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not configured yet for this project.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return 'Firebase API key or app configuration is not authorized for this domain.';
    case 'auth/internal-error':
      return 'Google sign-in could not complete. Verify this domain is authorized in Firebase Console and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default: {
      if (err instanceof Error) {
        const raw = err.message;
        // Avoid dumping raw Firestore JSON payloads into the auth error banner.
        if (raw.startsWith('{') && raw.includes('"authInfo"')) {
          try {
            const parsed = JSON.parse(raw) as { error?: string };
            if (parsed.error) return parsed.error;
          } catch {
            // Fall through to raw message
          }
        }
        return raw;
      }
      return 'Authentication failed. Please try again.';
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [verificationTick, setVerificationTick] = useState(0);
  const [authReady, setAuthReady] = useState(false);
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [organization, setOrganization] = useState<OrganizationSummary | null>(null);
  const [memberCount, setMemberCount] = useState(1);
  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [loadingOrg, setLoadingOrg] = useState(false);

  const loadMembershipForUser = useCallback(async (currentUser: User | null) => {
    if (!currentUser || !currentUser.emailVerified) {
      setMembership(null);
      setOrganization(null);
      setMemberCount(1);
      return;
    }
    setLoadingOrg(true);
    try {
      const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
      const activeOrgId = userSnap.exists()
        ? (userSnap.data().activeOrgId as string | undefined)
        : undefined;

      if (!activeOrgId) {
        setMembership(null);
        setOrganization(null);
        setMemberCount(1);
        return;
      }

      const [memberSnap, orgSnap] = await Promise.all([
        getDoc(doc(db, 'organizations', activeOrgId, 'members', currentUser.uid)),
        getDoc(doc(db, 'organizations', activeOrgId)),
      ]);

      if (memberSnap.exists()) {
        setMembership(memberSnap.data() as ActiveMembership);
      } else {
        setMembership(null);
      }

      if (orgSnap.exists()) {
        setOrganization(orgSnap.data() as OrganizationSummary);
        try {
          const membersSnap = await getDocs(collection(db, 'organizations', activeOrgId, 'members'));
          setMemberCount(Math.max(1, membersSnap.size));
        } catch {
          // Non-admin roles cannot list all members; keep safe baseline
          setMemberCount(1);
        }
      } else {
        setOrganization(null);
        setMemberCount(1);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('offline')) {
        setFirestoreOnline(false);
      }
      setMembership(null);
      setOrganization(null);
      setMemberCount(1);
    } finally {
      setLoadingOrg(false);
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection().then((res) => setFirestoreOnline(!res.offline));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      void loadMembershipForUser(nextUser);
    });
    return unsub;
  }, [loadMembershipForUser]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user.emailVerified) {
      try {
        const userRef = doc(db, 'users', cred.user.uid);
        const existing = await getDoc(userRef);
        if (!existing.exists()) {
          await setDoc(userRef, {
            uid: cred.user.uid,
            email: (cred.user.email ?? '').slice(0, 200),
            displayName: (cred.user.displayName?.trim() || 'Workspace User').slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        // Non-fatal: Firebase Auth already succeeded, and createOrgForUser ensures users/{uid} exists.
        console.warn(
          'Google sign-in profile sync deferred:',
          err instanceof Error ? err.message : String(err)
        );
      }
    }
  }, []);

  const sendReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshUserVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    // Firebase mutates currentUser in place; bump tick so React updates isEmailVerified consumers.
    setVerificationTick((t) => t + 1);
    if (refreshed.emailVerified) {
      await loadMembershipForUser(refreshed);
      return true;
    }
    return false;
  }, [loadMembershipForUser]);

  const createOrgForUser = useCallback(
    async (params: CreateOrgParams): Promise<string> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) {
        throw new Error('Verified sign-in is required before creating an organization.');
      }

      const accountType: AccountType = params.accountType ?? 'company';
      const chosenPlan: PlanId = params.chosenPlan ?? 'free';
      const cleanCompanyDetails =
        accountType === 'company' && params.companyDetails
          ? {
              companyName: params.companyDetails.companyName.trim().slice(0, 120),
              companySize: params.companyDetails.companySize,
              country: params.companyDetails.country.trim().slice(0, 80),
              industry: params.companyDetails.industry.trim().slice(0, 80),
              ...(normalizeGstin(params.companyDetails.gstNumber)
                ? { gstNumber: normalizeGstin(params.companyDetails.gstNumber) }
                : {}),
              companyRole: params.companyDetails.companyRole.trim().slice(0, 80),
            }
          : undefined;
      const cleanSoloDetails =
        accountType === 'solo' && params.soloDetails
          ? {
              fullName: params.soloDetails.fullName.trim().slice(0, 120),
              country: params.soloDetails.country.trim().slice(0, 80),
              primaryFocus: params.soloDetails.primaryFocus,
            }
          : undefined;

      const payload: CreateOrgParams = {
        name: params.name.trim().slice(0, 120),
        defaultCurrency: params.defaultCurrency,
        defaultTimezone: params.defaultTimezone.slice(0, 64),
        accountType,
        ...(cleanCompanyDetails ? { companyDetails: cleanCompanyDetails } : {}),
        ...(cleanSoloDetails ? { soloDetails: cleanSoloDetails } : {}),
        chosenPlan,
        isDemo: Boolean(params.isDemo),
      };

      if (ENV_CONFIG.useCloudFunctions) {
        const fn = httpsCallable<CreateOrgParams, { orgId: string }>(functions, 'createOrganization');
        const res = await fn(payload);
        await loadMembershipForUser(current);
        return res.data.orgId;
      }

      // Atomic Spark-compatible bootstrap matching firestore.rules existsAfter/getAfter checks.
      // Role is strictly 'Agency Owner' (never accepted from client input).
      const orgId = `org_${current.uid.slice(0, 10)}_${Date.now().toString(36)}`;
      const userRef = doc(db, 'users', current.uid);
      const userSnap = await getDoc(userRef);
      const batch = writeBatch(db);
      const displayName = (current.displayName?.trim() || 'Agency Owner').slice(0, 120);

      batch.set(doc(db, 'organizations', orgId), {
        orgId,
        name: payload.name,
        defaultCurrency: payload.defaultCurrency,
        defaultTimezone: payload.defaultTimezone,
        planTier: 'Trial',
        accountType,
        ...(cleanCompanyDetails ? { companyDetails: cleanCompanyDetails } : {}),
        ...(cleanSoloDetails ? { soloDetails: cleanSoloDetails } : {}),
        chosenPlan,
        isDemo: Boolean(payload.isDemo),
        createdBy: current.uid,
        updatedBy: current.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'organizations', orgId, 'members', current.uid), {
        orgId,
        uid: current.uid,
        displayName,
        role: 'Agency Owner' as DemoRole,
        assignedClientIds: [],
        status: 'active',
        createdBy: current.uid,
        updatedBy: current.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (userSnap.exists()) {
        // Preserve immutable uid, email, and createdAt required by firestore.rules on update
        batch.update(userRef, {
          displayName,
          activeOrgId: orgId,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(userRef, {
          uid: current.uid,
          email: (current.email ?? '').slice(0, 200),
          displayName,
          activeOrgId: orgId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
      }

      await loadMembershipForUser(current);
      return orgId;
    },
    [loadMembershipForUser]
  );

  const updateOrganizationAccountType = useCallback(
    async (params: {
      accountType: AccountType;
      companyDetails?: CompanyDetails;
      soloDetails?: SoloDetails;
      chosenPlan?: PlanId;
      memberCountOverride?: number;
    }): Promise<void> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified || !organization) {
        throw new Error('Verified organization membership is required to update account type.');
      }
      const effectiveMemberCount = params.memberCountOverride ?? memberCount;
      const fromType: AccountType = organization.accountType ?? 'company';
      if (organization.accountType && fromType !== params.accountType) {
        const check = canSwitchAccountType({
          from: fromType,
          to: params.accountType,
          memberCount: effectiveMemberCount,
        });
        if (!check.allowed) {
          throw new Error(check.reason);
        }
      }

      const patch: Record<string, unknown> = {
        accountType: params.accountType,
        updatedBy: current.uid,
        updatedAt: serverTimestamp(),
      };
      // Note: chosenPlan is backend-only on organization updates per firestore.rules.
      if (params.accountType === 'company' && params.companyDetails) {
        const cleanGst = normalizeGstin(params.companyDetails.gstNumber);
        patch.companyDetails = {
          companyName: params.companyDetails.companyName.trim().slice(0, 120),
          companySize: params.companyDetails.companySize,
          country: params.companyDetails.country.trim().slice(0, 80),
          industry: params.companyDetails.industry.trim().slice(0, 80),
          ...(cleanGst ? { gstNumber: cleanGst } : {}),
          companyRole: params.companyDetails.companyRole.trim().slice(0, 80),
        };
      } else if (params.accountType === 'solo' && params.soloDetails) {
        patch.soloDetails = {
          fullName: params.soloDetails.fullName.trim().slice(0, 120),
          country: params.soloDetails.country.trim().slice(0, 80),
          primaryFocus: params.soloDetails.primaryFocus,
        };
      }

      try {
        await updateDoc(doc(db, 'organizations', organization.orgId), patch);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `organizations/${organization.orgId}`);
      }

      await loadMembershipForUser(current);
    },
    [loadMembershipForUser, memberCount, organization]
  );

  const acceptOrgInvite = useCallback(
    async (inviteId: string): Promise<{ orgId: string; role: DemoRole }> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) {
        throw new Error('Please sign in with a verified email matching the invitation.');
      }
      if (!ENV_CONFIG.useCloudFunctions) {
        throw new Error(
          'Accepting invitations requires deploying Cloud Functions 2nd Gen (set VITE_USE_CLOUD_FUNCTIONS=true).'
        );
      }
      const fn = httpsCallable<{ inviteId: string }, { orgId: string; role: DemoRole }>(
        functions,
        'acceptInvitation'
      );
      const res = await fn({ inviteId });
      await loadMembershipForUser(current);
      return res.data;
    },
    [loadMembershipForUser]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setMembership(null);
    setOrganization(null);
    setMemberCount(1);
  }, []);

  const refreshMembership = useCallback(async () => {
    await loadMembershipForUser(auth.currentUser);
  }, [loadMembershipForUser]);

  const needsAccountSetup = Boolean(
    user &&
      user.emailVerified &&
      !loadingOrg &&
      organization &&
      needsAccountTypeSetup(organization)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isEmailVerified: verificationTick >= 0 && Boolean(user?.emailVerified),
        membership,
        organization,
        memberCount,
        needsAccountSetup,
        firestoreOnline,
        loadingOrg,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendReset,
        resendVerification,
        refreshUserVerification,
        createOrgForUser,
        updateOrganizationAccountType,
        acceptOrgInvite,
        refreshMembership,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
