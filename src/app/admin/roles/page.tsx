"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, ShieldCheck, UserCheck } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Avatar,
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  Input,
  Modal,
  PillTabs,
  Select,
  StatusBadge,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { formatDateTime } from "@/lib/utils";
import type { ModuleKey, PermissionSet, Role } from "@/types";

const MODULES: { key: ModuleKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "customers", label: "Customers" },
  { key: "services", label: "Services & Packages" },
  { key: "appointments", label: "Appointments" },
  { key: "memberships", label: "Memberships" },
  { key: "billing", label: "Billing & Payments" },
  { key: "staff", label: "Staff & Therapists" },
  { key: "notifications", label: "Notifications" },
  { key: "expenses", label: "Expenses" },
  { key: "reports", label: "Reports" },
  { key: "roles", label: "Roles & Access" },
  { key: "settings", label: "System Settings" },
];

const ACTIONS: (keyof PermissionSet)[] = ["view", "create", "edit", "delete", "export"];

export default function RolesPage() {
  const {
    state,
    activeUser,
    can,
    setActiveUser,
    addRole,
    updateRole,
    deleteRole,
    addUser,
    updateUser,
    deleteUser,
  } = useSpa();

  const [tab, setTab] = useState<"roles" | "users">("roles");
  const [selectedRoleId, setSelectedRoleId] = useState(state.roles[0]?.id ?? "");

  // New Role modal
  const [roleModal, setRoleModal] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleDesc, setRoleDesc] = useState("");

  // New User modal
  const [userModal, setUserModal] = useState(false);
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPhone, setUPhone] = useState("");
  const [uRoleId, setURoleId] = useState(state.roles[1]?.id ?? state.roles[0]?.id ?? "");

  const [deleteTarget, setDeleteTarget] = useState<{ type: "role" | "user"; id: string; label: string } | null>(null);

  if (!can("roles", "view")) return <AccessDenied moduleName="User Roles & Access Control" />;

  const selectedRole: Role | undefined = state.roles.find((r) => r.id === selectedRoleId) ?? state.roles[0];

  const togglePerm = (moduleKey: ModuleKey, action: keyof PermissionSet) => {
    if (!selectedRole || !can("roles", "edit")) return;
    const current = selectedRole.permissions[moduleKey]?.[action] ?? false;
    updateRole(selectedRole.id, {
      permissions: {
        ...selectedRole.permissions,
        [moduleKey]: {
          ...selectedRole.permissions[moduleKey],
          [action]: !current,
        },
      },
    });
    toast.success(`Updated ${selectedRole.name} → ${moduleKey}.${action}`);
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    const basePerms = {} as Record<ModuleKey, PermissionSet>;
    MODULES.forEach((m) => {
      basePerms[m.key] = { view: true, create: false, edit: false, delete: false, export: false };
    });
    addRole({
      name: roleName.trim(),
      slug: roleName.trim().toLowerCase().replace(/\s+/g, "-"),
      description: roleDesc.trim(),
      permissions: basePerms,
    });
    toast.success(`Created role "${roleName}"`);
    setRoleModal(false);
    setRoleName("");
    setRoleDesc("");
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    addUser({
      name: uName.trim(),
      email: uEmail.trim(),
      phone: uPhone.trim(),
      roleId: uRoleId,
      avatar: "",
      status: "Active",
    });
    toast.success(`Created user "${uName}"`);
    setUserModal(false);
    setUName("");
    setUEmail("");
    setUPhone("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "roles", label: "Roles & Permission Matrix", count: state.roles.length },
            { value: "users", label: "User Accounts", count: state.users.length },
          ]}
        />
        <div className="flex gap-2.5">
          {tab === "roles" && (
            <Button onClick={() => setRoleModal(true)}>
              <Plus className="w-4 h-4" /> New Custom Role
            </Button>
          )}
          {tab === "users" && (
            <Button onClick={() => setUserModal(true)}>
              <Plus className="w-4 h-4" /> Add User
            </Button>
          )}
        </div>
      </div>

      {/* ROLES MATRIX */}
      {tab === "roles" && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
          <div className="space-y-3">
            {state.roles.map((r) => {
              const active = r.id === selectedRole?.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedRoleId(r.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                    active ? "bg-[#fdf4e8] border-[#c88a38]" : "bg-white border-[#ede9e2] hover:border-[#dfd6c8]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#171412] flex items-center gap-2">
                      <ShieldCheck className={`w-4 h-4 ${active ? "text-[#c88a38]" : "text-[#9a9086]"}`} />
                      {r.name}
                    </span>
                    {!r.isSystem && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: "role", id: r.id, label: r.name });
                        }}
                        className="text-[#d4556b] hover:bg-[#fdecee] p-1 rounded-full"
                      >
                        <Trash2 className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6f665d] mt-1">{r.description}</p>
                </button>
              );
            })}
          </div>

          <Card className="xl:col-span-3 p-5 lg:p-6 overflow-x-auto">
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#171412]">{selectedRole?.name} — Module Permissions</h3>
              <p className="text-xs text-[#6f665d]">
                Toggle permissions live. Switching your active role in the top-right profile menu immediately enforces these rules!
              </p>
            </div>
            <table className="w-full min-w-[600px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3 px-4 rounded-l-xl">Module</th>
                  {ACTIONS.map((a, i) => (
                    <th key={a} className={`py-3 px-4 text-center capitalize ${i === ACTIONS.length - 1 ? "rounded-r-xl" : ""}`}>
                      {a}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-xs">
                {MODULES.map((mod) => (
                  <tr key={mod.key} className="hover:bg-[#faf8f4]">
                    <td className="py-3.5 px-4 font-semibold text-[#171412]">{mod.label}</td>
                    {ACTIONS.map((action) => {
                      const allowed = selectedRole?.permissions[mod.key]?.[action] ?? false;
                      return (
                        <td key={action} className="py-3.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={allowed}
                            onChange={() => togglePerm(mod.key, action)}
                            className="w-4 h-4 accent-[#16110d] cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* USERS */}
      {tab === "users" && (
        <Card className="p-5 lg:p-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3.5 px-4 rounded-l-xl">User</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Assigned Role</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-xs">
              {state.users.map((u) => {
                const isActiveSession = u.id === activeUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-[#faf8f4]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={u.avatar} name={u.name} size="md" online={u.status === "Active"} />
                        <div>
                          <div className="font-bold text-[#171412] flex items-center gap-1.5">
                            {u.name}
                            {isActiveSession && <span className="px-1.5 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28] text-[9px]">You</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div>{u.email}</div>
                      <div className="text-[#9a9086]">{u.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.roleId}
                        onChange={(e) => { updateUser(u.id, { roleId: e.target.value }); toast.success("Role updated"); }}
                        className="bg-white border border-[#e6e0d6] rounded-full px-3 py-1 text-xs font-medium"
                      >
                        {state.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-[#6f665d]">{formatDateTime(u.lastLogin)}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={u.status} /></td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!isActiveSession && (
                          <Button size="sm" variant="gold" onClick={() => setActiveUser(u.id)}>
                            <UserCheck className="w-3.5 h-3.5" /> Test As
                          </Button>
                        )}
                        {!isActiveSession && (
                          <CircleAction tone="rose" title="Delete User" onClick={() => setDeleteTarget({ type: "user", id: u.id, label: u.name })}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </CircleAction>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add Role Modal */}
      <Modal open={roleModal} onClose={() => setRoleModal(false)} title="Create Custom Role" maxWidth="max-w-md">
        <form onSubmit={handleAddRole} className="space-y-4">
          <Input label="Role Name *" value={roleName} onChange={(e) => setRoleName(e.target.value)} required placeholder="e.g. Floor Supervisor" />
          <Input label="Description" value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} required />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setRoleModal(false)}>Cancel</Button>
            <Button type="submit">Create Role</Button>
          </div>
        </form>
      </Modal>

      {/* Add User Modal */}
      <Modal open={userModal} onClose={() => setUserModal(false)} title="Add Panel User" maxWidth="max-w-md">
        <form onSubmit={handleAddUser} className="space-y-4">
          <Input label="Full Name *" value={uName} onChange={(e) => setUName(e.target.value)} required />
          <Input label="Email *" type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} required />
          <Input label="Phone *" value={uPhone} onChange={(e) => setUPhone(e.target.value)} required />
          <Select label="Role" value={uRoleId} onChange={(e) => setURoleId(e.target.value)}>
            {state.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setUserModal(false)}>Cancel</Button>
            <Button type="submit">Create User</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type}`}
        message={`Permanently delete "${deleteTarget?.label}"?`}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "role") deleteRole(deleteTarget.id);
          if (deleteTarget.type === "user") deleteUser(deleteTarget.id);
          toast.success("Deleted");
        }}
      />
    </div>
  );
}
