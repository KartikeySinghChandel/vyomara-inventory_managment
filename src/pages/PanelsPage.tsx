import React, { useState } from 'react';
import {
  CheckSquare,
  Edit2,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { ALL_MODULES, PanelDefinition } from '../types/auth';
import { useAuth } from '../store/authStore';
import { Modal } from '../components/Modal';

export const PanelsPage: React.FC = () => {
  const {
    panels,
    accounts,
    session,
    createPanel,
    updatePanel,
    deletePanel,
    createUserAccount,
    updateUserAccount,
    deleteUserAccount,
  } = useAuth();

  const [tab, setTab] = useState<'panels' | 'users'>('panels');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Create / Edit Panel Modal
  const [panelModal, setPanelModal] = useState(false);
  const [editingPanel, setEditingPanel] = useState<PanelDefinition | null>(null);
  const [pName, setPName] = useState('');
  const [pShort, setPShort] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pRoutes, setPRoutes] = useState<string[]>(['/']);
  const [pEmail, setPEmail] = useState('');
  const [pPass, setPPass] = useState('');
  const [pUserName, setPUserName] = useState('');
  const [modalErr, setModalErr] = useState('');

  // Create User Modal
  const [userModal, setUserModal] = useState(false);
  const [uPanelId, setUPanelId] = useState(panels[1]?.id || panels[0]?.id || '');
  const [uName, setUName] = useState('');
  const [uDesig, setUDesig] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPass, setUPass] = useState('');
  const [userErr, setUserErr] = useState('');

  const flash = (message: string, isError = false) => {
    if (isError) {
      setErr(message);
      setMsg('');
    } else {
      setMsg(message);
      setErr('');
    }
    setTimeout(() => {
      setMsg('');
      setErr('');
    }, 3500);
  };

  const openCreatePanel = () => {
    setEditingPanel(null);
    setPName('');
    setPShort('');
    setPDesc('');
    setPRoutes(['/', '/items']);
    setPEmail('');
    setPPass('');
    setPUserName('');
    setModalErr('');
    setPanelModal(true);
  };

  const openEditPanel = (panel: PanelDefinition) => {
    setEditingPanel(panel);
    setPName(panel.name);
    setPShort(panel.shortName);
    setPDesc(panel.description);
    setPRoutes([...panel.allowedRoutes]);
    setPEmail('');
    setPPass('');
    setPUserName('');
    setModalErr('');
    setPanelModal(true);
  };

  const toggleRoute = (route: string) => {
    setPRoutes((prev) =>
      prev.includes(route) ? prev.filter((r) => r !== route) : [...prev, route]
    );
  };

  const handleSavePanel = (e: React.FormEvent) => {
    e.preventDefault();
    setModalErr('');
    if (editingPanel) {
      const res = updatePanel(editingPanel.id, {
        name: pName.trim(),
        shortName: pShort.trim() || editingPanel.shortName,
        description: pDesc.trim(),
        allowedRoutes: pRoutes,
      });
      if (!res.ok) {
        setModalErr(res.error || 'Update failed.');
        return;
      }
      setPanelModal(false);
      flash(`Updated permissions for "${pName.trim()}".`);
    } else {
      const res = createPanel({
        name: pName,
        shortName: pShort,
        description: pDesc,
        allowedRoutes: pRoutes,
        accountEmail: pEmail,
        accountPassword: pPass,
        accountDisplayName: pUserName,
      });
      if (!res.ok) {
        setModalErr(res.error || 'Could not create panel.');
        return;
      }
      setPanelModal(false);
      flash(`Created new panel "${pName.trim()}" successfully.`);
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserErr('');
    const res = createUserAccount({
      panelId: uPanelId,
      displayName: uName,
      designation: uDesig,
      email: uEmail,
      password: uPass,
    });
    if (!res.ok) {
      setUserErr(res.error || 'Could not create account.');
      return;
    }
    setUserModal(false);
    setUName('');
    setUDesig('');
    setUEmail('');
    setUPass('');
    flash('Account created and assigned to panel.');
  };

  const groupedModules = Array.from(new Set(ALL_MODULES.map((m) => m.group)));

  return (
    <div className="space-y-4">
      {msg && (
        <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[13px] font-medium px-4 py-2.5">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg bg-danger-soft border border-danger/25 text-danger text-[13px] font-medium px-4 py-2.5">
          {err}
        </div>
      )}

      {/* Toolbar */}
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-well p-1">
          <button
            onClick={() => setTab('panels')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition ${
              tab === 'panels' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Panels & Permissions ({panels.length})
          </button>
          <button
            onClick={() => setTab('users')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition ${
              tab === 'users' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> User Accounts ({accounts.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'users' ? (
            <button
              onClick={() => {
                setUPanelId(panels[1]?.id || panels[0]?.id || '');
                setUserErr('');
                setUserModal(true);
              }}
              className="v-btn-primary"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add User Account
            </button>
          ) : (
            <button onClick={openCreatePanel} className="v-btn-primary">
              <Plus className="w-3.5 h-3.5" /> Create Panel
            </button>
          )}
        </div>
      </div>

      {/* PANELS GRID */}
      {tab === 'panels' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {panels.map((panel) => {
            const linkedCount = accounts.filter((a) => a.panelId === panel.id).length;
            return (
              <div key={panel.id} className="v-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${panel.accentBg} ${panel.accentText}`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[14.5px] font-semibold text-ink truncate">
                          {panel.name}
                        </h3>
                        {panel.isAdmin && <span className="v-badge-accent">Master</span>}
                      </div>
                      <p className="text-[12px] text-muted truncate">{panel.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!panel.isAdmin && (
                      <button
                        onClick={() => openEditPanel(panel)}
                        title="Edit panel & permissions"
                        className="p-1.5 rounded-lg text-ink-soft hover:bg-well"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!panel.isAdmin && (
                      <button
                        onClick={() => {
                          if (!confirm(`Delete panel "${panel.name}"?`)) return;
                          const res = deletePanel(panel.id);
                          if (!res.ok) flash(res.error || 'Could not delete.', true);
                          else flash(`Deleted panel "${panel.name}".`);
                        }}
                        title="Delete panel"
                        className="p-1.5 rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {panel.allowedRoutes.map((route) => {
                    const mod = ALL_MODULES.find((m) => m.path === route);
                    return (
                      <span
                        key={route}
                        className="text-[11px] font-medium text-ink-soft bg-paper border border-line rounded-md px-2 py-0.5"
                      >
                        {mod?.label || route}
                      </span>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-between text-[12px] text-muted">
                  <span>{linkedCount} account(s) assigned</span>
                  {panel.isAdmin ? (
                    <span className="text-accent font-medium">All Modules Unlocked</span>
                  ) : (
                    <button
                      onClick={() => openEditPanel(panel)}
                      className="text-accent font-medium hover:underline"
                    >
                      Manage Access →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* USER ACCOUNTS TABLE */
        <div className="v-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">User</th>
                  <th className="v-th">Login Email</th>
                  <th className="v-th">Assigned Panel</th>
                  <th className="v-th">Source</th>
                  <th className="v-th">Status</th>
                  <th className="v-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => {
                  const isSelf = session?.accountId === acc.id;
                  return (
                    <tr key={acc.id} className="hover:bg-paper/60">
                      <td className="v-td">
                        <div className="font-medium text-ink">{acc.displayName}</div>
                        <div className="text-[11.5px] text-muted">{acc.designation}</div>
                      </td>
                      <td className="v-td font-mono text-[12.5px] text-ink-soft">{acc.email}</td>
                      <td className="v-td">
                        <select
                          value={acc.panelId}
                          disabled={isSelf}
                          onChange={(e) => {
                            updateUserAccount(acc.id, { panelId: e.target.value });
                            flash(`Updated panel assignment for ${acc.email}.`);
                          }}
                          className="v-input py-1 text-[12px] w-auto min-w-[190px]"
                        >
                          {panels.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="v-td">
                        <span className="v-badge-neutral capitalize">{acc.authProvider}</span>
                      </td>
                      <td className="v-td">
                        <button
                          disabled={isSelf}
                          onClick={() => {
                            updateUserAccount(acc.id, { isActive: !acc.isActive });
                            flash(
                              `${acc.email} ${acc.isActive ? 'deactivated' : 'activated'}.`
                            );
                          }}
                          className={acc.isActive ? 'v-badge-ok cursor-pointer' : 'v-badge-danger cursor-pointer'}
                        >
                          {acc.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="v-td text-right">
                        {!isSelf && (
                          <button
                            onClick={() => {
                              if (!confirm(`Delete account "${acc.email}"?`)) return;
                              const res = deleteUserAccount(acc.id);
                              if (!res.ok) flash(res.error || 'Could not delete.', true);
                              else flash(`Deleted ${acc.email}.`);
                            }}
                            className="p-1.5 rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE / EDIT PANEL MODAL */}
      <Modal
        open={panelModal}
        onClose={() => setPanelModal(false)}
        title={editingPanel ? `Edit Panel — ${editingPanel.name}` : 'Create New Panel'}
        subtitle="Choose exactly which modules this panel can access"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSavePanel} className="space-y-4">
          {modalErr && (
            <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
              {modalErr}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="v-label">Panel Name *</label>
              <input
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="e.g., Accountant Panel"
                className="v-input"
              />
            </div>
            <div>
              <label className="v-label">Short Badge Name</label>
              <input
                value={pShort}
                onChange={(e) => setPShort(e.target.value)}
                placeholder="e.g., Accounts"
                className="v-input"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="v-label">Description</label>
              <input
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="What is this panel responsible for?"
                className="v-input"
              />
            </div>
          </div>

          {/* Module Permission Checkboxes */}
          <div className="border border-line rounded-xl p-4 bg-paper/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-ink">
                Module Access Permissions ({pRoutes.length} selected)
              </span>
              <div className="flex items-center gap-3 text-[11.5px]">
                <button
                  type="button"
                  onClick={() =>
                    setPRoutes(ALL_MODULES.filter((m) => m.path !== '/panels').map((m) => m.path))
                  }
                  className="text-accent font-medium hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setPRoutes(['/'])}
                  className="text-muted hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>

            {groupedModules.map((group) => (
              <div key={group}>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                  {group}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_MODULES.filter((m) => m.group === group && m.path !== '/panels').map((mod) => {
                    const checked = pRoutes.includes(mod.path);
                    return (
                      <button
                        key={mod.path}
                        type="button"
                        onClick={() => toggleRoute(mod.path)}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-left transition ${
                          checked
                            ? 'bg-accent-soft/60 border-accent/40 text-ink'
                            : 'bg-surface border-line text-muted hover:border-line-strong'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-muted shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-ink leading-tight">
                            {mod.label}
                          </div>
                          <div className="text-[11px] text-muted truncate mt-0.5">
                            {mod.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Optional initial login account when creating a new panel */}
          {!editingPanel && (
            <div className="border border-line rounded-xl p-4 space-y-3">
              <div className="text-[12.5px] font-semibold text-ink">
                Create Login Account for This Panel{' '}
                <span className="text-muted font-normal">(optional — can also add later)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="v-label">Display Name</label>
                  <input
                    value={pUserName}
                    onChange={(e) => setPUserName(e.target.value)}
                    placeholder="e.g., Rahul Verma"
                    className="v-input"
                  />
                </div>
                <div>
                  <label className="v-label">Login Email</label>
                  <input
                    type="email"
                    value={pEmail}
                    onChange={(e) => setPEmail(e.target.value)}
                    placeholder="accounts@vyomaraerp.online"
                    className="v-input"
                  />
                </div>
                <div>
                  <label className="v-label">Password</label>
                  <input
                    type="text"
                    value={pPass}
                    onChange={(e) => setPPass(e.target.value)}
                    placeholder="Min 6 chars"
                    className="v-input font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setPanelModal(false)} className="v-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="v-btn-primary">
              {editingPanel ? 'Save Permissions' : 'Create Panel'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD USER ACCOUNT MODAL */}
      <Modal
        open={userModal}
        onClose={() => setUserModal(false)}
        title="Add User Account"
        subtitle="Assign a user directly to any panel"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          {userErr && (
            <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
              {userErr}
            </div>
          )}
          <div>
            <label className="v-label">Assign Panel *</label>
            <select
              value={uPanelId}
              onChange={(e) => setUPanelId(e.target.value)}
              className="v-input"
            >
              {panels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="v-label">Full Name *</label>
            <input required value={uName} onChange={(e) => setUName(e.target.value)} className="v-input" />
          </div>
          <div>
            <label className="v-label">Designation</label>
            <input value={uDesig} onChange={(e) => setUDesig(e.target.value)} placeholder="e.g., Senior Accountant" className="v-input" />
          </div>
          <div>
            <label className="v-label">Login Email / Gmail *</label>
            <input type="email" required value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="v-input" />
          </div>
          <div>
            <label className="v-label">Password *</label>
            <input type="text" required minLength={6} value={uPass} onChange={(e) => setUPass(e.target.value)} placeholder="Min 6 characters" className="v-input font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setUserModal(false)} className="v-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="v-btn-primary">
              Create Account
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
