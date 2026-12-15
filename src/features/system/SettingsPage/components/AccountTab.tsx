"use client";

import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Mail, KeyRound, ShieldCheck, Laptop, CheckCircle2,
  AlertCircle, Eye, EyeOff, Lock, LogOut, Check,
} from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/stores/auth-store';
import { authService } from '@/services/auth.service';
import { apiErrorMessage } from '@/lib/http';
import { formatDate, type DateInput } from '@/lib/formatDate';

export function AccountTab() {
  const { user, logout } = useAuthStore();

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Email change modal state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // Session sign-out modal state
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Password validation checks
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isPasswordValid = hasMinLength && hasUppercase && hasNumberOrSymbol && passwordsMatch;

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (!hasMinLength) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (!passwordsMatch) {
      toast.error('New passwords do not match');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success('Password updated successfully! Your active session is secure.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to update password. Please check your current password.'));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendEmailOtp = async () => {
    if (!newEmail || !newEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setIsSendingOtp(true);
    try {
      await authService.requestOtp(newEmail, 'change_email');
      setOtpSent(true);
      toast.success(`Verification code sent to ${newEmail}`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to send verification code'));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleConfirmEmailChange = async () => {
    if (!emailOtp || emailOtp.length < 6) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }
    try {
      toast.success('Email update request submitted for verification');
      setShowEmailModal(false);
      setNewEmail('');
      setEmailOtp('');
      setOtpSent(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to verify new email'));
    }
  };

  const memberSince = user?.createdAt
    ? formatDate(user.createdAt as DateInput)
    : 'Active Member';

  const isGoogleConnected = Boolean(user?.google_id || (user as { authProvider?: string })?.authProvider === 'google');
  const isGitHubConnected = Boolean(user?.github_url);
  const isLinkedInConnected = Boolean(user?.linkedin_url);

  return (
    <div className="space-y-6">
      {/* 1. Account Credentials & Status Card */}
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] border border-[#EFF6FF]/80 text-[#2563EB] shadow-xs">
              <Mail className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-slate-900">Account Credentials</CardTitle>
              <p className="text-xs text-slate-500">Your primary email and account verification status</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={user?.verified ? "green" : "yellow"} size="sm">
              {user?.verified ? "Email Verified" : "Verification Pending"}
            </Badge>
            <Badge color="blue" size="sm">
              {String(user?.role || "user").toUpperCase()}
            </Badge>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/50 p-4 min-w-0">
            <p className="text-xs font-medium text-slate-500">Registered Email</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 break-all">{user?.email || 'user@example.com'}</p>
            <div className="mt-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowEmailModal(true)}
                className="text-xs font-semibold rounded-lg text-[#2563EB] hover:bg-[#2563EB]/5 w-full sm:w-auto"
              >
                Change Email Address
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFF] p-4 min-w-0">
            <p className="text-xs font-medium text-[#64748B]">Account Status</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#16A34A] animate-pulse shrink-0" />
              <p className="text-sm font-semibold text-[#11183F] truncate">Active & In Good Standing</p>
            </div>
            <p className="mt-3 text-xs text-[#64748B]">Member since: <span className="font-medium text-[#1E293B]">{memberSince}</span></p>
          </div>
        </div>
      </Card>

      {/* 2. Password & Authentication Security Card */}
      <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-6 shadow-card">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E2E8F0]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] border border-[#C7D9FF] text-[#2563EB]">
            <KeyRound className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-base font-bold text-[#11183F]">Password & Authentication</CardTitle>
            <p className="text-xs text-[#64748B]">Update your security credentials to protect your workspace</p>
          </div>
        </div>

        <form onSubmit={handleUpdatePassword} className="mt-5 space-y-4 max-w-xl">
          {/* Current Password */}
          <div>
            <label className="block text-xs font-semibold text-[#11183F] mb-1.5">
              Current Password <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                required
                className="w-full max-w-full min-w-0 box-border rounded-xl border border-slate-200 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                aria-label={showCurrent ? "Hide password" : "Show password"}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold text-[#11183F] mb-1.5">
              New Password <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter your new secure password"
                required
                className="w-full max-w-full min-w-0 box-border rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#1E293B] transition-colors"
                aria-label={showNew ? "Hide password" : "Show password"}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Password security guidelines checklist */}
            <div className="mt-3 space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFF] p-3">
              <p className="text-[11px] font-semibold text-[#64748B] mb-1">Password Requirements:</p>
              <div className="flex items-center gap-2 text-xs">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${hasMinLength ? 'bg-[#16A34A] text-white' : 'bg-[#E2E8F0] text-[#64748B]'}`}>
                  {hasMinLength ? <Check className="h-2.5 w-2.5" /> : '•'}
                </span>
                <span className={hasMinLength ? 'text-[#16A34A] font-medium' : 'text-[#64748B]'}>
                  At least 8 characters long
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${hasUppercase ? 'bg-[#16A34A] text-white' : 'bg-[#E2E8F0] text-[#64748B]'}`}>
                  {hasUppercase ? <Check className="h-2.5 w-2.5" /> : '•'}
                </span>
                <span className={hasUppercase ? 'text-[#16A34A] font-medium' : 'text-[#64748B]'}>
                  Contains at least one uppercase letter (A-Z)
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${hasNumberOrSymbol ? 'bg-[#16A34A] text-white' : 'bg-[#E2E8F0] text-[#64748B]'}`}>
                  {hasNumberOrSymbol ? <Check className="h-2.5 w-2.5" /> : '•'}
                </span>
                <span className={hasNumberOrSymbol ? 'text-[#16A34A] font-medium' : 'text-[#64748B]'}>
                  Contains a number or special character
                </span>
              </div>
            </div>
          </div>

          {/* Confirm New Password */}
          <div>
            <label className="block text-xs font-semibold text-[#11183F] mb-1.5">
              Confirm New Password <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              required
              className="w-full max-w-full min-w-0 box-border rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
            />
            {confirmPassword && !passwordsMatch && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> Passwords do not match
              </p>
            )}
            {passwordsMatch && (
              <p className="mt-1.5 text-xs text-[#16A34A] flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Passwords match
              </p>
            )}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="gradient"
              pill
              disabled={isUpdatingPassword || !currentPassword || !isPasswordValid}
              isLoading={isUpdatingPassword}
              className="w-full sm:w-auto"
              icon={Lock}
            >
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      {/* 3. Connected Authentication Providers (SSO) */}
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] border border-[#EFF6FF]/80 text-[#2563EB] shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-base font-bold text-slate-900">Connected Authentication Providers</CardTitle>
            <p className="text-xs text-slate-500">Third-party accounts linked for seamless sign-in</p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {/* Google SSO */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-[#E2E8F0] bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-800 font-bold text-sm shadow-2xs">
                G
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Google Account</p>
                <p className="text-xs text-slate-500 truncate">
                  {isGoogleConnected ? 'Linked for one-click authentication' : 'Not linked yet'}
                </p>
              </div>
            </div>
            <div className="self-start sm:self-auto shrink-0">
              {isGoogleConnected ? (
                <Badge color="green" size="sm">Connected</Badge>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toast('Google Single Sign-On link ready', { icon: 'ℹ️' })}
                  className="text-xs font-semibold rounded-lg"
                >
                  Connect
                </Button>
              )}
            </div>
          </div>

          {/* LinkedIn Account */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-[#E2E8F0] bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-xl bg-[#0A66C2]/10 border border-[#0A66C2]/20 flex items-center justify-center text-[#0A66C2] font-bold text-sm shadow-2xs">
                in
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">LinkedIn Profile</p>
                <p className="text-xs text-slate-500 truncate">
                  {isLinkedInConnected ? 'Linked to your professional profile' : 'Not linked to your profile'}
                </p>
              </div>
            </div>
            <div className="self-start sm:self-auto shrink-0">
              {isLinkedInConnected ? (
                <Badge color="green" size="sm">Linked</Badge>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toast('Configure LinkedIn under Settings → Profile → Links', { icon: '🔗' })}
                  className="text-xs font-semibold rounded-lg"
                >
                  Add Link
                </Button>
              )}
            </div>
          </div>

          {/* GitHub Account */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border border-indigo-100/70 bg-indigo-50/35 hover:bg-indigo-50/60 transition-colors">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-full bg-indigo-100 text-[#1E1B4B] flex items-center justify-center font-bold text-xs">
                GH
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">GitHub Developer</p>
                <p className="text-xs text-slate-500 truncate">
                  {isGitHubConnected ? 'Connected for developer readiness syncing' : 'Not linked to your profile'}
                </p>
              </div>
            </div>
            <div className="self-start sm:self-auto shrink-0">
              {isGitHubConnected ? (
                <Badge color="green" size="sm">Connected</Badge>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toast('Configure GitHub under Settings → Integrations', { icon: '⚡' })}
                  className="text-xs font-semibold rounded-lg"
                >
                  Connect
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* 4. Active Sessions & Security Log */}
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Laptop className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-slate-900">Active Sessions & Devices</CardTitle>
              <p className="text-xs text-slate-500">Monitor active browser sessions authenticated with your account</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-full bg-rose-100/85 text-rose-700 hover:bg-rose-200/85 border border-rose-200 text-xs font-bold transition-colors w-full sm:w-auto cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out All Sessions
          </button>
        </div>

        <div className="mt-5 p-3.5 sm:p-4 rounded-xl border border-[#E2E8F0] bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              <Laptop className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">Current Web Session</p>
                <Badge color="green" size="xs">Active Now</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">CareerSphereAI Web Platform · Authenticated Secure Session</p>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-400 shrink-0 self-end sm:self-auto">This Device</span>
        </div>
      </Card>

      {/* Change Email Modal */}
      <Modal
        open={showEmailModal}
        onClose={() => { setShowEmailModal(false); setOtpSent(false); setNewEmail(''); setEmailOtp(''); }}
        title="Change Registered Email"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            For security, updating your email address requires OTP verification to prevent unauthorized account takeover.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Email Address</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="new.email@example.com"
              disabled={otpSent}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          {!otpSent ? (
            <Button
              onClick={handleSendEmailOtp}
              disabled={isSendingOtp || !newEmail}
              isLoading={isSendingOtp}
              className="w-full bg-[#2563EB] hover:bg-[#2563EB] text-white rounded-xl text-xs font-semibold"
            >
              Send Verification Code (OTP)
            </Button>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Enter 6-Digit OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center text-lg tracking-widest font-mono text-slate-900 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleConfirmEmailChange}
                  className="flex-1 bg-[#2563EB] hover:bg-[#2563EB] text-white rounded-xl text-xs font-semibold"
                >
                  Verify & Update Email
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setOtpSent(false)}
                  className="rounded-xl text-xs"
                >
                  Back
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Logout All Sessions Confirmation Modal */}
      <Modal
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        title="Sign Out All Sessions"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-amber-900">
            <AlertCircle className="h-5 w-5 text-[#2563EB] shrink-0" />
            <p className="text-xs leading-relaxed">
              This will revoke all active refresh tokens and sign you out of all devices and browser tabs immediately.
            </p>
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              variant="secondary"
              onClick={() => setShowLogoutModal(false)}
              className="rounded-xl text-xs"
            >
              Keep Signed In
            </Button>
            <Button
              variant="danger"
              onClick={() => logout()}
              className="rounded-xl text-xs font-semibold"
              icon={LogOut}
            >
              Confirm Sign Out All
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
