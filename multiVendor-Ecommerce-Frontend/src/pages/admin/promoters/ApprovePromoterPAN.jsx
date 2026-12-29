// src/pages/admin/promoters/ApprovePromoterPAN.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { fetchAdminUserKycRequests, reviewAdminUserKyc } from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Eye,
  FileText,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';

export const ApprovePromoterPAN = () => {
  const dispatch = useAppDispatch();
  const rawSubmissions = useAppSelector((state) => state.admin?.promoterPanSubmissions || []);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [inspectPan, setInspectPan] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await dispatch(fetchAdminUserKycRequests()).unwrap();
    } catch (err) {
      console.warn('Could not load PAN submissions:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  const items = Array.isArray(rawSubmissions)
    ? rawSubmissions
    : rawSubmissions?.items || rawSubmissions?.data || [];

  const displayPan = items.map((p) => ({
    id: p._id || p.id,
    userId: p.userId || p.user?._id || p._id || p.id,
    promoterName: p.panName || p.user?.name || p.name || p.accountHolderName || 'Promoter Partner',
    email: p.user?.email || p.email || '',
    phone: p.user?.phone || p.phone || '',
    panNumber: p.panNumber || 'N/A',
    accountHolderName: p.accountHolderName || '',
    accountNumber: p.accountNumber || '',
    ifscCode: p.ifscCode || '',
    bankName: p.bankName || '',
    submittedDate: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Recent',
    status: (p.status || 'Pending').charAt(0).toUpperCase() + (p.status || 'Pending').slice(1).toLowerCase(),
    reviewer: p.reviewedBy ? 'Admin Audit' : 'Pending Audit',
    reviewDate: p.reviewedAt ? new Date(p.reviewedAt).toLocaleDateString() : '-',
  }));

  const filtered = displayPan.filter((p) => {
    const matchesSearch =
      p.promoterName.toLowerCase().includes(search.toLowerCase()) ||
      p.panNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PENDING' && p.status === 'Pending') ||
      (statusFilter === 'APPROVED' && p.status === 'Approved') ||
      (statusFilter === 'REJECTED' && p.status === 'Rejected');

    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (panItem) => {
    try {
      await dispatch(
        reviewAdminUserKyc({
          userId: panItem.userId,
          payload: { status: 'approved' },
        })
      ).unwrap();
      toast.success('Promoter PAN and Bank KYC approved successfully.');
      loadData();
    } catch (err) {
      toast.error(err?.message || 'Failed to approve KYC');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectModal || !rejectReason.trim()) {
      toast.error('Rejection reason is required.');
      return;
    }
    try {
      await dispatch(
        reviewAdminUserKyc({
          userId: rejectModal.userId,
          payload: { status: 'rejected', rejectionReason: rejectReason.trim() },
        })
      ).unwrap();
      toast.warning('Promoter PAN and Bank KYC rejected.');
      setRejectModal(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      toast.error(err?.message || 'Failed to reject KYC');
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Tax & PAN Verification</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Approve Promoter PAN
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Audit promoter Permanent Account Numbers (PAN) and tax identifications before releasing outward commission wires.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/promoters"
            className="text-xs font-semibold text-[#0A1128] hover:underline self-start sm:self-auto inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to All Promoters</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by promoter name or PAN number..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* PAN Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Promoter</th>
                <th className="py-3 px-4">Permanent Account Number (PAN)</th>
                <th className="py-3 px-4">Bank Details</th>
                <th className="py-3 px-4">Submitted Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p className="font-semibold text-slate-600">No PAN / KYC submissions found</p>
                    <p className="text-[11px] text-slate-400 mt-1">Pending user KYC requests will appear here for audit.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{p.promoterName}</p>
                      {p.email && <p className="text-[11px] text-slate-400">{p.email}</p>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {p.panNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.bankName ? (
                        <div>
                          <p className="font-semibold text-slate-800">{p.bankName}</p>
                          <p className="text-[11px] text-slate-400 font-mono">A/C: {p.accountNumber ? `••••${p.accountNumber.slice(-4)}` : 'N/A'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">IFSC: {p.ifscCode}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not provided</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.submittedDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectPan(p)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors cursor-pointer"
                          title="Audit PAN & Bank Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {p.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => handleApprove(p)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Approve PAN"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {p.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectModal(p);
                              setRejectReason('');
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Reject PAN"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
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

      {/* Inspect Document Modal */}
      {inspectPan && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3 shrink-0 bg-white">
              <h3 className="font-bold text-slate-900 text-sm">Audit PAN & Bank Dossier</h3>
              <button
                type="button"
                onClick={() => setInspectPan(null)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs overflow-y-auto flex-1 font-sans">
              <div className="p-3 bg-stone-50 rounded-xl space-y-1.5 border border-stone-200/60">
                <div className="flex justify-between">
                  <span className="text-slate-400">Promoter / User:</span>
                  <span className="font-bold text-slate-800">{inspectPan.promoterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">PAN Number:</span>
                  <span className="font-mono font-bold text-slate-800">{inspectPan.panNumber}</span>
                </div>
                {inspectPan.bankName && (
                  <>
                    <div className="flex justify-between border-t border-stone-200/50 pt-1.5">
                      <span className="text-slate-400">Bank Name:</span>
                      <span className="font-semibold text-slate-800">{inspectPan.bankName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Account Holder:</span>
                      <span className="font-semibold text-slate-800">{inspectPan.accountHolderName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Account Number:</span>
                      <span className="font-mono font-semibold text-slate-800">{inspectPan.accountNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">IFSC Code:</span>
                      <span className="font-mono font-semibold text-slate-800">{inspectPan.ifscCode}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between border-t border-stone-200/50 pt-1.5">
                  <span className="text-slate-400">Current Status:</span>
                  <span className="font-bold text-slate-800">{inspectPan.status}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 flex justify-end shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setInspectPan(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white cursor-pointer shadow-xs transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Reject Modal */}
      {rejectModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center gap-3 p-5 pb-3 border-b border-stone-100 shrink-0 bg-white">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Reject PAN Submission</h4>
                <p className="text-xs text-slate-500">
                  Provide reason for rejecting {rejectModal.promoterName}.
                </p>
              </div>
            </div>

            <div className="p-5 space-y-2 text-xs overflow-y-auto flex-1 font-sans">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (e.g. invalid document, name mismatch)..."
                rows={3}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white text-xs outline-none"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-stone-100 flex justify-end gap-2 shrink-0 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Reject PAN
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ApprovePromoterPAN;
