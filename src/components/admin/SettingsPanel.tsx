import React, { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, Loader2, LogOut, Save, ShieldCheck } from 'lucide-react';
import type { SiteContentConfig } from '../../types';
import { adminFetch } from '../../utils/adminApi';

interface SettingsPanelProps {
  siteContent: SiteContentConfig;
  adminEmail: string;
  envConfigured: boolean;
  onUpdated: (next: SiteContentConfig) => void;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onCatalogChange: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  siteContent,
  adminEmail,
  envConfigured,
  onUpdated,
  onNotify,
  onCatalogChange,
}) => {
  const [settings, setSettings] = useState(siteContent.storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [activeSessions, setActiveSessions] = useState<number>(1);
  const [revoking, setRevoking] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    setSettings(siteContent.storeSettings);
  }, [siteContent.storeSettings]);

  useEffect(() => {
    adminFetch<{ activeCount: number }>('/sessions')
      .then((res) => setActiveSessions(res.activeCount || 1))
      .catch(() => {});
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminFetch<{ siteContent: SiteContentConfig }>('/content/storeSettings', {
        method: 'PUT',
        body: JSON.stringify({
          currency: settings.currency.trim() || 'PKR',
          shippingFee: Math.max(0, Number(settings.shippingFee) || 0),
          freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold) || 0),
          lowStockDefaultThreshold: Math.max(0, Math.round(Number(settings.lowStockDefaultThreshold) || 5)),
          maintenanceMode: Boolean(settings.maintenanceMode),
        }),
      });
      onUpdated(res.siteContent);
      onCatalogChange();
      onNotify('success', 'Store settings updated and applied to checkout.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRevokeOthers = async () => {
    setRevoking(true);
    try {
      const res = await adminFetch<{ revoked: number; activeCount: number }>(
        '/sessions/revoke-others',
        { method: 'POST' }
      );
      setActiveSessions(res.activeCount || 1);
      onNotify('success', `Signed out ${res.revoked} other active session(s).`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to revoke sessions.');
    } finally {
      setRevoking(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onNotify('error', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify('error', 'New passwords do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      await adminFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', 'Admin password updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#161214]">Settings &amp; Security</h2>
          <p className="text-xs text-[#524B4E] mt-0.5">
            Configure store shipping rules, low-stock alerts, and administrator session security.
          </p>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#D4CFC7] bg-white px-4 py-2 text-xs font-semibold text-[#161214] hover:border-[#7A233E] shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Live Store
        </a>
      </div>

      {/* Store Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#D4CFC7] rounded-2xl p-5 sm:p-6 space-y-4 text-xs"
      >
        <h3 className="font-display text-lg font-semibold text-[#161214]">Storefront Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="font-semibold text-[#161214] block">Currency</label>
            <input
              value={settings.currency}
              onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-[#161214] block">Standard Shipping Fee</label>
            <input
              type="number"
              min="0"
              value={settings.shippingFee}
              onChange={(e) => setSettings({ ...settings, shippingFee: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-[#161214] block">Free Shipping Threshold</label>
            <input
              type="number"
              min="0"
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-[#161214] block">Default Low-Stock Alert</label>
            <input
              type="number"
              min="0"
              value={settings.lowStockDefaultThreshold}
              onChange={(e) =>
                setSettings({ ...settings, lowStockDefaultThreshold: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 tabular-nums"
            />
          </div>
        </div>
        <div className="flex justify-end pt-3 border-t border-[#EAE7E0]">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-full bg-[#161214] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#7A233E] cursor-pointer"
          >
            {savingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Store Settings
          </button>
        </div>
      </form>

      {/* Admin Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#D4CFC7] rounded-2xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#7A233E]" />
            <h3 className="font-display text-lg font-semibold text-[#161214]">Session &amp; Auth Status</h3>
          </div>
          <div className="space-y-2.5 text-[#524B4E]">
            <div className="flex items-center justify-between py-2 border-b border-[#EAE7E0]">
              <span>Signed in as</span>
              <span className="font-semibold text-[#161214]">{adminEmail}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#EAE7E0]">
              <span>Credential source</span>
              <span className="font-semibold text-[#7A233E]">
                {envConfigured ? 'Environment (.env Secrets)' : 'Initial Setup (Database)'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#EAE7E0]">
              <span>Active admin sessions</span>
              <span className="font-semibold text-[#161214] tabular-nums">{activeSessions}</span>
            </div>
          </div>
          <button
            type="button"
            disabled={revoking}
            onClick={handleRevokeOthers}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-4 py-2 font-semibold text-[#161214] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
          >
            {revoking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
            Sign out other devices
          </button>
        </div>

        <div className="bg-white border border-[#D4CFC7] rounded-2xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#7A233E]" />
            <h3 className="font-display text-lg font-semibold text-[#161214]">Change Password</h3>
          </div>
          {envConfigured ? (
            <p className="text-[#524B4E] leading-relaxed bg-[#FAF7F2] border border-[#EAE7E0] rounded-xl p-4">
              Your administrator credentials are managed via <code className="font-mono font-semibold text-[#161214]">ADMIN_EMAIL</code> and{' '}
              <code className="font-mono font-semibold text-[#161214]">ADMIN_PASSWORD_HASH</code> in environment secrets. Update those values to rotate your password.
            </p>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-2 rounded-full bg-[#161214] text-white px-5 py-2 font-semibold hover:bg-[#7A233E] cursor-pointer"
              >
                {changingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
