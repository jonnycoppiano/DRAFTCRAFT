import React, { useState, useEffect } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';
import { BLUEPRINT_LIMITS } from '../utils/firestoreStorage';
import {
  Lock,
  Mail,
  UserPlus,
  LogIn,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Send,
  LogOut,
  KeyRound,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  reasonMessage?: string | null;
  onVerifiedReady?: (user: User) => void;
}

type AuthMode = 'signin' | 'signup' | 'reset';

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password).';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  reasonMessage,
  onVerifiedReady,
}) => {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const isSignedInUnverified = Boolean(currentUser && !currentUser.emailVerified);
  const isSignedInVerified = Boolean(currentUser && currentUser.emailVerified);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim().slice(0, BLUEPRINT_LIMITS.EMAIL_MAX);

    if (mode === 'reset') {
      if (!cleanEmail) {
        setErrorMsg('Enter your account email address to send a reset link.');
        return;
      }
      setIsSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg(`Password reset email sent to ${cleanEmail}. Check your inbox.`);
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!cleanEmail || !password) {
      setErrorMsg('Email and password are required.');
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setIsSubmitting(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const cleanName = displayName.trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        await sendEmailVerification(cred.user);
        setInfoMsg(
          `Account created! A verification link has been sent to ${cleanEmail}. Verify your email to unlock saving.`
        );
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Sign in
    setIsSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (cred.user.emailVerified) {
        onVerifiedReady?.(cred.user);
        onClose();
      } else {
        setInfoMsg(
          'Your email is not verified yet. Please click the verification link in your inbox, or resend it below.'
        );
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg(`Verification email re-sent to ${auth.currentUser.email}.`);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        onVerifiedReady?.(auth.currentUser);
        onClose();
      } else {
        setErrorMsg(
          'Email still shows as unverified. Click the link in your inbox (check spam) and try again.'
        );
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setIsSubmitting(true);
    try {
      await signOut(auth);
      setInfoMsg('Signed out.');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-100">
                {isSignedInVerified
                  ? 'DraftCraft Account'
                  : isSignedInUnverified
                    ? 'Verify Your Email to Save'
                    : 'Account Required to Save'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                Email & password authentication for cloud project saving
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {reasonMessage && !isSignedInVerified && (
            <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/25 text-teal-200 leading-relaxed">
              {reasonMessage}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{infoMsg}</span>
            </div>
          )}

          {/* Signed in & Verified summary */}
          {isSignedInVerified && currentUser && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Signed in as</span>
                  <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30 text-[10px] font-semibold">
                    Verified
                  </span>
                </div>
                <div className="text-sm font-bold text-neutral-100">
                  {currentUser.displayName || 'Screenwriter'}
                </div>
                <div className="text-neutral-400 font-mono-numbers">{currentUser.email}</div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={handleSignOut}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Signed in but awaiting email verification */}
          {isSignedInUnverified && currentUser && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-950 border border-amber-500/30 space-y-2">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Mail className="w-4 h-4" />
                  <span>Verification Pending</span>
                </div>
                <p className="text-neutral-300 leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-semibold text-white">{currentUser.email}</span>. Click the
                  link in your inbox, then press the button below to enable saving.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={handleCheckVerification}
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>I Verified My Email — Unlock Saving</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleResendVerification}
                    disabled={isSubmitting}
                    className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5 text-teal-400" />
                    <span>Resend Email</span>
                  </button>
                  <button
                    onClick={handleSignOut}
                    disabled={isSubmitting}
                    className="py-2 px-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-neutral-200 font-medium transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Signed out: Email & Password Forms */}
          {!currentUser && (
            <>
              <div className="flex items-center gap-1 p-1 bg-neutral-950 rounded-xl border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    mode === 'signup'
                      ? 'bg-neutral-800 text-teal-300 border border-neutral-700'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`flex-1 py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    mode === 'signin'
                      ? 'bg-neutral-800 text-teal-300 border border-neutral-700'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-neutral-300 font-medium mb-1">
                      Screenwriter / Producer Name
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                      placeholder="e.g. Jordan Rivera"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-neutral-100 focus:outline-none focus:border-teal-400"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-neutral-300 font-medium mb-1">
                    Email Address <span className="text-teal-400">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                    placeholder="you@studio.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-neutral-100 focus:outline-none focus:border-teal-400"
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label className="block text-neutral-300 font-medium mb-1">
                      Password <span className="text-teal-400">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-neutral-100 focus:outline-none focus:border-teal-400"
                    />
                  </div>
                )}

                {mode === 'signup' && (
                  <div>
                    <label className="block text-neutral-300 font-medium mb-1">
                      Confirm Password <span className="text-teal-400">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-neutral-100 focus:outline-none focus:border-teal-400"
                    />
                  </div>
                )}

                {mode === 'signin' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setMode('reset')}
                      className="text-[11px] text-teal-400 hover:text-teal-300 underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {mode === 'reset' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setMode('signin')}
                      className="text-[11px] text-teal-400 hover:text-teal-300 underline"
                    >
                      Back to Sign In
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {mode === 'signup' ? (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{isSubmitting ? 'Creating Account...' : 'Create Account & Save'}</span>
                    </>
                  ) : mode === 'signin' ? (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>{isSubmitting ? 'Signing In...' : 'Sign In to DraftCraft'}</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>{isSubmitting ? 'Sending Reset...' : 'Send Reset Email'}</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
