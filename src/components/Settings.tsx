import { User, Bell, Globe, Moon, ChevronRight, LogOut } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { updateUser, uploadAvatar } from '../api';
import type { User as AppUser } from '../types';
import { UserAvatar } from '../user';

export function Settings({
  toggleDarkMode,
  darkMode,
  onSignOut,
  user,
  onUserChange,
}: {
  toggleDarkMode: () => void;
  darkMode: boolean;
  onSignOut: () => void;
  user: AppUser;
  onUserChange: (user: AppUser) => void;
}) {
  const [activeTab, setActiveTab] = useState('profile');
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [currency, setCurrency] = useState(user.settings?.currency || 'INR');
  const [notifications, setNotifications] = useState(user.settings?.notifications !== false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setAvatarUrl(user.avatar_url);
    setAvatarFile(null);
    setCurrency(user.settings?.currency || 'INR');
    setNotifications(user.settings?.notifications !== false);
  }, [user]);

  const saveProfile = async () => {
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      let updated = await updateUser(user.id, {
        name: name.trim(),
        email: email.trim(),
        avatar_url: user.avatar_url,
        settings: { ...user.settings, currency, notifications, darkMode },
      });
      if (avatarFile) updated = await uploadAvatar(user.id, avatarFile);
      onUserChange(updated);
      setAvatarUrl(updated.avatar_url);
      setAvatarFile(null);
      setMessage('Profile saved successfully.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const savePreferences = async (nextSettings: Partial<AppUser['settings']>) => {
    setError('');
    setMessage('');
    try {
      const updated = await updateUser(user.id, {
        name: user.name,
        email: user.email,
        avatar_url: user.avatar_url,
        settings: { ...user.settings, currency, notifications, darkMode, ...nextSettings },
      });
      onUserChange(updated);
      setMessage('Preferences saved successfully.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save preferences');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Manage your account preferences and settings.</p>
      </div>

      {(message || error) && (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            error ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
          }`}
        >
          {error || message}
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-64 space-y-1">
          <SettingsTab icon={<User className="w-5 h-5" />} label="Profile" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
          <SettingsTab icon={<Bell className="w-5 h-5" />} label="Notifications" active={activeTab === 'notifications'} onClick={() => setActiveTab('notifications')} />
        </div>

        <div className="flex-1 space-y-6">
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Profile Information</h3>

              <div className="flex items-center gap-6 mb-8">
                <UserAvatar user={{ ...user, avatar_url: avatarUrl }} className="w-20 h-20 text-lg" />
                <div className="flex-1">
                  <label className="inline-flex cursor-pointer bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-100">
                    Upload Profile Photo
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Only JPG, JPEG, PNG, and WEBP images are allowed'); return; }
                      if (file.size > 5 * 1024 * 1024) { setError('Image must be 5 MB or smaller'); return; }
                      setError(''); setAvatarFile(file); setAvatarUrl(URL.createObjectURL(file));
                    }} />
                  </label>
                  <p className="mt-2 text-xs text-slate-500">JPG, PNG, or WEBP up to 5 MB.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-all"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-all"
                    required
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={saveProfile}
                  disabled={isSaving}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Notifications</h3>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white text-sm">Email notifications</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Receive alerts about account activity</p>
                </div>
                <button
                  onClick={async () => {
                    const next = !notifications;
                    setNotifications(next);
                    await savePreferences({ notifications: next });
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Preferences</h3>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-white text-sm">Currency</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Your primary currency for tracking</p>
                </div>
              </div>
              <select
                value={currency}
                onChange={async (event) => {
                  const next = event.target.value;
                  setCurrency(next);
                  await savePreferences({ currency: next });
                }}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm rounded-lg px-3 py-2 outline-none font-medium"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-white text-sm">Dark Mode</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Toggle dark theme appearance</p>
                </div>
              </div>
              <button
                onClick={toggleDarkMode}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  darkMode ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    darkMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="pt-4">
              <button
                onClick={onSignOut}
                className="flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-sm font-semibold transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsTab({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors ${
        active
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span className="font-semibold text-sm">{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 opacity-50" />
    </button>
  );
}
