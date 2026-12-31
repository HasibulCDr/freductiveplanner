import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../ui/Modal';
import { useFocusflow } from '../../context/FocusflowContext';
import { SEED_STATE } from '../../data/seed';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const MAX_BIO_LENGTH = 100;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const AVATAR_SIZE = 256;

function processAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load the selected image.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process the selected image.'));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { state, updateProfile, resetDemoData } = useFocusflow();
  const [name, setName] = useState(state.profile.name);
  const [role, setRole] = useState(state.profile.role);
  const [bio, setBio] = useState(state.profile.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(state.profile.avatarUrl);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [weeklyTarget, setWeeklyTarget] = useState(state.profile.weeklyTarget);
  const [dailyReminders, setDailyReminders] = useState(state.profile.dailyReminders);
  const [showTimeBlocking, setShowTimeBlocking] = useState(state.profile.showTimeBlocking);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(state.profile.name);
      setRole(state.profile.role);
      setBio((state.profile.bio ?? '').slice(0, MAX_BIO_LENGTH));
      setAvatarUrl(state.profile.avatarUrl);
      setPhotoError(null);
      setWeeklyTarget(state.profile.weeklyTarget);
      setDailyReminders(state.profile.dailyReminders);
      setShowTimeBlocking(state.profile.showTimeBlocking);
      setConfirmResetOpen(false);
    }
  }, [open, state.profile]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setPhotoError('Image must be smaller than 5 MB.');
      return;
    }

    try {
      setPhotoError(null);
      const dataUrl = await processAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not upload photo.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'Alex',
      role: role.trim() || 'Student',
      bio: bio.trim().slice(0, MAX_BIO_LENGTH),
      avatarUrl,
      weeklyTarget: Math.max(1, Math.min(50, Number(weeklyTarget) || 12)),
      dailyReminders,
      showTimeBlocking,
    });
    onClose();
  };

  return (
    <>
      <Modal
        open={open && !confirmResetOpen}
        onClose={onClose}
        title="Workspace settings"
        subtitle="Personalize your greeting, weekly target, and planning preferences."
        maxWidthClass="max-w-md"
      >
      <form onSubmit={handleSubmit} className="py-4 flex flex-col gap-4">
        {/* Profile Photo Upload */}
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Profile photo</span>
          <div className="flex items-center gap-3.5 p-3 rounded-lg border border-outline bg-surface-container-low">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload profile photo"
              className="relative group w-14 h-14 rounded-full overflow-hidden border border-outline shrink-0 focus:outline-none focus:ring-2 focus:ring-secondary"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || 'Profile'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="material-symbols-outlined w-full h-full flex items-center justify-center bg-surface-container text-on-surface-variant"
                  aria-label={name || 'Profile'}
                >
                  person
                </span>
              )}
              <span className="absolute inset-0 bg-on-surface/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-surface-container-lowest">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  photo_camera
                </span>
              </span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-outline bg-surface-container-lowest hover:bg-surface-container text-on-surface font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    upload
                  </span>
                  <span>Upload photo</span>
                </button>
                <button
                  type="button"
                  disabled={!avatarUrl}
                  onClick={() => {
                    setAvatarUrl('');
                    setPhotoError(null);
                  }}
                  aria-label="Delete photo and use default"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-outline bg-surface-container-lowest text-on-surface-variant hover:text-error hover:border-error/40 hover:bg-error-container/30 disabled:opacity-45 disabled:hover:text-on-surface-variant disabled:hover:border-outline disabled:hover:bg-surface-container-lowest disabled:cursor-not-allowed font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    delete
                  </span>
                  <span>Delete photo</span>
                </button>
              </div>
              <p className="text-label-sm text-on-surface-variant">
                {!avatarUrl
                  ? 'Using the default user icon. PNG, JPG, or WebP (max 5 MB).'
                  : 'PNG, JPG, or WebP. Delete to restore the default user icon.'}
              </p>
            </div>
          </div>
          {photoError && (
            <p role="alert" className="text-body-sm text-error">
              {photoError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Display name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Role</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
        </div>

        {/* Short Bio */}
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface">Bio</span>
            <span
              className={`font-label text-label-sm tabular-nums ${
                bio.length >= MAX_BIO_LENGTH ? 'text-error' : 'text-on-surface-variant'
              }`}
            >
              {bio.length}/{MAX_BIO_LENGTH}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={MAX_BIO_LENGTH}
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, MAX_BIO_LENGTH))}
            placeholder="Write a short bio under 100 characters..."
            className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant resize-none focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Weekly task target</span>
          <input
            type="number"
            min={1}
            max={50}
            value={weeklyTarget}
            onChange={(e) => setWeeklyTarget(Number(e.target.value))}
            className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface tabular-nums focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
          />
        </label>

        <div className="flex flex-col gap-2.5">
          <label className="flex items-center justify-between p-3 rounded-lg border border-outline bg-surface-container-low cursor-pointer">
            <span className="font-label text-label-md text-on-surface">Daily focus reminders</span>
            <input
              type="checkbox"
              checked={dailyReminders}
              onChange={(e) => setDailyReminders(e.target.checked)}
              className="checkbox-circle"
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-lg border border-outline bg-surface-container-low cursor-pointer">
            <span className="font-label text-label-md text-on-surface">Show time blocking in Planner</span>
            <input
              type="checkbox"
              checked={showTimeBlocking}
              onChange={(e) => setShowTimeBlocking(e.target.checked)}
              className="checkbox-circle"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-outline flex items-center justify-between">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="text-label-md font-label text-error hover:underline"
          >
            Reset sample data
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
            >
              Save
            </button>
          </div>
        </div>
      </form>
      </Modal>

      {/* Confirm Remove All Data Modal */}
      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Remove all data?"
        subtitle="Start fresh with an empty workspace."
        maxWidthClass="max-w-sm"
      >
        <div className="py-4 flex flex-col gap-5">
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-error-container/30 border border-error/25">
            <span
              className="material-symbols-outlined text-title-lg text-error shrink-0 mt-0.5"
              aria-hidden="true"
            >
              warning
            </span>
            <p className="text-body-sm text-on-surface leading-relaxed">
              Are you sure you want to remove all goals, projects, tasks, time blocks, reviews,
              focus history, notifications, and profile details? Only your data will be cleared —
              all features and functionality stay intact.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmResetOpen(false);
                onClose();
              }}
              className="px-5 py-2 rounded-full bg-error text-on-error font-label text-label-lg hover:opacity-90"
            >
              Remove
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
