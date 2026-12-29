// src/pages/admin/VendorApprovals.jsx
import React from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { approveVendorLocally } from '../../redux/admin/adminSlice';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { CheckCircle, XCircle, FileText, Store } from 'lucide-react';

export const VendorApprovals = () => {
  const dispatch = useAppDispatch();
  const applications = useAppSelector((state) => state.admin.vendorApplications);

  const handleApprove = (id) => {
    dispatch(approveVendorLocally(id));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Store className="w-3 h-3 text-amber-400" />
              Compliance & KYB Audits
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Vendor Approvals & Compliance Audits
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Review legal incorporation, trademark ownership, authenticity certificates, and smart escrow covenants.
          </p>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200/90 shadow-xs space-y-2">
          <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="font-sans font-bold text-lg text-slate-900">No pending vendor applications.</p>
          <p className="text-xs font-sans text-slate-500 mt-1">All vendor audits are currently fully verified and active.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-stone-300 transition-all"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-slate-700 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                    {app.id}
                  </span>
                  <Badge variant="warning">{app.status}</Badge>
                </div>
                <h3 className="font-sans font-bold text-slate-900 text-base sm:text-lg mt-1">
                  {app.vendorName}
                </h3>
                <p className="text-xs font-sans text-slate-500">Category: {app.category}</p>
                <div className="flex items-center gap-2 text-[11px] font-sans text-slate-500 mt-2">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  <span>Audit Status: {app.documentStatus}</span>
                  <span>•</span>
                  <span>Escrow Agreement: Signed</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  className="px-3.5 py-2 rounded-xl text-xs font-sans font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors flex items-center gap-1 active:scale-95 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleApprove(app.id)}
                  className="px-4 py-2 rounded-xl text-xs font-sans font-bold text-white bg-slate-900 hover:bg-black transition-all active:scale-95 flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Approve Vendor
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VendorApprovals;
