import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import Modal from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';

const fieldClassName =
  'mt-1.5 h-11 w-full rounded-xl border border-[#E8E4DC] bg-white px-3 text-sm outline-none focus:border-[#A8A092] dark:border-[#363636] dark:bg-[#202020] dark:focus:border-[#77716A]';

export default function ProfileSettingsModal({ open, onClose }) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(user?.name || '');
      setEmail(user?.email || '');
      setCurrentPassword('');
      setNewPassword('');
      setError('');
      setSaved(false);
    }
  }, [open, user?.id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const updates = { name, email };
      if (newPassword) {
        updates.currentPassword = currentPassword;
        updates.newPassword = newPassword;
      }
      await updateProfile(updates);
      setCurrentPassword('');
      setNewPassword('');
      setSaved(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit your profile"
      subtitle="Update your account details and password."
      maxWidth="max-w-lg"
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
          Name
          <input
            required
            maxLength={80}
            autoComplete="name"
            className={fieldClassName}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
          Email address
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            className={fieldClassName}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <div className="border-t border-[#EEEAE3] pt-4 dark:border-[#303030]">
          <p className="text-sm font-semibold">Change password</p>
          <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Leave these blank to keep your current password.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
              Current password
              <input
                type="password"
                autoComplete="current-password"
                className={fieldClassName}
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
              New password
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                className={fieldClassName}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            Profile updated.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full px-4 text-sm font-medium text-[#52525B] hover:bg-[#F5F2EB] dark:text-[#D4D4D8] dark:hover:bg-[#2A2A2A]"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#18181B] px-5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#F5F2EB] dark:text-[#18181B]"
          >
            {saving && <LoaderCircle size={15} className="animate-spin" />}
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
