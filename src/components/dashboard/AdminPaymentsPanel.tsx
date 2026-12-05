import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { paymentService } from '@/services/paymentService';
import { PaymentTransaction, RefundRecord } from '@/types';
import { formatCurrency } from '@/utils/format';

export const AdminPaymentsPanel: React.FC<{ onRefreshParent: () => void }> = ({
  onRefreshParent,
}) => {
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Filters
  const [searchBooking, setSearchBooking] = useState('');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  const loadData = async () => {
    setLoading(true);
    const data = await paymentService.fetchAdminPayments();
    setPayments(data.payments);
    setRefunds(data.refunds);
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = searchBooking.trim().toLowerCase();
    return payments.filter((p) => {
      if (
        q &&
        !p.bookingRef.toLowerCase().includes(q) &&
        !p.bookingId.toLowerCase().includes(q) &&
        !(p.providerTransactionId || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (providerFilter !== 'ALL' && p.provider !== providerFilter) return false;
      if (methodFilter !== 'ALL' && p.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'ALL' && p.paymentStatus !== statusFilter) return false;
      if (dateFilter && !p.createdAt.startsWith(dateFilter)) return false;
      return true;
    });
  }, [payments, searchBooking, providerFilter, methodFilter, statusFilter, dateFilter]);

  const metrics = useMemo(() => {
    const successful = payments.filter((p) => p.paymentStatus === 'SUCCESS' || p.paymentStatus === 'PAID');
    const failed = payments.filter((p) => p.paymentStatus === 'FAILED' || p.paymentStatus === 'EXPIRED');
    const pending = payments.filter((p) =>
      ['CREATED', 'PENDING', 'PROCESSING'].includes(p.paymentStatus)
    );
    const totalRevenue = successful.reduce((sum, p) => sum + p.amount, 0);
    const refundAmount = refunds
      .filter((r) => r.refundStatus === 'COMPLETED')
      .reduce((sum, r) => sum + r.refundAmount, 0);

    return {
      total: payments.length,
      successful: successful.length,
      failed: failed.length,
      pending: pending.length,
      totalRevenue,
      refundAmount,
    };
  }, [payments, refunds]);

  const handleVerifyStatus = async (tx: PaymentTransaction) => {
    setActionMsg(null);
    const res = await paymentService.verifyPaymentWithServer(tx.id, 'success');
    if (res.payment) {
      setActionMsg(
        `Server verification checked ${tx.providerTransactionId || tx.id}: ${res.payment.paymentStatus}`
      );
      await loadData();
      onRefreshParent();
    } else {
      setActionMsg(res.error || 'Verification check completed.');
    }
  };

  const handleInitiateRefund = async (tx: PaymentTransaction) => {
    const res = await paymentService.requestRefund(tx.bookingId, 'Admin permitted refund');
    if (res.ok) {
      setActionMsg(
        `Refund ${res.refund.refundReference} (${res.refund.refundStatus}) — ${formatCurrency(
          res.refund.refundAmount
        )}.`
      );
      await loadData();
      onRefreshParent();
    } else {
      setActionMsg(res.error);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Transaction ID', 'Booking Ref', 'Customer', 'Provider', 'Method', 'Amount (UZS)', 'Status', 'Date'],
      ...filtered.map((p) => [
        p.providerTransactionId || p.id,
        p.bookingRef,
        p.customerName || '-',
        p.provider,
        p.paymentMethod,
        String(p.amount),
        p.paymentStatus,
        p.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novastreams-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { label: 'Total Transactions', value: String(metrics.total) },
          { label: 'Successful Payments', value: String(metrics.successful) },
          { label: 'Failed Payments', value: String(metrics.failed) },
          { label: 'Pending Payments', value: String(metrics.pending) },
          { label: 'Total Revenue (UZS)', value: formatCurrency(metrics.totalRevenue) },
          { label: 'Refund Amount (UZS)', value: formatCurrency(metrics.refundAmount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
          >
            <span className="text-[13px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {kpi.label}
            </span>
            <p className="font-movie mt-2 text-2xl font-bold text-[var(--text-heading)]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Security Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[#F8FAFC] px-4 py-3 text-[13px] text-[var(--text-body)]">
        <span className="inline-flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[var(--primary)]" />
          Unverified transactions cannot be manually marked paid — status updates only via verified
          provider callback or server verification query.
        </span>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" /> Export Report
          </Button>
        </div>
      </div>

      {actionMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[#ECFDF5] px-4 py-2.5 text-[13px] font-medium text-[var(--success)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Filters & Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={searchBooking}
            onChange={(e) => setSearchBooking(e.target.value)}
            placeholder="Booking ID / TX Ref..."
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
          />
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          >
            <option value="ALL">All Providers</option>
            <option value="uzum">Uzum Bank</option>
            <option value="octo">Octo Bank</option>
            <option value="globalpay">GlobalPay</option>
            <option value="click">Click</option>
            <option value="payme">Payme</option>
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          >
            <option value="ALL">All Methods</option>
            <option value="uzcard">Uzcard</option>
            <option value="humo">HUMO</option>
            <option value="click">Click</option>
            <option value="payme">Payme</option>
            <option value="uzum_bank">Uzum Bank</option>
            <option value="visa">Visa</option>
            <option value="mastercard">Mastercard</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="PROCESSING">PROCESSING</option>
            <option value="FAILED">FAILED</option>
            <option value="REFUNDED">REFUNDED</option>
            <option value="PARTIALLY_REFUNDED">PARTIALLY_REFUNDED</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[var(--border)] text-[var(--text-muted)]">
              <tr>
                <th className="py-3 pr-3">Transaction ID</th>
                <th className="py-3 pr-3">Booking ID</th>
                <th className="py-3 pr-3">Customer</th>
                <th className="py-3 pr-3">Provider</th>
                <th className="py-3 pr-3">Method</th>
                <th className="py-3 pr-3">Amount</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Date</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[var(--text-muted)]">
                    Loading payment ledger...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[var(--text-muted)]">
                    No payment transactions match your filters yet. Complete a sandbox checkout to
                    populate the audit table.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-3 font-mono font-semibold text-[var(--text-heading)]">
                      {tx.providerTransactionId || tx.id}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[var(--primary)]">{tx.bookingRef}</td>
                    <td className="py-3 pr-3 text-[var(--text-body)]">
                      {tx.customerName || 'Guest'}
                    </td>
                    <td className="py-3 pr-3 uppercase text-[var(--text-body)]">{tx.provider}</td>
                    <td className="py-3 pr-3 uppercase text-[var(--text-body)]">
                      {tx.paymentMethod}
                    </td>
                    <td className="py-3 pr-3 font-bold text-[var(--text-heading)]">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge
                        variant={
                          tx.paymentStatus === 'SUCCESS' || tx.paymentStatus === 'PAID'
                            ? 'success'
                            : tx.paymentStatus === 'FAILED'
                            ? 'danger'
                            : 'default'
                        }
                      >
                        {tx.paymentStatus}
                      </Badge>
                    </td>
                    <td className="py-3 pr-3 text-[var(--text-muted)]">
                      {tx.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedTx(tx)}
                          title="Inspect payment audit events"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {['CREATED', 'PENDING', 'PROCESSING'].includes(tx.paymentStatus) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleVerifyStatus(tx)}
                            title="Verify status with provider"
                          >
                            Verify
                          </Button>
                        )}
                        {tx.paymentStatus === 'SUCCESS' && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => void handleInitiateRefund(tx)}
                            title="Initiate permitted refund"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Audit Modal */}
      <Modal
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title={selectedTx?.providerTransactionId || selectedTx?.id}
        subtitle={`Booking: ${selectedTx?.bookingRef} • Status: ${selectedTx?.paymentStatus}`}
        maxWidthClass="max-w-lg"
      >
        {selectedTx && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[#F8FAFC] p-3.5">
              <div>
                <span className="text-[var(--text-muted)]">Amount</span>
                <p className="font-bold text-[var(--text-heading)]">
                  {formatCurrency(selectedTx.amount)}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Provider / Method</span>
                <p className="font-semibold uppercase text-[var(--text-heading)]">
                  {selectedTx.provider} / {selectedTx.paymentMethod}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Customer</span>
                <p className="text-[var(--text-heading)]">{selectedTx.customerName}</p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Phone</span>
                <p className="text-[var(--text-heading)]">{selectedTx.customerPhone}</p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 font-bold text-[var(--text-heading)]">
                Payment Event Audit Log
              </h4>
              <div className="max-h-52 space-y-2 overflow-y-auto">
                {(selectedTx.events ?? []).map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-[var(--text-heading)]">{ev.eventType}</span>
                      <Badge variant="outline">{ev.verificationStatus}</Badge>
                    </div>
                    <p className="mt-1 font-mono text-[13px] text-[var(--text-muted)]">
                      {ev.createdAt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

