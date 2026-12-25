import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { PANEL_CONFIGS } from '../types/auth';
import { useAuth } from '../store/authStore';

export const AccessRestricted: React.FC = () => {
  const { session, logout } = useAuth();
  const cfg = session ? PANEL_CONFIGS[session.role] : null;

  return (
    <div className="v-card max-w-lg mx-auto my-12 p-8 text-center">
      <div className="w-12 h-12 rounded-xl bg-warn-soft text-warn flex items-center justify-center mx-auto mb-4">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h2 className="text-[18px] font-semibold text-ink">Access Restricted</h2>
      <p className="text-[13.5px] text-muted mt-2 leading-relaxed">
        Your current session (<strong className="text-ink">{cfg?.shortLabel}</strong>) does not have
        permission to view this module.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
        <Link to="/" className="v-btn-primary">
          Go to Dashboard
        </Link>
        <button onClick={logout} className="v-btn-secondary">
          Switch Panel Login
        </button>
      </div>
    </div>
  );
};
