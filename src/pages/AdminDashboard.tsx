import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Server,
  ShoppingBag,
  FileCheck2,
  ArrowLeftRight,
  TicketPercent,
  LifeBuoy,
  ScrollText,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  Trash2,
  Send,
} from 'lucide-react';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../i18n/translations';
import { BrandMark } from '../components/BrandLogo';
import type {
  AuditLogRecord,
  CouponRecord,
  NumberOrderRecord,
  PhoneNumberRecord,
  PortingRequestRecord,
  ProviderStatusInfo,
  SupportTicketRecord,
  UserProfile,
  VerificationRequestRecord,
} from '../types/hub';

type AdminTab =
  | 'overview'
  | 'users'
  | 'providers'
  | 'orders'
  | 'verifications'
  | 'porting'
  | 'coupons'
  | 'support'
  | 'audit';

interface SupportMessageItem {
  id: string;
  ticketOwnerId: string;
  senderId: string;
  senderRole: 'customer' | 'support_agent';
  body: string;
  createdAt?: unknown;
}

interface SystemStatusResponse {
  providers: ProviderStatusInfo[];
  paymentGateways: Array<{
    id: string;
    name: string;
    configured: boolean;
    mode: 'live' | 'sandbox';
    supportedRegions: string[];
  }>;
  geminiConfigured: boolean;
  uptimeSec: number;
}

export const AdminDashboard: React.FC = () => {
  const { user, isAdmin, navigate, currency, getIdToken, pushToast } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [numbersList, setNumbersList] = useState<PhoneNumberRecord[]>([]);
  const [ordersList, setOrdersList] = useState<NumberOrderRecord[]>([]);
  const [verificationsList, setVerificationsList] = useState<VerificationRequestRecord[]>([]);
  const [portingList, setPortingList] = useState<PortingRequestRecord[]>([]);
  const [couponsList, setCouponsList] = useState<CouponRecord[]>([]);
  const [ticketsList, setTicketsList] = useState<SupportTicketRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Forms & selection state
  const [userSearch, setUserSearch] = useState('');
  const [reviewNotesMap, setReviewNotesMap] = useState<Record<string, string>>({});
  const [portReasonMap, setPortReasonMap] = useState<Record<string, string>>({});

  // Coupons form
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState(15);
  const [couponMaxUses, setCouponMaxUses] = useState(100);

  // Support ticket thread
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketRecord | null>(null);
  const [ticketMessages, setTicketMessages] = useState<SupportMessageItem[]>([]);
  const [agentReply, setAgentReply] = useState('');

  const fetchSystemStatus = async () => {
    setLoadingStatus(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/admin/system-status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSystemStatus((await res.json()) as SystemStatusResponse);
      }
    } catch {
      // handled gracefully in UI
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) return;
    fetchSystemStatus();

    const unsubs = [
      onSnapshot(collection(db, 'users'), (snap) => {
        setUsersList(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
      }),
      onSnapshot(collection(db, 'phoneNumbers'), (snap) => {
        setNumbersList(snap.docs.map((d) => ({ ...(d.data() as PhoneNumberRecord), id: d.id })));
      }),
      onSnapshot(collection(db, 'orders'), (snap) => {
        setOrdersList(snap.docs.map((d) => ({ ...(d.data() as NumberOrderRecord), id: d.id })));
      }),
      onSnapshot(collection(db, 'verifications'), (snap) => {
        setVerificationsList(snap.docs.map((d) => ({ ...(d.data() as VerificationRequestRecord), id: d.id })));
      }),
      onSnapshot(collection(db, 'portingRequests'), (snap) => {
        setPortingList(snap.docs.map((d) => ({ ...(d.data() as PortingRequestRecord), id: d.id })));
      }),
      onSnapshot(collection(db, 'coupons'), (snap) => {
        setCouponsList(snap.docs.map((d) => ({ ...(d.data() as CouponRecord), id: d.id })));
      }),
      onSnapshot(collection(db, 'supportTickets'), (snap) => {
        setTicketsList(snap.docs.map((d) => ({ ...(d.data() as SupportTicketRecord), id: d.id })));
      }),
      onSnapshot(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc')), (snap) => {
        setAuditLogs(snap.docs.map((d) => ({ ...(d.data() as AuditLogRecord), id: d.id })));
      }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [user, isAdmin]);

  useEffect(() => {
    if (!selectedTicket || !isAdmin) {
      setTicketMessages([]);
      return;
    }
    const q = query(collection(db, 'supportTickets', selectedTicket.id, 'messages'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      setTicketMessages(snap.docs.map((d) => ({ ...(d.data() as SupportMessageItem), id: d.id })));
    });
    return () => unsub();
  }, [selectedTicket, isAdmin]);

  const writeAuditLog = async (action: string, targetType: string, targetId: string, details: string) => {
    if (!user) return;
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(doc(db, 'auditLogs', logId), {
      actorUid: user.uid,
      actorEmail: user.email || 'admin@globalnumberhub.com',
      action,
      targetType,
      targetId,
      details: details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  };

  const sendUserNotification = async (
    ownerId: string,
    title: string,
    body: string,
    category: 'order' | 'billing' | 'security' | 'verification' | 'messaging' | 'porting'
  ) => {
    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(doc(db, 'notifications', notifId), {
      ownerId,
      title: title.slice(0, 140),
      body: body.slice(0, 500),
      category,
      read: false,
      createdAt: serverTimestamp(),
    });
  };

  const metrics = useMemo(() => {
    const activeNumbers = numbersList.filter((n) => n.status === 'active').length;
    const revenueTotal = ordersList
      .filter((o) => o.status === 'active')
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    const pendingKyc = verificationsList.filter((v) => v.status === 'submitted' || v.status === 'under_review').length;
    const openTickets = ticketsList.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
    const pendingPorts = portingList.filter((p) => p.status === 'submitted' || p.status === 'under_review').length;
    return { activeNumbers, revenueTotal, pendingKyc, openTickets, pendingPorts };
  }, [numbersList, ordersList, verificationsList, ticketsList, portingList]);

  if (!user || !isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-8 text-center space-y-4 shadow-lg">
          <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-[#0B2D6B] dark:text-white">Administrator Console Restricted</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This console requires a verified administrator account with RBAC permissions.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(user ? '/dashboard' : '/login')}
              className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
            >
              {user ? 'Return to Customer Dashboard' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggleUserSuspend = async (target: UserProfile) => {
    try {
      const nextSuspended = !target.suspended;
      await updateDoc(doc(db, 'users', target.uid), {
        suspended: nextSuspended,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        nextSuspended ? 'user_suspended' : 'user_reinstated',
        'user',
        target.uid,
        `${target.displayName} (${target.uid}) suspended=${nextSuspended}`
      );
      pushToast({ type: 'success', title: `User ${nextSuspended ? 'suspended' : 'reinstated'}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const changeUserRole = async (target: UserProfile, role: string) => {
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('user_role_updated', 'user', target.uid, `Updated role to ${role}`);
      pushToast({ type: 'success', title: `Role updated to ${role}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Role update failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const handleVerificationDecision = async (
    v: VerificationRequestRecord,
    status: 'under_review' | 'approved' | 'rejected' | 'additional_info_required'
  ) => {
    try {
      const notes = (reviewNotesMap[v.id] || '').trim();
      await updateDoc(doc(db, 'verifications', v.id), {
        status,
        ...(notes ? { reviewerNotes: notes } : {}),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', v.ownerId), {
        verificationStatus: status,
        updatedAt: serverTimestamp(),
      });
      await sendUserNotification(
        v.ownerId,
        `KYC Verification: ${status.replace(/_/g, ' ')}`,
        notes
          ? `Your verification for ${v.countryCode} was marked ${status.replace(/_/g, ' ')}. Note: ${notes}`
          : `Your verification for ${v.countryCode} was updated to ${status.replace(/_/g, ' ')}.`,
        'verification'
      );
      await writeAuditLog('verification_reviewed', 'verification', v.id, `${v.legalName} (${v.countryCode}) -> ${status}`);
      pushToast({ type: 'success', title: `Verification marked ${status}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to update KYC', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const handlePortingDecision = async (
    p: PortingRequestRecord,
    status: 'under_review' | 'approved' | 'rejected' | 'completed'
  ) => {
    try {
      const reason = (portReasonMap[p.id] || '').trim();
      await updateDoc(doc(db, 'portingRequests', p.id), {
        status,
        ...(status === 'rejected' && reason ? { rejectionReason: reason } : {}),
        updatedAt: serverTimestamp(),
      });
      await sendUserNotification(
        p.ownerId,
        `Number Porting ${status.replace(/_/g, ' ')}`,
        `Port-in request for ${p.existingNumber} is now ${status.replace(/_/g, ' ')}.${reason ? ` Reason: ${reason}` : ''}`,
        'porting'
      );
      await writeAuditLog('porting_reviewed', 'portingRequest', p.id, `${p.existingNumber} -> ${status}`);
      pushToast({ type: 'success', title: `Porting request marked ${status}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to update porting', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const updateOrderStatus = async (order: NumberOrderRecord, status: NumberOrderRecord['status']) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('order_status_updated', 'order', order.id, `${order.phoneNumber} -> ${status}`);
      pushToast({ type: 'success', title: `Order updated to ${status}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Order update failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 2) {
      pushToast({ type: 'error', title: 'Enter a valid promo code (letters/numbers)' });
      return;
    }
    try {
      await setDoc(doc(db, 'coupons', cleanCode), {
        code: cleanCode,
        discountPercent: Math.min(100, Math.max(1, Math.round(couponPercent))),
        active: true,
        maxUses: Math.max(1, Math.round(couponMaxUses)),
        usedCount: 0,
        createdAt: serverTimestamp(),
      });
      await writeAuditLog('coupon_created', 'coupon', cleanCode, `${couponPercent}% off, max ${couponMaxUses} uses`);
      setCouponCode('');
      pushToast({ type: 'success', title: `Promo code ${cleanCode} created` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Coupon error', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const toggleCoupon = async (c: CouponRecord) => {
    try {
      await updateDoc(doc(db, 'coupons', c.id), { active: !c.active });
      await writeAuditLog('coupon_toggled', 'coupon', c.id, `active=${!c.active}`);
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not toggle coupon', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const removeCoupon = async (c: CouponRecord) => {
    try {
      await deleteDoc(doc(db, 'coupons', c.id));
      await writeAuditLog('coupon_deleted', 'coupon', c.id, `Removed ${c.code}`);
      pushToast({ type: 'info', title: `Deleted ${c.code}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const sendAgentReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !agentReply.trim() || !user) return;
    try {
      const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'supportTickets', selectedTicket.id, 'messages', msgId), {
        ticketOwnerId: selectedTicket.ownerId,
        senderId: user.uid,
        senderRole: 'support_agent',
        body: agentReply.trim(),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'supportTickets', selectedTicket.id), {
        status: 'in_progress',
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('support_reply', 'supportTicket', selectedTicket.id, 'Support agent replied');
      setAgentReply('');
      pushToast({ type: 'success', title: 'Reply sent to customer' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Reply failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const updateTicketStatus = async (ticket: SupportTicketRecord, status: SupportTicketRecord['status']) => {
    try {
      await updateDoc(doc(db, 'supportTickets', ticket.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('support_status_updated', 'supportTicket', ticket.id, `status=${status}`);
      if (selectedTicket?.id === ticket.id) {
        setSelectedTicket({ ...ticket, status });
      }
    } catch (err) {
      pushToast({ type: 'error', title: 'Ticket update failed', description: err instanceof Error ? err.message : 'Error' });
    }
  };

  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Operations Overview', icon: ShieldCheck },
    { id: 'users', label: 'Users & Roles', icon: Users, badge: usersList.length },
    { id: 'providers', label: 'Telecom & Gateways', icon: Server },
    { id: 'orders', label: 'Orders & Billing', icon: ShoppingBag, badge: ordersList.length },
    { id: 'verifications', label: 'KYC Queue', icon: FileCheck2, badge: metrics.pendingKyc || undefined },
    { id: 'porting', label: 'Porting Queue', icon: ArrowLeftRight, badge: metrics.pendingPorts || undefined },
    { id: 'coupons', label: 'Promo Coupons', icon: TicketPercent },
    { id: 'support', label: 'Support Queue', icon: LifeBuoy, badge: metrics.openTickets || undefined },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07142B]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandMark size={28} />
                <div>
                  <div className="text-xs font-bold text-[#0B2D6B] dark:text-white">Admin Console</div>
                  <div className="text-[11px] font-mono text-slate-500">RBAC Verified</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" /> User View
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B2D6B] dark:bg-[#F4B400] text-white dark:text-[#0B2D6B]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-white/20 dark:bg-[#0B2D6B]/15'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h1 className="text-2xl font-extrabold text-[#0B2D6B] dark:text-white">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Signed in as {user.email} · Strict Firestore RBAC & Audit Logging Active
              </p>
            </div>
            <button
              type="button"
              onClick={fetchSystemStatus}
              disabled={loadingStatus}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1A36] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer w-fit"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
              Refresh System Health
            </button>
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5">
                  <div className="text-xs text-slate-500">Total Accounts</div>
                  <div className="mt-2 text-2xl font-extrabold text-[#0B2D6B] dark:text-white tabular-nums">
                    {usersList.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {usersList.filter((u) => u.suspended).length} suspended
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5">
                  <div className="text-xs text-slate-500">Active Virtual Numbers</div>
                  <div className="mt-2 text-2xl font-extrabold text-[#0B2D6B] dark:text-[#F4B400] tabular-nums">
                    {metrics.activeNumbers}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{numbersList.length} total provisioned</div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5">
                  <div className="text-xs text-slate-500">Completed Order Volume</div>
                  <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                    {formatCurrency(metrics.revenueTotal, currency)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{ordersList.length} total orders</div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5">
                  <div className="text-xs text-slate-500">Compliance & Support Queues</div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {metrics.pendingKyc + metrics.pendingPorts + metrics.openTickets}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {metrics.pendingKyc} KYC · {metrics.pendingPorts} Port · {metrics.openTickets} Tickets
                  </div>
                </div>
              </div>

              {/* Provider & Gateway Summary */}
              {systemStatus && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Runtime Integrations & Carrier Mode
                    </h2>
                    <span className="text-xs font-mono text-slate-500">
                      Uptime: {systemStatus.uptimeSec}s · Gemini AI: {systemStatus.geminiConfigured ? 'Configured' : 'Fallback'}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {systemStatus.providers.map((p) => (
                      <div key={p.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-500">{p.countriesSupported} countries · {p.capabilities.join(', ')}</div>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded ${
                            p.mode === 'live'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {p.mode.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Registered Users & RBAC Roles</h2>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by name, UID, or role..."
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-1.5 text-xs w-full sm:w-64"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 pr-4">Plan</th>
                      <th className="py-2.5 pr-4">KYC Status</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-slate-900 dark:text-white">{u.displayName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{u.uid}</div>
                        </td>
                        <td className="py-3 pr-4 capitalize">{u.planId}</td>
                        <td className="py-3 pr-4 font-mono">{u.verificationStatus}</td>
                        <td className="py-3 pr-4">
                          <select
                            aria-label={`Role for ${u.displayName}`}
                            value={u.role}
                            onChange={(e) => changeUserRole(u, e.target.value)}
                            className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2 py-1 text-xs"
                          >
                            {['customer', 'business', 'developer', 'support_agent', 'verification_officer', 'finance_manager', 'technical_manager', 'admin', 'super_admin'].map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`font-semibold ${u.suspended ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {u.suspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleUserSuspend(u)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {u.suspended ? 'Unsuspend' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'providers' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Authorized Telecom Provider Adapters</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adapters operate in Live mode when environment credentials are present in Secrets, and gracefully run in Sandbox mode otherwise.
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  {(systemStatus?.providers || []).map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{p.name}</span>
                        <span className={`text-xs font-mono font-bold ${p.mode === 'live' ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {p.mode.toUpperCase()} ({p.healthStatus})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Required Secrets: <span className="font-mono">{p.requiredEnvVars.join(', ')}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Capabilities: {p.capabilities.map((c) => c.toUpperCase()).join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Payment Gateways</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {(systemStatus?.paymentGateways || []).map((g) => (
                    <div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{g.name}</div>
                        <div className="text-xs text-slate-500">{g.supportedRegions.join(', ')}</div>
                      </div>
                      <span className={`text-xs font-mono font-bold ${g.configured ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {g.mode.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Orders & Provisioning Pipeline</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">Number</th>
                      <th className="py-2.5 pr-4">Owner UID</th>
                      <th className="py-2.5 pr-4">Provider</th>
                      <th className="py-2.5 pr-4">Total</th>
                      <th className="py-2.5 pr-4">Gateway</th>
                      <th className="py-2.5 pr-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ordersList.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-4 font-mono font-semibold text-slate-900 dark:text-white">{o.phoneNumber}</td>
                        <td className="py-3 pr-4 font-mono text-[11px] text-slate-500">{o.ownerId.slice(0, 10)}...</td>
                        <td className="py-3 pr-4 uppercase">{o.providerId}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{formatCurrency(o.totalAmount, currency)}</td>
                        <td className="py-3 pr-4 uppercase">{o.paymentMethod}</td>
                        <td className="py-3 pr-4">
                          <select
                            aria-label={`Order status for ${o.phoneNumber}`}
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o, e.target.value as NumberOrderRecord['status'])}
                            className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2 py-1 text-xs"
                          >
                            {['pending', 'awaiting_verification', 'payment_processing', 'provisioning', 'active', 'failed', 'cancelled', 'refunded'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {ordersList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">No orders recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'verifications' && (
            <div className="space-y-4">
              {verificationsList.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-8 text-center text-sm text-slate-500">
                  No KYC / business verification submissions yet.
                </div>
              ) : (
                verificationsList.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {v.legalName} ({v.entityType}) · {v.countryCode}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          Owner: {v.ownerId} · Doc: {v.documentType} ({v.documentReference})
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">Address: {v.address}</div>
                      </div>
                      <span className="font-mono text-xs font-bold uppercase px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                        {v.status}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        type="text"
                        value={reviewNotesMap[v.id] ?? v.reviewerNotes ?? ''}
                        onChange={(e) => setReviewNotesMap((m) => ({ ...m, [v.id]: e.target.value }))}
                        placeholder="Reviewer notes (visible to customer on rejection or info request)"
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-1.5 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerificationDecision(v, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerificationDecision(v, 'additional_info_required')}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Request Info
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerificationDecision(v, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'porting' && (
            <div className="space-y-4">
              {portingList.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-8 text-center text-sm text-slate-500">
                  No number porting requests submitted yet.
                </div>
              ) : (
                portingList.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                          {p.existingNumber} ({p.countryCode})
                        </div>
                        <div className="text-xs text-slate-500">
                          Carrier: {p.currentCarrier} · Authorized: {p.authorizedName} · Acct Last4: {p.accountLast4} · LOA: {p.documentRef}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold uppercase px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                        {p.status}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={portReasonMap[p.id] ?? p.rejectionReason ?? ''}
                        onChange={(e) => setPortReasonMap((m) => ({ ...m, [p.id]: e.target.value }))}
                        placeholder="Rejection reason or carrier FOC note..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-1.5 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handlePortingDecision(p, 'under_review')}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          Mark In Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePortingDecision(p, 'approved')}
                          className="rounded-lg bg-[#1E90FF] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Approve Port
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePortingDecision(p, 'completed')}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePortingDecision(p, 'rejected')}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'coupons' && (
            <div className="space-y-5">
              <form
                onSubmit={createCoupon}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 grid sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="text-xs font-semibold block mb-1">Promo Code</label>
                  <input
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="GLOBAL20"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Discount (%)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={100}
                    value={couponPercent}
                    onChange={(e) => setCouponPercent(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Max Uses</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={couponMaxUses}
                    onChange={(e) => setCouponMaxUses(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Coupon
                </button>
              </form>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5">
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {couponsList.map((c) => (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="font-mono font-bold text-sm text-[#0B2D6B] dark:text-[#F4B400]">{c.code}</span>
                        <span className="ml-3 text-slate-600 dark:text-slate-300">
                          {c.discountPercent}% off · Used {c.usedCount}/{c.maxUses}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCoupon(c)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold cursor-pointer"
                        >
                          {c.active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCoupon(c)}
                          aria-label={`Delete ${c.code}`}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {couponsList.length === 0 && <div className="py-6 text-center text-xs text-slate-500">No coupons configured.</div>}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="grid lg:grid-cols-3 gap-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-4 space-y-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Customer Tickets</h2>
                {ticketsList.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedTicket(ticket)}
                    className={`w-full text-left rounded-lg border p-3 text-xs cursor-pointer transition-colors ${
                      selectedTicket?.id === ticket.id
                        ? 'border-[#1E90FF] bg-sky-50/70 dark:bg-sky-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{ticket.subject}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{ticket.category} · {ticket.priority}</span>
                      <span className="font-mono uppercase">{ticket.status}</span>
                    </div>
                  </button>
                ))}
                {ticketsList.length === 0 && <div className="text-xs text-slate-500 py-6 text-center">No tickets open.</div>}
              </div>

              <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 flex flex-col justify-between min-h-[420px]">
                {selectedTicket ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{selectedTicket.subject}</h3>
                        <p className="text-[11px] font-mono text-slate-500">Owner: {selectedTicket.ownerId}</p>
                      </div>
                      <select
                        aria-label="Ticket status"
                        value={selectedTicket.status}
                        onChange={(e) => updateTicketStatus(selectedTicket, e.target.value as SupportTicketRecord['status'])}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-2.5 py-1 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>

                    <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-72">
                      {ticketMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl p-3 text-xs max-w-[85%] ${
                            m.senderRole === 'support_agent'
                              ? 'ml-auto bg-[#0B2D6B] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="text-[10px] opacity-75 mb-1">
                            {m.senderRole === 'support_agent' ? 'Support Agent' : 'Customer'}
                          </div>
                          <div>{m.body}</div>
                        </div>
                      ))}
                      {ticketMessages.length === 0 && (
                        <div className="text-xs text-slate-500 text-center py-6">No messages in this thread yet.</div>
                      )}
                    </div>

                    <form onSubmit={sendAgentReply} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                      <input
                        value={agentReply}
                        onChange={(e) => setAgentReply(e.target.value)}
                        placeholder="Write support agent response..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07142B] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-4 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Reply
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                    Select a ticket to inspect conversation history and respond.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A36] p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Immutable Administrative Audit Trail</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2 pr-4">Actor</th>
                      <th className="py-2 pr-4">Target</th>
                      <th className="py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-[#0B2D6B] dark:text-[#F4B400]">{log.action}</td>
                        <td className="py-2.5 pr-4">{log.actorEmail}</td>
                        <td className="py-2.5 pr-4 font-mono">{log.targetType}:{log.targetId.slice(0, 12)}</td>
                        <td className="py-2.5 text-slate-600 dark:text-slate-300">{log.details}</td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">No audit entries logged yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
