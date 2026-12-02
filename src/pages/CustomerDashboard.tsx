import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Phone,
  ShoppingBag,
  MessageSquare,
  PhoneCall,
  Sliders,
  Voicemail,
  BarChart3,
  CreditCard,
  FileText,
  Layers,
  Users,
  KeyRound,
  Bell,
  ShieldCheck,
  LifeBuoy,
  Settings,
  Download,
  LogOut,
  Send,
  Sparkles,
  Copy,
  Trash2,
  ShieldAlert,
} from 'lucide-react';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import { MarketplacePage } from './MarketplacePage';
import { BrandMark } from '../components/BrandLogo';
import {
  SUBSCRIPTION_PLANS,
  type ApiKeyRecord,
  type CallRecord,
  type CurrencyCode,
  type InvoiceRecord,
  type LanguageCode,
  type NotificationRecord,
  type NumberOrderRecord,
  type PhoneNumberRecord,
  type PortingRequestRecord,
  type SmsMessageRecord,
  type SubscriptionRecord,
  type SupportTicketRecord,
  type TeamMemberRecord,
  type VerificationRequestRecord,
  type WebhookRecord,
} from '../types/hub';

type DashboardTab =
  | 'overview'
  | 'numbers'
  | 'buy'
  | 'sms'
  | 'calls'
  | 'call-settings'
  | 'voicemail'
  | 'analytics'
  | 'billing'
  | 'invoices'
  | 'subscriptions'
  | 'team'
  | 'api'
  | 'notifications'
  | 'verification'
  | 'support'
  | 'settings';

export const CustomerDashboard: React.FC = () => {
  const {
    user,
    profile,
    privateInfo,
    isAdmin,
    navigate,
    logout,
    currency,
    setCurrency,
    language,
    setLanguage,
    getIdToken,
    pushToast,
    wsConnected,
    lastRealtimeEvent,
    refreshProfile,
  } = useApp();

  const initialTab = (new URLSearchParams(window.location.search).get('tab') as DashboardTab) || 'overview';
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);

  // Live Firestore collections
  const [numbers, setNumbers] = useState<PhoneNumberRecord[]>([]);
  const [orders, setOrders] = useState<NumberOrderRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [smsMessages, setSmsMessages] = useState<SmsMessageRecord[]>([]);
  const [callRecords, setCallRecords] = useState<CallRecord[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequestRecord[]>([]);
  const [portingRequests, setPortingRequests] = useState<PortingRequestRecord[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;

    const unsubs = [
      onSnapshot(
        query(collection(db, 'phoneNumbers'), where('ownerId', '==', uid)),
        (snap) => {
          setNumbers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PhoneNumberRecord)));
          setLoadingData(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'phoneNumbers')
      ),
      onSnapshot(
        query(collection(db, 'orders'), where('ownerId', '==', uid)),
        (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as NumberOrderRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
      ),
      onSnapshot(
        query(collection(db, 'invoices'), where('ownerId', '==', uid)),
        (snap) => setInvoices(snap.docs.map((d) => ({ id: d.id, ...d.data() } as InvoiceRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'invoices')
      ),
      onSnapshot(
        doc(db, 'subscriptions', uid),
        (snap) => setSubscription(snap.exists() ? ({ id: snap.id, ...snap.data() } as SubscriptionRecord) : null),
        (err) => handleFirestoreError(err, OperationType.GET, `subscriptions/${uid}`)
      ),
      onSnapshot(
        query(collection(db, 'smsMessages'), where('ownerId', '==', uid)),
        (snap) => setSmsMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SmsMessageRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'smsMessages')
      ),
      onSnapshot(
        query(collection(db, 'callRecords'), where('ownerId', '==', uid)),
        (snap) => setCallRecords(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CallRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'callRecords')
      ),
      onSnapshot(
        query(collection(db, 'verifications'), where('ownerId', '==', uid)),
        (snap) => setVerifications(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VerificationRequestRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'verifications')
      ),
      onSnapshot(
        query(collection(db, 'portingRequests'), where('ownerId', '==', uid)),
        (snap) => setPortingRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PortingRequestRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'portingRequests')
      ),
      onSnapshot(
        query(collection(db, 'apiKeys'), where('ownerId', '==', uid)),
        (snap) => setApiKeys(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ApiKeyRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'apiKeys')
      ),
      onSnapshot(
        query(collection(db, 'webhooks'), where('ownerId', '==', uid)),
        (snap) => setWebhooks(snap.docs.map((d) => ({ id: d.id, ...d.data() } as WebhookRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'webhooks')
      ),
      onSnapshot(
        query(collection(db, 'teamMembers'), where('ownerId', '==', uid)),
        (snap) => setTeamMembers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as TeamMemberRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'teamMembers')
      ),
      onSnapshot(
        query(collection(db, 'supportTickets'), where('ownerId', '==', uid)),
        (snap) => setTickets(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SupportTicketRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'supportTickets')
      ),
      onSnapshot(
        query(collection(db, 'notifications'), where('ownerId', '==', uid)),
        (snap) => setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationRecord))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [user]);

  // Listen to real-time WebSocket inbound SMS simulations
  useEffect(() => {
    if (!lastRealtimeEvent || !user) return;
    if (lastRealtimeEvent.type === 'sms:received') {
      const p = lastRealtimeEvent.payload as {
        numberId?: string;
        phoneNumber?: string;
        from?: string;
        body?: string;
      };
      if (p.numberId && p.phoneNumber && p.from && p.body) {
        const msgId = `sms_in_${Date.now().toString(36)}`;
        setDoc(doc(db, 'smsMessages', msgId), {
          ownerId: user.uid,
          numberId: p.numberId,
          phoneNumber: p.phoneNumber,
          counterparty: p.from,
          direction: 'inbound',
          body: p.body,
          status: 'received',
          consentRecorded: true,
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
        pushToast({ type: 'info', title: `Incoming SMS from ${p.from}`, description: p.body });
      }
    }
  }, [lastRealtimeEvent, user, pushToast]);

  // Derived metrics
  const activeNumbers = useMemo(() => numbers.filter((n) => n.status === 'active'), [numbers]);
  const pendingOrders = useMemo(
    () => orders.filter((o) => ['pending', 'awaiting_verification', 'payment_processing', 'provisioning'].includes(o.status)),
    [orders]
  );
  const monthlySpend = useMemo(
    () => activeNumbers.reduce((acc, n) => acc + n.monthlyPrice, 0) + (subscription?.monthlyPrice || 0),
    [activeNumbers, subscription]
  );
  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const unreadSms = useMemo(() => smsMessages.filter((m) => !m.read && m.direction === 'inbound').length, [smsMessages]);

  // --- Module-specific states ---
  const [selectedNumberId, setSelectedNumberId] = useState<string>('');
  useEffect(() => {
    if (!selectedNumberId && activeNumbers.length > 0) {
      setSelectedNumberId(activeNumbers[0].id);
    }
  }, [activeNumbers, selectedNumberId]);
  const selectedPhone = activeNumbers.find((n) => n.id === selectedNumberId) || activeNumbers[0] || null;

  // SMS Composer state
  const [smsTo, setSmsTo] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [smsConsent, setSmsConsent] = useState(false);
  const [smsSearch, setSmsSearch] = useState('');
  const [sendingSms, setSendingSms] = useState(false);

  // Call Settings state
  const [forwardingTo, setForwardingTo] = useState('');
  const [businessHours, setBusinessHours] = useState('Mon-Fri 09:00-18:00 UTC');
  const [voicemailGreeting, setVoicemailGreeting] = useState('');
  const [ivrEnabled, setIvrEnabled] = useState(false);
  const [voicemailEnabled, setVoicemailEnabled] = useState(true);
  const [recordingConsent, setRecordingConsent] = useState(false);

  useEffect(() => {
    if (selectedPhone) {
      setForwardingTo(selectedPhone.callForwardingTo || '');
      setBusinessHours(selectedPhone.businessHours || 'Mon-Fri 09:00-18:00 UTC');
      setVoicemailGreeting(selectedPhone.voicemailGreeting || '');
      setIvrEnabled(selectedPhone.ivrEnabled);
      setVoicemailEnabled(selectedPhone.voicemailEnabled);
      setRecordingConsent(selectedPhone.callRecordingConsent);
    }
  }, [selectedPhone]);

  // Analytics & AI Insights
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Invoices Print Modal
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  // Team invite
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'agent' | 'developer'>('agent');

  // API Key Mint & Webhooks
  const [newKeyName, setNewKeyName] = useState('');
  const [mintedRawKey, setMintedRawKey] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');

  // KYC & Porting Forms
  const [kycEntityType, setKycEntityType] = useState<'individual' | 'business'>('business');
  const [kycCountry, setKycCountry] = useState('GB');
  const [kycLegalName, setKycLegalName] = useState('');
  const [kycRegNum, setKycRegNum] = useState('');
  const [kycDocType, setKycDocType] = useState('Business Registration Certificate');
  const [kycDocRef, setKycDocRef] = useState('');
  const [kycAddress, setKycAddress] = useState('');

  const [portNumber, setPortNumber] = useState('');
  const [portCountry, setPortCountry] = useState('US');
  const [portCarrier, setPortCarrier] = useState('');
  const [portAccount4, setPortAccount4] = useState('');
  const [portAuthName, setPortAuthName] = useState('');
  const [portDocRef, setPortDocRef] = useState('');

  // Support Tickets & AI Assistant
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'provisioning' | 'billing' | 'verification' | 'porting' | 'api' | 'general'>('general');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [ticketBody, setTicketBody] = useState('');

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am the Global Number Hub Assistant. Ask me about virtual numbers, KYC compliance, billing, porting, or our REST API.',
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Account Settings Form
  const [editDisplayName, setEditDisplayName] = useState(profile?.displayName || '');
  const [editPhone, setEditPhone] = useState(privateInfo?.phone || '');
  const [editCompany, setEditCompany] = useState(privateInfo?.companyName || '');
  const [editAddress, setEditAddress] = useState(privateInfo?.address || '');
  const [edit2fa, setEdit2fa] = useState(privateInfo?.twoFactorEnabled || false);

  useEffect(() => {
    if (profile) setEditDisplayName(profile.displayName);
    if (privateInfo) {
      setEditPhone(privateInfo.phone || '');
      setEditCompany(privateInfo.companyName || '');
      setEditAddress(privateInfo.address || '');
      setEdit2fa(privateInfo.twoFactorEnabled);
    }
  }, [profile, privateInfo]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0B2D6B] dark:text-white">Sign In Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Sign in with your verified Google account to access your virtual phone numbers, messaging, and billing.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2.5 text-sm font-bold text-white dark:text-[#0B2D6B]"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  // --- Action Handlers ---
  const handleReleaseNumber = async (num: PhoneNumberRecord) => {
    try {
      await updateDoc(doc(db, 'phoneNumbers', num.id), {
        status: 'released',
        updatedAt: serverTimestamp(),
      });
      pushToast({ type: 'info', title: 'Number Released', description: `${num.phoneNumber} has been released.` });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `phoneNumbers/${num.id}`);
    }
  };

  const handleRenewNumber = async (num: PhoneNumberRecord) => {
    const nextDate = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
    try {
      await updateDoc(doc(db, 'phoneNumbers', num.id), {
        renewsAt: nextDate,
        updatedAt: serverTimestamp(),
      });
      pushToast({ type: 'success', title: 'Subscription Renewed', description: `Active through ${nextDate}` });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `phoneNumbers/${num.id}`);
    }
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPhone || !selectedPhone.smsEnabled) {
      pushToast({ type: 'error', title: 'SMS not supported on selected number' });
      return;
    }
    if (!smsConsent) {
      pushToast({ type: 'error', title: 'Opt-in consent required before sending SMS' });
      return;
    }
    setSendingSms(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          numberId: selectedPhone.id,
          from: selectedPhone.phoneNumber,
          to: smsTo.trim(),
          body: smsBody.trim(),
          providerId: selectedPhone.providerId,
          consentRecorded: smsConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'SMS send failed');

      await setDoc(doc(db, 'smsMessages', `sms_${Date.now().toString(36)}`), {
        ownerId: user.uid,
        numberId: selectedPhone.id,
        phoneNumber: selectedPhone.phoneNumber,
        counterparty: smsTo.trim(),
        direction: 'outbound',
        body: smsBody.trim(),
        status: data.status || 'sent',
        consentRecorded: true,
        read: true,
        createdAt: serverTimestamp(),
      });
      setSmsBody('');
      pushToast({ type: 'success', title: 'SMS dispatched', description: `Status: ${data.status} (${data.mode})` });
    } catch (err) {
      pushToast({ type: 'error', title: 'SMS failed', description: err instanceof Error ? err.message : 'Error' });
    } finally {
      setSendingSms(false);
    }
  };

  const handleSimulateInboundSms = async () => {
    if (!selectedPhone) return;
    const token = await getIdToken();
    await fetch('/api/sms/simulate-inbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        numberId: selectedPhone.id,
        phoneNumber: selectedPhone.phoneNumber,
        from: '+14155550101',
        body: `Sandbox inbound test message to ${selectedPhone.phoneNumber} at ${new Date().toLocaleTimeString()}`,
      }),
    });
  };

  const handleSaveCallSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPhone) return;
    try {
      await updateDoc(doc(db, 'phoneNumbers', selectedPhone.id), {
        callForwardingTo: forwardingTo.trim(),
        businessHours: businessHours.trim(),
        voicemailEnabled,
        voicemailGreeting: voicemailGreeting.trim(),
        ivrEnabled,
        callRecordingConsent: recordingConsent,
        updatedAt: serverTimestamp(),
      });
      pushToast({ type: 'success', title: 'Telephony settings saved' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `phoneNumbers/${selectedPhone.id}`);
    }
  };

  const handleLogSampleCall = async () => {
    if (!selectedPhone) return;
    const callId = `call_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'callRecords', callId), {
        ownerId: user.uid,
        numberId: selectedPhone.id,
        phoneNumber: selectedPhone.phoneNumber,
        counterparty: '+442079460999',
        direction: 'inbound',
        status: voicemailEnabled ? 'voicemail' : 'completed',
        durationSec: 42,
        recordingConsent: selectedPhone.callRecordingConsent,
        voicemailTranscript: voicemailEnabled
          ? 'Hello, calling to confirm our account onboarding schedule for Thursday.'
          : '',
        createdAt: serverTimestamp(),
      });
      pushToast({ type: 'success', title: 'Call record logged' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `callRecords/${callId}`);
    }
  };

  const handleGenerateAiInsights = async () => {
    setLoadingInsights(true);
    try {
      const token = await getIdToken();
      const deliveredSms = smsMessages.filter((m) => m.status === 'delivered' || m.status === 'sent').length;
      const missedCalls = callRecords.filter((c) => c.status === 'missed').length;
      const avgCallDurationSec = callRecords.length
        ? Math.round(callRecords.reduce((s, c) => s + c.durationSec, 0) / callRecords.length)
        : 0;
      const res = await fetch('/api/ai/analytics-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          activeNumbers: activeNumbers.length,
          monthlySpendUsd: Number(monthlySpend.toFixed(2)),
          totalSms: smsMessages.length,
          deliveredSms,
          totalCalls: callRecords.length,
          missedCalls,
          avgCallDurationSec,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Insights error');
      setAiInsights(data.insights || []);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Insights unavailable',
        description: err instanceof Error ? err.message : 'Check server configuration.',
      });
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleChangePlan = async (planId: SubscriptionRecord['planId'], price: number) => {
    const renewsAt = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
    try {
      await setDoc(
        doc(db, 'subscriptions', user.uid),
        {
          ownerId: user.uid,
          planId,
          status: 'active',
          billingCycle: 'monthly',
          monthlyPrice: price,
          renewsAt,
          cancelAtPeriodEnd: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await updateDoc(doc(db, 'users', user.uid), { planId, updatedAt: serverTimestamp() });
      await refreshProfile();
      pushToast({ type: 'success', title: `Plan updated to ${planId.toUpperCase()}` });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${user.uid}`);
    }
  };

  const handleMintApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    try {
      const token = await getIdToken();
      const res = await fetch('/api/developer/keys/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newKeyName.trim(), scopes: ['numbers:read', 'messages:write'] }),
      });
      const minted = await res.json();
      if (!res.ok) throw new Error(minted.error || 'Mint failed');

      const keyId = `key_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'apiKeys', keyId), {
        ownerId: user.uid,
        name: newKeyName.trim(),
        keyPrefix: minted.keyPrefix,
        keyHash: minted.keyHash,
        scopes: minted.scopes,
        rateLimitPerMin: minted.rateLimitPerMin,
        revoked: false,
        createdAt: serverTimestamp(),
      });
      setMintedRawKey(minted.rawKey);
      setNewKeyName('');
      pushToast({ type: 'success', title: 'API Key generated', description: 'Copy the secret key now — it will not be shown again.' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not mint key', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const handleRevokeKey = async (key: ApiKeyRecord) => {
    try {
      const token = await getIdToken();
      await fetch('/api/developer/keys/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ keyHash: key.keyHash }),
      });
      await updateDoc(doc(db, 'apiKeys', key.id), { revoked: true });
      pushToast({ type: 'info', title: 'API Key revoked' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `apiKeys/${key.id}`);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookUrl.startsWith('https://')) {
      pushToast({ type: 'error', title: 'Webhook URL must use HTTPS' });
      return;
    }
    const id = `wh_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'webhooks', id), {
        ownerId: user.uid,
        url: webhookUrl.trim(),
        events: ['sms.received', 'order.active'],
        signingSecretPrefix: `whsec_${Math.random().toString(36).slice(2, 10)}`,
        active: true,
        createdAt: serverTimestamp(),
      });
      setWebhookUrl('');
      pushToast({ type: 'success', title: 'Webhook endpoint registered' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `webhooks/${id}`);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `kyc_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'verifications', id), {
        ownerId: user.uid,
        entityType: kycEntityType,
        countryCode: kycCountry,
        legalName: kycLegalName.trim(),
        registrationNumber: kycRegNum.trim(),
        documentType: kycDocType,
        documentReference: kycDocRef.trim(),
        address: kycAddress.trim(),
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setKycLegalName('');
      setKycDocRef('');
      setKycAddress('');
      pushToast({ type: 'success', title: 'Verification submitted for compliance review' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `verifications/${id}`);
    }
  };

  const handleSubmitPorting = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `port_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'portingRequests', id), {
        ownerId: user.uid,
        existingNumber: portNumber.trim(),
        countryCode: portCountry,
        currentCarrier: portCarrier.trim(),
        accountLast4: portAccount4.trim(),
        authorizedName: portAuthName.trim(),
        documentRef: portDocRef.trim(),
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPortNumber('');
      setPortCarrier('');
      setPortDocRef('');
      pushToast({ type: 'success', title: 'Port-in request submitted' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `portingRequests/${id}`);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const ticketId = `tkt_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'supportTickets', ticketId), {
        ownerId: user.uid,
        subject: ticketSubject.trim(),
        category: ticketCategory,
        priority: ticketPriority,
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'supportTickets', ticketId, 'messages', `msg_${Date.now().toString(36)}`), {
        ticketOwnerId: user.uid,
        senderId: user.uid,
        senderRole: 'customer',
        body: ticketBody.trim(),
        createdAt: serverTimestamp(),
      });
      setTicketSubject('');
      setTicketBody('');
      pushToast({ type: 'success', title: 'Support ticket created' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supportTickets/${ticketId}`);
    }
  };

  const handleSendAssistantChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg) return;
    const nextHistory = [...chatMessages, { role: 'user' as const, text: msg }];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/support-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          message: msg,
          history: chatMessages,
          planId: profile?.planId || 'free',
          verificationStatus: profile?.verificationStatus || 'not_submitted',
          activeNumbersCount: activeNumbers.length,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assistant unavailable');
      setChatMessages([...nextHistory, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setChatMessages([
        ...nextHistory,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach assistant right now. Please create a support ticket.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const exportCsv = (filename: string, headers: string[], rows: string[][]) => {
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: DashboardTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'numbers', label: 'My Numbers', icon: Phone, badge: activeNumbers.length },
    { id: 'buy', label: 'Buy Numbers', icon: ShoppingBag },
    { id: 'sms', label: 'SMS Messages', icon: MessageSquare, badge: unreadSms || undefined },
    { id: 'calls', label: 'Call History', icon: PhoneCall },
    { id: 'call-settings', label: 'Call Settings', icon: Sliders },
    { id: 'voicemail', label: 'Voicemail', icon: Voicemail },
    { id: 'analytics', label: 'Usage Analytics', icon: BarChart3 },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'subscriptions', label: 'Subscriptions', icon: Layers },
    { id: 'team', label: 'Team Members', icon: Users },
    { id: 'api', label: 'API Management', icon: KeyRound },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined },
    { id: 'verification', label: 'Verification & Porting', icon: ShieldCheck },
    { id: 'support', label: 'Support & AI Help', icon: LifeBuoy },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="min-h-[85vh] bg-slate-50 dark:bg-[#050E20] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07142B] p-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="px-2 py-1 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#0B2D6B] dark:text-white truncate max-w-[160px]">
                {profile?.displayName || user.email}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Plan: <span className="capitalize font-semibold">{profile?.planId || 'free'}</span>
              </div>
            </div>
            <span
              title={wsConnected ? 'Real-time WebSocket connected' : 'WebSocket connecting'}
              className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B2D6B] text-white dark:bg-[#F4B400] dark:text-[#0B2D6B] font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono tabular-nums text-[11px] opacity-85">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-[#0B2D6B] dark:text-[#F4B400] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              Admin Control Center
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Account Overview</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  KYC Status: <span className="font-semibold capitalize">{(profile?.verificationStatus || 'not_submitted').replace('_', ' ')}</span> · Live Events: {wsConnected ? 'Connected' : 'Reconnecting'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('buy')}
                className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
              >
                + Buy Virtual Number
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Purchased', value: String(numbers.length) },
                { label: 'Active Numbers', value: String(activeNumbers.length) },
                { label: 'Pending Orders', value: String(pendingOrders.length) },
                { label: 'Monthly Recurring', value: formatCurrency(monthlySpend, currency) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</span>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Renewals</h2>
                {activeNumbers.length === 0 ? (
                  <p className="text-xs text-slate-500">No active numbers yet. Visit Buy Numbers to provision your first virtual number.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {activeNumbers.slice(0, 5).map((n) => (
                      <div key={n.id} className="py-2.5 flex items-center justify-between">
                        <span className="font-mono font-semibold">{n.phoneNumber}</span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          Renews {n.renewsAt} · {formatCurrency(n.monthlyPrice, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Transactions</h2>
                {orders.length === 0 ? (
                  <p className="text-xs text-slate-500">No orders recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <span className="font-mono font-semibold">{o.phoneNumber}</span>
                          <span className="block text-[11px] text-slate-500 capitalize">{o.status.replace('_', ' ')}</span>
                        </div>
                        <span className="font-mono font-bold tabular-nums">{formatCurrency(o.totalAmount, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'numbers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">My Virtual Numbers</h1>
              <button
                type="button"
                onClick={() => setActiveTab('buy')}
                className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
              >
                + Acquire Number
              </button>
            </div>
            {loadingData ? (
              <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ) : numbers.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-8 text-center space-y-3">
                <p className="text-sm font-semibold">You have no virtual phone numbers yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('buy')}
                  className="rounded-lg bg-[#0B2D6B] px-4 py-2 text-xs font-bold text-white"
                >
                  Browse Available Numbers
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {numbers.map((num) => (
                  <div
                    key={num.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold font-mono tabular-nums">{num.phoneNumber}</span>
                        <span className="text-xs font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                          {num.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {num.countryCode} · {num.city || num.region} · {num.numberType} · Provider: {num.providerId} · Renews {num.renewsAt}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        Voice: {num.voiceEnabled ? 'On' : 'Off'} · SMS: {num.smsEnabled ? 'On' : 'Off'} · Forwarding:{' '}
                        {num.callForwardingTo || 'Unconfigured'}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNumberId(num.id);
                          setActiveTab('call-settings');
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        Configure
                      </button>
                      {num.status !== 'released' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRenewNumber(num)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            Renew +30d
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReleaseNumber(num)}
                            className="rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            Release
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'buy' && <MarketplacePage embedded />}

        {activeTab === 'sms' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">SMS & Messaging Center</h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSimulateInboundSms}
                  disabled={!selectedPhone}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Simulate Inbound Webhook
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'sms-records.csv',
                      ['Direction', 'From/To', 'Body', 'Status'],
                      smsMessages.map((m) => [m.direction, m.counterparty, m.body, m.status])
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              Compliance Notice: Outbound SMS requires recorded recipient opt-in consent. Virtual numbers are not guaranteed compatible with third-party bank or social media OTP systems.
            </div>

            <div className="grid lg:grid-cols-12 gap-5">
              <form
                onSubmit={handleSendSms}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4"
              >
                <h2 className="text-sm font-bold">Send Outbound SMS</h2>
                <div>
                  <label className="text-xs font-semibold block mb-1">From Number</label>
                  <select
                    value={selectedPhone?.id || ''}
                    onChange={(e) => setSelectedNumberId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono"
                  >
                    {activeNumbers.length === 0 && <option value="">No active numbers</option>}
                    {activeNumbers.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.phoneNumber} ({n.smsEnabled ? 'SMS Ready' : 'Voice Only'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Recipient Number (E.164)</label>
                  <input
                    required
                    value={smsTo}
                    onChange={(e) => setSmsTo(e.target.value)}
                    placeholder="+14155550199"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Message Body</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={1600}
                    value={smsBody}
                    onChange={(e) => setSmsBody(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} className="mt-0.5" />
                  <span>Recipient opt-in consent is verified and message complies with anti-spam rules.</span>
                </label>
                <button
                  type="submit"
                  disabled={sendingSms || !selectedPhone?.smsEnabled}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingSms ? 'Sending...' : 'Send SMS'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-bold">Conversation History ({smsMessages.length})</h2>
                  <input
                    type="text"
                    value={smsSearch}
                    onChange={(e) => setSmsSearch(e.target.value)}
                    placeholder="Search messages..."
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                  {smsMessages
                    .filter((m) => !smsSearch || m.body.toLowerCase().includes(smsSearch.toLowerCase()) || m.counterparty.includes(smsSearch))
                    .map((m) => (
                      <div
                        key={m.id}
                        onClick={() => {
                          if (!m.read) updateDoc(doc(db, 'smsMessages', m.id), { read: true }).catch(() => {});
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold">
                            {m.direction === 'inbound' ? `From ${m.counterparty}` : `To ${m.counterparty}`}
                          </span>
                          <span className="capitalize text-slate-500">
                            {m.status} {!m.read ? '· Unread' : ''}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300">{m.body}</p>
                      </div>
                    ))}
                  {smsMessages.length === 0 && (
                    <p className="text-xs text-slate-500 py-8 text-center">No SMS messages recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'calls' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Call History & CDRs</h1>
              <button
                type="button"
                onClick={handleLogSampleCall}
                disabled={!selectedPhone}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Log Sandbox Call Event
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07142B] font-semibold">
                    <th className="py-3 px-4">Virtual Number</th>
                    <th className="py-3 px-4">Counterparty</th>
                    <th className="py-3 px-4">Direction</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {callRecords.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-mono">{c.phoneNumber}</td>
                      <td className="py-3 px-4 font-mono">{c.counterparty}</td>
                      <td className="py-3 px-4 capitalize">{c.direction}</td>
                      <td className="py-3 px-4 capitalize">{c.status}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{c.durationSec}s</td>
                    </tr>
                  ))}
                  {callRecords.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No call records logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(activeTab === 'call-settings' || activeTab === 'voicemail') && (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">
              {activeTab === 'voicemail' ? 'Voicemail & Transcripts' : 'Cloud Voice & Call Routing Settings'}
            </h1>
            {!selectedPhone ? (
              <p className="text-sm text-slate-500">Provision an active number first to configure call forwarding, IVR, and voicemail.</p>
            ) : (
              <form
                onSubmit={handleSaveCallSettings}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-4 max-w-2xl"
              >
                <div>
                  <label className="text-xs font-semibold block mb-1">Configuring Number</label>
                  <select
                    value={selectedPhone.id}
                    onChange={(e) => setSelectedNumberId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono"
                  >
                    {activeNumbers.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.phoneNumber} ({n.providerId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Call Forwarding Destination (E.164)</label>
                  <input
                    value={forwardingTo}
                    onChange={(e) => setForwardingTo(e.target.value)}
                    placeholder="+14155550199"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Business Hours Schedule</label>
                  <input
                    value={businessHours}
                    onChange={(e) => setBusinessHours(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Voicemail Greeting</label>
                  <textarea
                    rows={3}
                    value={voicemailGreeting}
                    onChange={(e) => setVoicemailGreeting(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={voicemailEnabled} onChange={(e) => setVoicemailEnabled(e.target.checked)} />
                    <span>Enable Voicemail Capture</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={ivrEnabled} onChange={(e) => setIvrEnabled(e.target.checked)} />
                    <span>Enable Interactive Voice Response (IVR) Menu</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={recordingConsent} onChange={(e) => setRecordingConsent(e.target.checked)} />
                    <span>Call Recording Enabled (Play mandatory legal recording consent announcement to callers)</span>
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
                >
                  Save Carrier Telephony Configuration
                </button>
              </form>
            )}

            {activeTab === 'voicemail' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                <h2 className="text-sm font-bold">Voicemail Transcripts</h2>
                {callRecords.filter((c) => c.voicemailTranscript).length === 0 ? (
                  <p className="text-xs text-slate-500">No voicemail recordings yet.</p>
                ) : (
                  callRecords
                    .filter((c) => c.voicemailTranscript)
                    .map((v) => (
                      <div key={v.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                        <div className="font-mono font-semibold">{v.counterparty} → {v.phoneNumber}</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">{v.voicemailTranscript}</p>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Usage Analytics & AI Insights</h1>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleGenerateAiInsights}
                  disabled={loadingInsights}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-3.5 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loadingInsights ? 'Analyzing...' : 'Generate AI Usage Insights'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'usage-analytics.csv',
                      ['Metric', 'Value'],
                      [
                        ['Active Numbers', String(activeNumbers.length)],
                        ['Monthly Spend USD', monthlySpend.toFixed(2)],
                        ['SMS Messages', String(smsMessages.length)],
                        ['Calls Logged', String(callRecords.length)],
                      ]
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-4">
              {[
                { label: 'Total SMS Volume', val: smsMessages.length },
                { label: 'Inbound SMS', val: smsMessages.filter((m) => m.direction === 'inbound').length },
                { label: 'Total Calls', val: callRecords.length },
                { label: 'Missed Calls', val: callRecords.filter((c) => c.status === 'missed').length },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4">
                  <span className="text-xs text-slate-500">{m.label}</span>
                  <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{m.val}</div>
                </div>
              ))}
            </div>

            {/* Interactive SVG Volume Bar Chart */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6">
              <h2 className="text-sm font-bold mb-4">Traffic Distribution</h2>
              <svg viewBox="0 0 500 140" className="w-full h-36">
                {[
                  { label: 'Active DIDs', val: activeNumbers.length, color: '#0B2D6B' },
                  { label: 'Outbound SMS', val: smsMessages.filter((m) => m.direction === 'outbound').length, color: '#1E90FF' },
                  { label: 'Inbound SMS', val: smsMessages.filter((m) => m.direction === 'inbound').length, color: '#F4B400' },
                  { label: 'Voice Calls', val: callRecords.length, color: '#16A34A' },
                ].map((bar, i) => {
                  const max = Math.max(1, activeNumbers.length, smsMessages.length, callRecords.length);
                  const h = Math.max(8, (bar.val / max) * 85);
                  const x = 35 + i * 115;
                  return (
                    <g key={bar.label}>
                      <rect x={x} y={105 - h} width={60} height={h} rx="6" fill={bar.color} />
                      <text x={x + 30} y={98 - h} textAnchor="middle" className="text-[11px] font-bold fill-slate-700 dark:fill-slate-200">
                        {bar.val}
                      </text>
                      <text x={x + 30} y={125} textAnchor="middle" className="text-[10px] fill-slate-500">
                        {bar.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {aiInsights.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-2">
                <h2 className="text-sm font-bold text-[#0B2D6B] dark:text-[#F4B400]">AI Operational Recommendations</h2>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {aiInsights.map((ins) => (
                    <li key={ins}>• {ins}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Billing & Payment History</h1>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07142B] font-semibold">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Number</th>
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 px-4 font-mono">{o.id}</td>
                      <td className="py-3 px-4 font-mono">{o.phoneNumber}</td>
                      <td className="py-3 px-4 capitalize">{o.paymentMethod}</td>
                      <td className="py-3 px-4 capitalize">{o.status.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        {formatCurrency(o.totalAmount, currency)}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No payment transactions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Tax Invoices & Receipts</h1>
            <div className="space-y-3">
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-mono font-bold text-sm">{inv.invoiceNumber}</div>
                    <div className="text-xs text-slate-500">{inv.description}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono font-bold text-sm tabular-nums">
                      {formatCurrency(inv.totalAmount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      View / Print
                    </button>
                  </div>
                </div>
              ))}
              {invoices.length === 0 && <p className="text-xs text-slate-500">No invoices generated yet.</p>}
            </div>

            {previewInvoice && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 p-8 space-y-5 shadow-2xl">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-2.5">
                      <BrandMark size={32} />
                      <div>
                        <div className="font-bold text-[#0B2D6B]">Global Number Hub</div>
                        <div className="text-[11px] text-slate-500">Official Billing Invoice</div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <div className="font-bold">{previewInvoice.invoiceNumber}</div>
                      <div className="uppercase text-emerald-600">{previewInvoice.status}</div>
                    </div>
                  </div>
                  <div className="text-xs space-y-1">
                    <div>Billed To: {user.email}</div>
                    <div>Description: {previewInvoice.description}</div>
                  </div>
                  <div className="border-t border-b py-3 space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>${previewInvoice.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span>-${previewInvoice.discountAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax / VAT</span>
                      <span>${previewInvoice.taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-2 border-t">
                      <span>Total Paid (USD)</span>
                      <span>${previewInvoice.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="rounded-lg bg-[#0B2D6B] px-4 py-2 text-xs font-bold text-white"
                    >
                      Print / Save PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(null)}
                      className="rounded-lg border px-4 py-2 text-xs font-semibold"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'subscriptions' && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Subscription Management</h1>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isCurrent = (subscription?.planId || profile?.planId) === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl border p-5 flex flex-col justify-between ${
                      isCurrent
                        ? 'border-[#0B2D6B] dark:border-[#F4B400] bg-white dark:bg-[#0B1A36]'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36]'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-center">
                        <h2 className="font-bold text-base">{plan.name}</h2>
                        {isCurrent && <span className="text-xs font-bold text-[#1E90FF]">Active Plan</span>}
                      </div>
                      <div className="mt-2 text-2xl font-extrabold font-mono tabular-nums">
                        {formatCurrency(plan.monthlyPrice, currency)}/mo
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{plan.maxNumbers}</p>
                      <ul className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {plan.features.map((f) => (
                          <li key={f}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleChangePlan(plan.id, plan.monthlyPrice)}
                      className="mt-5 w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2 text-xs font-bold text-white dark:text-[#0B2D6B] disabled:opacity-40 cursor-pointer"
                    >
                      {isCurrent ? 'Current Plan' : `Switch to ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'team' && (
          <div className="space-y-5 max-w-3xl">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Team Members & Permissions</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteEmail.trim()) return;
                const id = `tm_${Date.now().toString(36)}`;
                await setDoc(doc(db, 'teamMembers', id), {
                  ownerId: user.uid,
                  memberEmail: inviteEmail.trim(),
                  role: inviteRole,
                  status: 'invited',
                  createdAt: serverTimestamp(),
                });
                setInviteEmail('');
                pushToast({ type: 'success', title: 'Team member invited' });
              }}
              className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4"
            >
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
              >
                <option value="manager">Manager</option>
                <option value="agent">Support Agent</option>
                <option value="developer">Developer</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
              >
                Invite Member
              </button>
            </form>

            <div className="space-y-2">
              {teamMembers.map((tm) => (
                <div key={tm.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold">{tm.memberEmail}</div>
                    <div className="text-slate-500 capitalize">{tm.role} · {tm.status}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteDoc(doc(db, 'teamMembers', tm.id))}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Developer API Keys & Webhooks</h1>
            {mintedRawKey && (
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-4 space-y-2">
                <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  New API Key Generated (copy now — shown once only):
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono break-all">
                    {mintedRawKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mintedRawKey);
                      pushToast({ type: 'success', title: 'Copied API key to clipboard' });
                    }}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
                <h2 className="text-sm font-bold">API Keys</h2>
                <form onSubmit={handleMintApiKey} className="flex gap-2">
                  <input
                    required
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Key label (e.g. Production Backend)"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B]">
                    Generate Key
                  </button>
                </form>
                <div className="space-y-2 text-xs">
                  {apiKeys.map((k) => (
                    <div key={k.id} className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
                      <div>
                        <div className="font-semibold">{k.name}</div>
                        <div className="font-mono text-slate-500">
                          {k.keyPrefix}... · {k.revoked ? 'Revoked' : 'Active'}
                        </div>
                      </div>
                      {!k.revoked && (
                        <button type="button" onClick={() => handleRevokeKey(k)} className="text-rose-600 font-semibold cursor-pointer">
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
                <h2 className="text-sm font-bold">Webhook Endpoints</h2>
                <form onSubmit={handleAddWebhook} className="flex gap-2">
                  <input
                    required
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://api.yourdomain.com/webhooks/gnh"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B]">
                    Add
                  </button>
                </form>
                <div className="space-y-2 text-xs">
                  {webhooks.map((w) => (
                    <div key={w.id} className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
                      <div className="truncate max-w-xs">
                        <div className="font-mono truncate">{w.url}</div>
                        <div className="text-slate-500">Secret: {w.signingSecretPrefix}...</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDoc(doc(db, 'webhooks', w.id))}
                        className="text-rose-600 p-1"
                        aria-label="Delete webhook"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-4 max-w-3xl">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Notifications</h1>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">No notifications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                      n.read
                        ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36]'
                        : 'border-[#1E90FF] bg-sky-50/40 dark:bg-sky-950/20'
                    }`}
                  >
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">{n.title}</div>
                      <p className="text-slate-600 dark:text-slate-300">{n.body}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => updateDoc(doc(db, 'notifications', n.id), { read: true })}
                        className="text-xs font-semibold text-[#1E90FF] shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'verification' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleSubmitKyc} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B2D6B] dark:text-white">KYC & Business Verification</h2>
              <div className="grid grid-cols-2 gap-3">
                <select value={kycEntityType} onChange={(e) => setKycEntityType(e.target.value as 'individual' | 'business')} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs">
                  <option value="business">Business Entity</option>
                  <option value="individual">Individual</option>
                </select>
                <select value={kycCountry} onChange={(e) => setKycCountry(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs">
                  {['GB', 'DE', 'FR', 'AU', 'JP', 'SG', 'AE', 'ZA', 'IN', 'BR', 'MX', 'IT', 'ES', 'US', 'CA'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <input required value={kycLegalName} onChange={(e) => setKycLegalName(e.target.value)} placeholder="Legal Full Name or Company Name" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input value={kycRegNum} onChange={(e) => setKycRegNum(e.target.value)} placeholder="Company Registration / Tax ID" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input required value={kycDocType} onChange={(e) => setKycDocType(e.target.value)} placeholder="Document Type (Passport / Certificate)" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input required value={kycDocRef} onChange={(e) => setKycDocRef(e.target.value)} placeholder="Document Reference / Filing ID" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input required value={kycAddress} onChange={(e) => setKycAddress(e.target.value)} placeholder="Verified Street Address, City, Postal Code" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <button type="submit" className="w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer">
                Submit Verification Request
              </button>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                {verifications.map((v) => (
                  <div key={v.id} className="flex justify-between">
                    <span>{v.countryCode} · {v.legalName}</span>
                    <span className="font-bold capitalize">{v.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </form>

            <form onSubmit={handleSubmitPorting} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B2D6B] dark:text-white">Number Porting (Port-In)</h2>
              <input required value={portNumber} onChange={(e) => setPortNumber(e.target.value)} placeholder="Existing Phone Number (E.164)" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono" />
              <div className="grid grid-cols-2 gap-3">
                <select value={portCountry} onChange={(e) => setPortCountry(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs">
                  {['US', 'CA', 'GB', 'DE', 'FR', 'AU', 'SG', 'ZA', 'BR', 'MX', 'IT', 'ES'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input required value={portAccount4} onChange={(e) => setPortAccount4(e.target.value)} placeholder="Account Last 4 Digits" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono" />
              </div>
              <input required value={portCarrier} onChange={(e) => setPortCarrier(e.target.value)} placeholder="Losing / Current Carrier Name" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input required value={portAuthName} onChange={(e) => setPortAuthName(e.target.value)} placeholder="Authorized Signatory Name" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <input required value={portDocRef} onChange={(e) => setPortDocRef(e.target.value)} placeholder="LOA / Recent Carrier Bill Reference" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              <button type="submit" className="w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2.5 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer">
                Submit Port-In Request
              </button>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                {portingRequests.map((p) => (
                  <div key={p.id} className="flex justify-between">
                    <span className="font-mono">{p.existingNumber} ({p.currentCarrier})</span>
                    <span className="font-bold capitalize">{p.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </form>
          </div>
        )}

        {activeTab === 'support' && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Global Number Hub Assistant */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col h-[500px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F4B400]" />
                  <h2 className="text-sm font-bold">Global Number Hub Assistant</h2>
                </div>
                <span className="text-[11px] text-slate-500">Scoped to your account</span>
              </div>
              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[88%] ${
                      m.role === 'user'
                        ? 'ml-auto bg-[#0B2D6B] text-white'
                        : 'bg-slate-100 dark:bg-[#07142B] text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                {chatLoading && <div className="text-xs text-slate-400">Thinking...</div>}
              </div>
              <form onSubmit={handleSendAssistantChat} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about KYC, pricing, porting, or API docs..."
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
                />
                <button type="submit" disabled={chatLoading} className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B]">
                  Send
                </button>
              </form>
            </div>

            {/* Support Ticket Form & History */}
            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleCreateTicket} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                <h2 className="text-sm font-bold">Create Human Support Ticket</h2>
                <input required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value as typeof ticketCategory)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2.5 py-2 text-xs">
                    <option value="general">General</option>
                    <option value="provisioning">Provisioning</option>
                    <option value="billing">Billing / Refund</option>
                    <option value="verification">Verification</option>
                    <option value="porting">Porting</option>
                    <option value="api">Developer API</option>
                  </select>
                  <select value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value as typeof ticketPriority)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2.5 py-2 text-xs">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <textarea required rows={3} value={ticketBody} onChange={(e) => setTicketBody(e.target.value)} placeholder="Describe your request..." className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
                <button type="submit" className="w-full rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer">
                  Submit Ticket
                </button>
              </form>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 space-y-2 text-xs">
                <h3 className="font-bold">Your Tickets ({tickets.length})</h3>
                {tickets.map((t) => (
                  <div key={t.id} className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
                    <span className="truncate max-w-[200px]">{t.subject}</span>
                    <span className="capitalize font-semibold">{t.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">Account & Privacy Settings</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await updateDoc(doc(db, 'users', user.uid), {
                  displayName: editDisplayName.trim(),
                  updatedAt: serverTimestamp(),
                });
                await setDoc(
                  doc(db, 'users', user.uid, 'private', 'info'),
                  {
                    uid: user.uid,
                    email: user.email || '',
                    phone: editPhone.trim(),
                    companyName: editCompany.trim(),
                    address: editAddress.trim(),
                    twoFactorEnabled: edit2fa,
                    updatedAt: serverTimestamp(),
                  },
                  { merge: true }
                );
                await refreshProfile();
                pushToast({ type: 'success', title: 'Account settings saved' });
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-6 space-y-4"
            >
              <div>
                <label className="text-xs font-semibold block mb-1">Display Name</label>
                <input required value={editDisplayName} onChange={(e) => setEditDisplayName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">Preferred Language</label>
                  <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs">
                    <option value="en">English</option>
                    <option value="am">Amharic</option>
                    <option value="ar">Arabic</option>
                    <option value="fr">French</option>
                    <option value="es">Spanish</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Display Currency</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs">
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="ETB">ETB (Br)</option>
                    <option value="AED">AED</option>
                    <option value="CAD">CAD (C$)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">Private Phone (PII Isolated)</label>
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono" />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Company Name</label>
                  <input value={editCompany} onChange={(e) => setEditCompany(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Billing Address</label>
                <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={edit2fa} onChange={(e) => setEdit2fa(e.target.checked)} />
                <span>Require two-factor verification prompt on sensitive account actions</span>
              </label>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer">
                  Save Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dump = JSON.stringify({ profile, privateInfo, numbers, orders, invoices }, null, 2);
                    const blob = new Blob([dump], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `gnh-gdpr-export-${user.uid}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Export My GDPR Data (JSON)
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
