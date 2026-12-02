import React, { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, AlertTriangle, CreditCard, Lock, PhoneCall, MessageSquare } from 'lucide-react';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import type { MarketplaceNumber } from '../types/hub';

interface CheckoutModalProps {
  number: MarketplaceNumber;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ number, onClose, onSuccess }) => {
  const { user, profile, currency, getIdToken, navigate, pushToast } = useApp();
  const [step, setStep] = useState<'details' | 'checkout' | 'complete'>('details');
  const [paymentGateway, setPaymentGateway] = useState<'stripe' | 'paypal' | 'apple_pay' | 'google_pay' | 'sandbox'>('stripe');
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<{
    orderId: string;
    providerOrderId: string;
    paymentReference: string;
    mode: string;
  } | null>(null);

  const [idempotencyKey] = useState(
    () => `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  );

  const kycSatisfied = !number.regulatoryRequired || profile?.verificationStatus === 'approved';
  const subtotal = number.monthlyPrice + number.setupFee;
  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2));
  const vatCountries = new Set(['GB', 'DE', 'FR', 'IT', 'ES', 'AU', 'SG']);
  const taxAmount = vatCountries.has(number.countryCode)
    ? Number(((subtotal - discountAmount) * 0.1).toFixed(2))
    : 0;
  const totalAmount = Number((subtotal - discountAmount + taxAmount).toFixed(2));

  const applyPromo = () => {
    const clean = promoCode.trim().toUpperCase();
    if (clean === 'GLOBAL10') {
      setDiscountPercent(10);
      pushToast({ type: 'success', title: 'Promo code applied', description: '10% discount applied to this order.' });
    } else if (clean === 'WELCOME20') {
      setDiscountPercent(20);
      pushToast({ type: 'success', title: 'Promo code applied', description: '20% discount applied to this order.' });
    } else {
      setDiscountPercent(0);
      pushToast({ type: 'error', title: 'Invalid promo code', description: 'Try GLOBAL10 or check active promotions.' });
    }
  };

  const handleCheckout = async () => {
    if (!user) {
      onClose();
      navigate('/login');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please review and accept the carrier terms and acceptable use policy.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired. Please sign in again.');

      // 1. Create initial order record in Firestore in 'provisioning' / 'payment_processing' state
      const orderId = idempotencyKey;
      const orderRef = doc(db, 'orders', orderId);
      try {
        await setDoc(orderRef, {
          ownerId: user.uid,
          idempotencyKey,
          phoneNumber: number.phoneNumber,
          countryCode: number.countryCode,
          numberType: number.numberType,
          providerId: number.providerId,
          monthlyPrice: number.monthlyPrice,
          setupFee: number.setupFee,
          taxAmount,
          discountAmount,
          totalAmount,
          currency: 'USD',
          status: 'payment_processing',
          paymentMethod: paymentGateway,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }

      // 2. Call server-side checkout & carrier provisioning endpoint
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idempotencyKey,
          numberId: number.id,
          phoneNumber: number.phoneNumber,
          paymentGateway,
          discountPercent,
          verificationApproved: kycSatisfied,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderStatus?: string;
        mode?: string;
        paymentReference?: string;
        providerOrderId?: string;
      };

      if (!res.ok) {
        try {
          await updateDoc(orderRef, {
            status: data.orderStatus === 'awaiting_verification' ? 'awaiting_verification' : 'failed',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // ignore secondary status update error
        }
        throw new Error(data.error || 'Checkout could not be completed.');
      }

      // 3. Provisioning confirmed by server -> activate order + persist PhoneNumber + Invoice + Notification
      const numberDocId = `pn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const renewsAt = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

      await updateDoc(orderRef, {
        status: 'active',
        paymentReference: data.paymentReference || '',
        providerOrderId: data.providerOrderId || '',
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'phoneNumbers', numberDocId), {
        ownerId: user.uid,
        phoneNumber: number.phoneNumber,
        countryCode: number.countryCode,
        region: number.region,
        city: number.city,
        numberType: number.numberType,
        providerId: number.providerId,
        monthlyPrice: number.monthlyPrice,
        setupFee: number.setupFee,
        currency: 'USD',
        status: 'active',
        voiceEnabled: number.voiceEnabled,
        smsEnabled: number.smsEnabled,
        mmsEnabled: number.mmsEnabled,
        callForwardingTo: '',
        voicemailEnabled: true,
        voicemailGreeting: 'Thank you for calling. Please leave a message after the tone.',
        businessHours: 'Mon-Fri 09:00-18:00 UTC',
        ivrEnabled: false,
        callRecordingConsent: false,
        renewsAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const invoiceId = `inv_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'invoices', invoiceId), {
        ownerId: user.uid,
        orderId,
        invoiceNumber: `GNH-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
        description: `Virtual Phone Number ${number.phoneNumber} (${number.countryName})`,
        subtotal,
        taxAmount,
        discountAmount,
        totalAmount,
        currency: 'USD',
        status: 'paid',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'notifications', `notif_${Date.now().toString(36)}`), {
        ownerId: user.uid,
        title: `Number Activated: ${number.friendlyName}`,
        body: `Provisioned via ${number.providerName} (${data.mode || 'sandbox'} mode). Ready for call & SMS routing.`,
        category: 'order',
        read: false,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'auditLogs', `log_${Date.now().toString(36)}`), {
        actorUid: user.uid,
        actorEmail: user.email || 'user',
        action: 'NUMBER_PROVISIONED',
        targetType: 'phoneNumber',
        targetId: numberDocId,
        details: `Purchased ${number.phoneNumber} (${number.countryCode}) via ${number.providerName}`,
        createdAt: serverTimestamp(),
      });

      setOrderResult({
        orderId,
        providerOrderId: data.providerOrderId || '',
        paymentReference: data.paymentReference || '',
        mode: data.mode || 'sandbox',
      });
      setStep('complete');
      pushToast({
        type: 'success',
        title: 'Virtual number provisioned',
        description: `${number.friendlyName} is now active in your dashboard.`,
      });
      onSuccess?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0B1A36] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {number.flag} {number.countryName} · {number.providerName}
            </p>
            <h2 className="text-lg font-bold text-[#0B2D6B] dark:text-white font-mono tabular-nums">
              {number.friendlyName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 'details' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Monthly Fee</span>
                  <span className="mt-1 text-base font-bold text-slate-900 dark:text-white tabular-nums block">
                    {formatCurrency(number.monthlyPrice, currency)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Setup Fee</span>
                  <span className="mt-1 text-base font-bold text-slate-900 dark:text-white tabular-nums block">
                    {formatCurrency(number.setupFee, currency)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Number Type</span>
                  <span className="mt-1 text-sm font-semibold capitalize text-slate-900 dark:text-white block">
                    {number.numberType.replace('_', ' ')}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Region / City</span>
                  <span className="mt-1 text-sm font-semibold text-slate-900 dark:text-white block truncate">
                    {number.city}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-[#1E90FF]" />
                    Voice: {number.voiceEnabled ? 'Supported' : 'Not Supported'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#1E90FF]" />
                    SMS: {number.smsEnabled ? 'Supported' : 'Not Supported'}
                  </span>
                  <span>MMS: {number.mmsEnabled ? 'Supported' : 'Not Supported'}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Carrier Restrictions:</strong> {number.carrierRestrictions}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Renewal & Cancellation:</strong> {number.cancellationPolicy}
                </p>
              </div>

              {number.regulatoryRequired && !kycSatisfied && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 dark:text-amber-200 space-y-2">
                    <p className="font-semibold">Regulatory KYC Verification Required for {number.countryName}</p>
                    <p>
                      Telecom regulations require approved identity or business address verification before provisioning numbers in this country.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(user ? '/dashboard?tab=verification' : '/login');
                      }}
                      className="inline-flex items-center rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                    >
                      {user ? 'Go to Verification Center' : 'Sign In to Verify'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      onClose();
                      navigate('/login');
                      return;
                    }
                    setStep('checkout');
                  }}
                  className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2 text-sm font-semibold text-white dark:text-[#0B2D6B] hover:opacity-95 cursor-pointer"
                >
                  {user ? 'Continue to Checkout' : 'Sign In to Purchase'}
                </button>
              </div>
            </>
          )}

          {step === 'checkout' && (
            <>
              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5 text-xs text-rose-800 dark:text-rose-200">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Select Tokenized Payment Method
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'stripe', label: 'Card (Stripe)' },
                    { id: 'paypal', label: 'PayPal' },
                    { id: 'apple_pay', label: 'Apple Pay' },
                    { id: 'google_pay', label: 'Google Pay' },
                    { id: 'sandbox', label: 'Sandbox Test' },
                  ].map((gw) => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setPaymentGateway(gw.id as typeof paymentGateway)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        paymentGateway === gw.id
                          ? 'border-[#0B2D6B] bg-[#0B2D6B]/5 text-[#0B2D6B] dark:border-[#F4B400] dark:bg-[#F4B400]/10 dark:text-[#F4B400]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{gw.label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  Raw card numbers and CVVs are never collected or stored by Global Number Hub.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (e.g. GLOBAL10)"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Apply
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Monthly Rental + Setup</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-white">{formatCurrency(subtotal, currency)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Discount ({discountPercent}%)</span>
                    <span className="font-mono tabular-nums">-{formatCurrency(discountAmount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Estimated Regional Tax / VAT</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-white">{formatCurrency(taxAmount, currency)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm font-bold">
                  <span className="text-slate-900 dark:text-white">Total Due Today</span>
                  <span className="font-mono tabular-nums text-[#0B2D6B] dark:text-[#F4B400]">
                    {formatCurrency(totalAmount, currency)}
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  I confirm lawful use under the Acceptable Use Policy and acknowledge that virtual numbers are not guaranteed compatible with third-party OTP verification services.
                </span>
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting || !kycSatisfied}
                  onClick={handleCheckout}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2 text-sm font-semibold text-white dark:text-[#0B2D6B] disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Provisioning with Carrier...' : `Pay & Provision ${formatCurrency(totalAmount, currency)}`}
                </button>
              </div>
            </>
          )}

          {step === 'complete' && orderResult && (
            <div className="text-center py-4 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Virtual Number Activated
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <span className="font-mono font-bold text-[#0B2D6B] dark:text-[#F4B400]">{number.friendlyName}</span> has been provisioned in {orderResult.mode} mode and added to your dashboard.
              </p>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-left text-xs space-y-1.5 font-mono">
                <div>Order ID: {orderResult.orderId}</div>
                <div>Carrier Ref: {orderResult.providerOrderId}</div>
                <div>Payment Ref: {orderResult.paymentReference}</div>
              </div>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Continue Browsing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/dashboard');
                  }}
                  className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2 text-sm font-semibold text-white dark:text-[#0B2D6B]"
                >
                  Open Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
