"use client";

import { useState, useEffect } from 'react';
import {
  Download, FileText,
  Zap, CheckCircle2, AlertTriangle, Check, Sparkles, Crown, ShieldCheck,
} from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/Progress';
import { EmptyState } from '@/components/ui/EmptyState';
import { useBillingStore } from '@/stores/billing-store';
import { useRazorpay } from '@/hooks/useRazorpay';
import { DataState } from '@/components/shared/DataState';
import { PLAN_FEATURES } from '@/lib/constants';
import { isUnlimited, usagePercent, usageLabel } from '@/features/billing/BillingPage/components/billingData';
import { formatDate, type DateInput } from '@/lib/formatDate';
import { cn } from '@/lib/cn';

interface PlanComparisonTier {
  id: 'free' | 'starter' | 'pro' | 'pro_annual';
  name: string;
  price: string;
  period: string;
  badge?: string;
  popular?: boolean;
  desc: string;
  features: {
    skillEngine: string;
    customTests: string;
    aptitude: string;
    voice: string;
    interviews: string;
    ats: string;
    mentor: string;
  };
}

const COMPARISON_TIERS: PlanComparisonTier[] = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: 'forever',
    desc: 'Foundational career tools and initial baseline assessments',
    features: {
      skillEngine: '3 standard tests',
      customTests: '1 custom test',
      aptitude: '5 practice topics',
      voice: '1 live speaking session',
      interviews: '3 mock interviews / mo',
      ats: '3 general ATS scans',
      mentor: '5 AI chats / day',
    },
  },
  {
    id: 'starter',
    name: 'Starter',
    price: '₹199',
    period: '/month',
    desc: 'Targeted preparation for focused job seekers & active upskilling',
    features: {
      skillEngine: '20 roadmap tests',
      customTests: '10 custom skill assessments',
      aptitude: 'Unlimited topic & mock prep',
      voice: '10 voice sessions / mo',
      interviews: '10 AI mock interviews / mo',
      ats: '15 role-based ATS checks',
      mentor: '20 AI mentoring chats / day',
    },
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '₹499',
    period: '/month',
    popular: true,
    badge: 'Most Popular',
    desc: 'Complete career acceleration with unrestricted AI tools & diagnostics',
    features: {
      skillEngine: 'Unlimited tests & gap remediation',
      customTests: 'Unlimited custom assessments',
      aptitude: 'Unlimited + AI recommendations',
      voice: 'Unlimited live speaking & mocks',
      interviews: 'Unlimited mock & resume interviews',
      ats: 'Unlimited role ATS scans & optimizations',
      mentor: 'Unlimited 24/7 AI Career Mentor',
    },
  },
  {
    id: 'pro_annual',
    name: 'Pro Annual',
    price: '₹3,999',
    period: '/year',
    badge: 'Save 33%',
    desc: 'All Pro capabilities with year-round priority processing & exports',
    features: {
      skillEngine: 'Unlimited + priority AI grading',
      customTests: 'Unlimited industry tracks',
      aptitude: 'Unlimited company question banks',
      voice: 'Unlimited speaking mock interviews',
      interviews: 'Unlimited executive tone evaluations',
      ats: 'Unlimited premium ATS + PDF exports',
      mentor: 'Unlimited priority 24/7 AI mentor',
    },
  },
];

export function BillingTab() {
  const {
    plan, planDetails, usage, invoices, subscription,
    cancelling, isLoading, loadError, fetchBillingData, cancelSubscription, downloadReceipt,
  } = useBillingStore();
  const { openRazorpay, loading: razorpayLoading } = useRazorpay();
  const [showCancel, setShowCancel] = useState(false);
  const [upgradingPlanId, setUpgradingPlanId] = useState<string | null>(null);

  useEffect(() => {
    fetchBillingData();
  }, [fetchBillingData]);

  const planData = PLAN_FEATURES[plan] || PLAN_FEATURES.free;
  const priceValue = Number(planDetails?.price ?? 0);
  const priceLabel = priceValue > 0
    ? `₹${priceValue.toLocaleString('en-IN')}/mo`
    : planData.priceLabel;

  const meters = [
    { label: 'Resumes Created', ...usage?.resumes },
    { label: 'AI Generations Today', ...usage?.chats },
    { label: 'Mock Interviews This Month', ...usage?.interviews },
  ];

  const handleCheckout = (planId: string) => {
    setUpgradingPlanId(planId);
    openRazorpay({
      planId,
      onSuccess: () => {
        setUpgradingPlanId(null);
        void fetchBillingData();
      },
    });
  };

  const handleCancel = async () => {
    const ok = await cancelSubscription();
    if (ok) setShowCancel(false);
  };

  const renewalDateText = subscription?.currentPeriodEnd
    ? formatDate(subscription.currentPeriodEnd as DateInput)
    : subscription?.renewalDate
    ? formatDate(subscription.renewalDate as DateInput)
    : null;

  return (
    <DataState
      isLoading={isLoading}
      isError={loadError}
      loaderLabel="Loading subscription and usage data…"
      errorTitle="Could not load billing details"
      onRetry={() => fetchBillingData()}
    >
      {() => (
        <div className="space-y-8">
          {/* 1. Current Plan & Usage Summary Card */}
          <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-indigo-100/70">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
                  <Zap className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg font-extrabold text-[#0F172A]">Subscription &amp; Active Plan</CardTitle>
                    <Badge color={plan === 'free' ? 'gray' : plan === 'pro' || plan === 'pro_annual' ? 'purple' : 'blue'} size="sm">
                      {planData.name.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#475569] mt-1">Manage your active tier, quotas, and billing preferences</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {plan === 'free' ? (
                  <a
                    href="#plan-comparison"
                    className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white text-xs font-bold px-5 py-2.5 shadow-md shadow-indigo-500/20 hover:brightness-105 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                    Compare Plans &amp; Upgrade
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCancel(true)}
                    className="inline-flex items-center justify-center rounded-full bg-rose-100/85 text-rose-700 border border-rose-200 hover:bg-rose-200/85 text-xs font-bold px-4 py-2 transition-colors cursor-pointer"
                  >
                    Cancel Subscription
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/40 p-4 shadow-2xs">
                <span className="text-xs font-semibold text-[#64748B]">Plan Rate</span>
                <div className="mt-1 text-2xl font-black text-[#1E1B4B] tracking-tight">{priceLabel}</div>
                <p className="mt-1 text-xs text-[#64748B]">{planData.features.length} core features enabled</p>
              </div>

              <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/40 p-4 shadow-2xs">
                <span className="text-xs font-semibold text-[#64748B]">Renewal Status</span>
                <div className="mt-1 text-base font-bold text-[#1E1B4B]">
                  {plan === 'free' ? 'Free Forever' : renewalDateText ? `Renews on ${renewalDateText}` : 'Active (Auto-Renewing)'}
                </div>
                <p className="mt-1 text-xs text-[#2563EB] flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Full access active
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/40 p-4 shadow-2xs">
                <span className="text-xs font-semibold text-[#64748B]">Security &amp; Processing</span>
                <div className="mt-1 text-base font-bold text-[#1E1B4B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                  <span>Razorpay Verified</span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">PCI-DSS &amp; 256-Bit SSL compliant</p>
              </div>
            </div>

            {/* Usage Quota Meters */}
            <div className="mt-6 border-t border-indigo-100/70 pt-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-4">
                Monthly Usage &amp; Quotas
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {meters.map(({ label, used = 0, limit = 0 }) => (
                  <div key={label} className="rounded-2xl border border-indigo-100/80 bg-white/90 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-[#475569]">{label}</span>
                      <span className="font-bold text-[#1E1B4B]">{usageLabel(used, limit)}</span>
                    </div>
                    {!isUnlimited(limit) ? (
                      <ProgressBar value={usagePercent(used, limit)} color="accent" size="sm" />
                    ) : (
                      <div className="h-2 w-full rounded-full bg-indigo-50 flex items-center px-1.5">
                        <span className="text-[9px] font-bold text-[#4F46E5] uppercase">Unlimited</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* 2. Comprehensive Plan & Feature Comparison Grid */}
          <div id="plan-comparison" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
                  <Crown className="w-5 h-5 text-[#2563EB]" />
                  <span>Plans &amp; Tier Feature Comparison</span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Compare exact module quotas and feature limits across all CareerSphereAI capabilities.
                </p>
              </div>
              <Badge color="blue" size="sm">Razorpay Secured Checkout</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {COMPARISON_TIERS.map((tier) => {
                const isCurrent = plan === tier.id;
                const isProcessing = razorpayLoading && upgradingPlanId === tier.id;

                return (
                  <div
                    key={tier.id}
                    className={cn(
                      "relative rounded-[20px] border p-5 flex flex-col justify-between transition-all duration-200 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
                      tier.popular
                        ? "border-indigo-400 ring-2 ring-indigo-500/20 bg-gradient-to-b from-indigo-50/60 via-white/95 to-purple-50/40"
                        : isCurrent
                        ? "border-indigo-200 bg-indigo-50/40"
                        : "border-white/90 bg-white/90 hover:border-indigo-200"
                    )}
                  >
                    {/* Badge */}
                    {(tier.badge || isCurrent) && (
                      <div className="absolute -top-3 right-4 flex gap-1.5">
                        {tier.badge && (
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase shadow-xs",
                            tier.popular ? "bg-[#2563EB] text-white" : "bg-[#2563EB] text-white"
                          )}>
                            {tier.badge}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-[#2563EB] text-white shadow-xs">
                            Current
                          </span>
                        )}
                      </div>
                    )}

                    <div>
                      {/* Plan Header */}
                      <div className="border-b border-slate-100 pb-4">
                        <h4 className="text-base font-extrabold text-slate-900">{tier.name}</h4>
                        <div className="mt-2 flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-900 tracking-tight">{tier.price}</span>
                          <span className="text-xs text-slate-500 font-semibold">{tier.period}</span>
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500 min-h-[32px] leading-relaxed">
                          {tier.desc}
                        </p>
                      </div>

                      {/* Feature & Limits Breakdown */}
                      <div className="py-4 space-y-2.5 text-xs">
                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Skill Engine: </span>
                            <span className="text-slate-900 font-bold">{tier.features.skillEngine}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Custom Tests: </span>
                            <span className="text-slate-900 font-bold">{tier.features.customTests}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Aptitude Prep: </span>
                            <span className="text-slate-900 font-bold">{tier.features.aptitude}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Voice Practice: </span>
                            <span className="text-slate-900 font-bold">{tier.features.voice}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">Virtual AI Interviews: </span>
                            <span className="text-slate-900 font-bold">{tier.features.interviews}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">ATS Checks: </span>
                            <span className="text-slate-900 font-bold">{tier.features.ats}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-slate-700">AI Career Mentor: </span>
                            <span className="text-slate-900 font-bold">{tier.features.mentor}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Trigger Button */}
                    <div className="pt-3 border-t border-slate-100">
                      {isCurrent ? (
                        <Button
                          disabled
                          variant="secondary"
                          pill
                          fullWidth
                        >
                          Active Plan
                        </Button>
                      ) : tier.id === 'free' ? (
                        <Button
                          variant="secondary"
                          pill
                          fullWidth
                          onClick={() => setShowCancel(true)}
                        >
                          Downgrade to Free
                        </Button>
                      ) : (
                        <Button
                          variant={tier.popular || tier.id === 'pro_annual' ? 'gradient' : 'ai'}
                          pill
                          fullWidth
                          onClick={() => handleCheckout(tier.id)}
                          isLoading={isProcessing}
                        >
                          {tier.id === 'pro_annual'
                            ? 'Upgrade Annual (Save 33%)'
                            : `Upgrade to ${tier.name}`}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Invoice & Billing History */}
          <Card className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF6FF] border border-[#EFF6FF]/80 text-[#2563EB] shadow-xs">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">Invoice History &amp; Receipts</CardTitle>
                  <p className="text-xs text-slate-500">Download GST-compliant invoices and payment records</p>
                </div>
              </div>
              <Badge color="blue" size="xs">{invoices.length} Invoices</Badge>
            </div>

            <CardContent className="mt-4 p-0">
              {invoices.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No invoices generated yet"
                  description="When you upgrade or renew a subscription, your receipts and tax invoices will be archived here."
                  className="py-6"
                />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-indigo-100/80 bg-white/80">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-indigo-50/50 border-b border-indigo-100/80 text-[#64748B] font-semibold uppercase tracking-wider">
                        <th className="py-3 px-4">Invoice ID</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100/50">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-indigo-50/40 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-[#1E1B4B]">
                            {`INV-${String(inv.id).padStart(6, '0')}`}
                          </td>
                          <td className="py-3.5 px-4 text-[#475569]">
                            {formatDate(inv.created_at as DateInput)}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#1E1B4B]">
                            ₹{Number(inv.amount ?? (Number(inv.amountPaise || 0) / 100)).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge
                              color={inv.status === 'paid' ? 'green' : inv.status === 'pending' ? 'yellow' : 'red'}
                              size="xs"
                            >
                              {inv.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Button
                              variant="secondary"
                              size="sm"
                              pill
                              onClick={() => downloadReceipt(inv)}
                              aria-label={`Download receipt ${inv.id}`}
                              className="h-8 w-8 p-0 inline-flex items-center justify-center"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cancel Subscription Confirmation Modal */}
          <Modal
            open={showCancel}
            onClose={() => setShowCancel(false)}
            title="Cancel Subscription"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-amber-900">
                <AlertTriangle className="w-5 h-5 text-[#2563EB] shrink-0" />
                <p className="text-xs leading-relaxed">
                  Are you sure you want to cancel? Your account will switch to the Free tier immediately, and premium quotas will be reset.
                </p>
              </div>
              <div className="flex gap-3 justify-end">
                <Button
                  variant="secondary"
                  className="rounded-xl text-xs font-semibold"
                  onClick={() => setShowCancel(false)}
                  disabled={cancelling}
                >
                  Keep My Plan
                </Button>
                <Button
                  variant="danger"
                  className="rounded-xl text-xs font-semibold"
                  onClick={handleCancel}
                  isLoading={cancelling}
                >
                  Confirm Cancellation
                </Button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </DataState>
  );
}
