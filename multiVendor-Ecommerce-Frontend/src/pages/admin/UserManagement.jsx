// src/pages/admin/UserManagement.jsx
import React, { useState } from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import TableComponent from '../../components/global/TableComponent';
import { USER_ROLES } from '../../utils/constants';
import { Users } from 'lucide-react';

const USERS_LIST = [
  { id: 'usr-001', name: 'Lord Sterling', email: 'sterling@mayfair.co.uk', role: USER_ROLES.CUSTOMER, status: 'VERIFIED' },
  { id: 'usr-002', name: 'Maison Laurent', email: 'director@laurent-geneva.ch', role: USER_ROLES.VENDOR, status: 'VERIFIED' },
  { id: 'usr-003', name: 'Alexander Vance', email: 'vance@affiliates.com', role: USER_ROLES.PROMOTER, status: 'ACTIVE' },
  { id: 'usr-004', name: 'Éléonore de Montmirail', email: 'eleonore@creators.fr', role: USER_ROLES.INFLUENCER, status: 'VERIFIED' },
  { id: 'usr-005', name: 'Executive Master', email: 'admin@vendora.com', role: USER_ROLES.ADMIN, status: 'SUPER' },
];

export const UserManagement = () => {
  const [filterRole, setFilterRole] = useState('ALL');

  const filteredUsers = filterRole === 'ALL'
    ? USERS_LIST
    : USERS_LIST.filter((u) => u.role === filterRole);

  return (
    <div className="max-w-7xl mx-auto space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-stone-900 text-stone-100">
              <Users className="w-3 h-3 text-amber-400" />
              Role & Identity Governance
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">
            Global User & Role Registry
          </h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Manage permissions, KYC classifications, and identity status across all platform roles.
          </p>
        </div>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-3 py-2 text-xs border border-stone-200 rounded-xl bg-white font-semibold text-slate-800 shadow-xs"
        >
          <option value="ALL">All Roles</option>
          <option value={USER_ROLES.CUSTOMER}>Customers</option>
          <option value={USER_ROLES.VENDOR}>Vendors</option>
          <option value={USER_ROLES.PROMOTER}>Promoters</option>
          <option value={USER_ROLES.INFLUENCER}>Influencers</option>
          <option value={USER_ROLES.ADMIN}>Admins</option>
        </select>
      </div>

      <TableComponent variant="admin" minWidth="650px">
        <thead className="bg-[#FAF9F7] border-b border-stone-200/80 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
          <tr>
            <th className="p-4">User ID</th>
            <th className="p-4">Name & Entity</th>
            <th className="p-4">Email Address</th>
            <th className="p-4">Assigned Role</th>
            <th className="p-4">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {filteredUsers.map((u) => (
            <tr key={u.id} className="hover:bg-stone-50/70 transition-colors">
              <td className="p-4 font-mono font-bold text-slate-900">{u.id}</td>
              <td className="p-4 font-bold text-slate-900">{u.name}</td>
              <td className="p-4 text-slate-500">{u.email}</td>
              <td className="p-4">
                <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-stone-100 text-slate-800 border border-stone-200">
                  {u.role}
                </span>
              </td>
              <td className="p-4">
                <Badge variant="success">{u.status}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </TableComponent>
    </div>
  );
};

export default UserManagement;
