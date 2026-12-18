"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Copy, KeyRound, Loader2, Shield, UserPlus } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export default function AdminSettingsPage() {
  const [admins, setAdmins] = useState<AdminUserRow[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminRole, setNewAdminRole] = useState("ADMIN");
  const [createMsg, setCreateMsg] = useState<string | null>(null);
  const [createErr, setCreateErr] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function loadAdmins() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setAdmins(data.admins || []);
        setCurrentAdminId(data.currentAdminId || "");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwErr(data.error || "Failed to update password.");
      return;
    }
    setPwMsg("Password updated successfully.");
    setCurrentPassword("");
    setNewPassword("");
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setCreateMsg(null);
    setCreateErr(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newAdminName,
        email: newAdminEmail,
        password: newAdminPassword,
        role: newAdminRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCreateErr(data.error || "Failed to create admin.");
      return;
    }
    setCreateMsg(`Added admin account ${data.admin.email}.`);
    setNewAdminName("");
    setNewAdminEmail("");
    setNewAdminPassword("");
    await loadAdmins();
  }

  const currentAdmin = admins.find((a) => a.id === currentAdminId);

  return (
    <AdminShell
      title="Portal Settings & Admin Accounts"
      subtitle="Share the common public link, manage your password, and administer team accounts"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Shareable Public Link */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-sm font-bold text-emerald-950">
            Common Public Gram Panchayat Form Link
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Share this single link with all 100+ Gram Panchayats. Each submission receives a unique ID and Resume Code automatically.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-950">
              {typeof window !== "undefined" ? window.location.origin : "https://your-domain.vercel.app"}/
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedLink ? "Copied!" : "Copy Public Link"}
            </button>
          </div>
        </div>

        {/* Change Own Password */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <KeyRound className="h-4 w-4 text-emerald-700" />
            Change Your Password
          </h2>
          {pwErr && (
            <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-800">{pwErr}</p>
          )}
          {pwMsg && (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {pwMsg}
            </p>
          )}
          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Create Admin (Super Admin Only) */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <UserPlus className="h-4 w-4 text-emerald-700" />
            Add New Admin Account
          </h2>
          {currentAdmin && currentAdmin.role !== "SUPER_ADMIN" ? (
            <p className="mt-3 text-xs text-slate-500">
              Only Super Admin accounts can create new admin users.
            </p>
          ) : (
            <form onSubmit={handleCreateAdmin} className="mt-4 space-y-3">
              {createErr && (
                <p className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-800">{createErr}</p>
              )}
              {createMsg && (
                <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">
                  {createMsg}
                </p>
              )}
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Initial Password"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="REVIEWER">REVIEWER</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Create Admin User
              </button>
            </form>
          )}
        </div>

        {/* Admin Directory */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <Shield className="h-4 w-4 text-emerald-700" />
            Authorized Admin Users
          </h2>
          {loading ? (
            <Loader2 className="mt-4 h-5 w-5 animate-spin text-emerald-700" />
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-emerald-50 text-emerald-900">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admins.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {a.name} {a.id === currentAdminId && "(You)"}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{a.email}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                          {a.role}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-500">
                        {new Date(a.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
