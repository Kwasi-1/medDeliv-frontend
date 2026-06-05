import React, { useState, useEffect, useRef, useCallback } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { CustomInputTextField, CustomTextareaField } from '@/components/shared/text-field';
import { Button, Spinner, Checkbox } from '@nextui-org/react';
import apiClient from '@/api/client';
import toast from 'react-hot-toast';

// ── Types ─────────────────────────────────────────────────────────────────

interface University {
  id: string;
  name: string;
  shortName: string;
  city: string;
}

type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

interface DayHours {
  open: string;
  close: string;
  is_open: boolean;
}

type OperatingHours = Record<DayKey, DayHours>;

const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

const DEFAULT_HOURS: OperatingHours = {
  mon: { open: '08:00', close: '18:00', is_open: true },
  tue: { open: '08:00', close: '18:00', is_open: true },
  wed: { open: '08:00', close: '18:00', is_open: true },
  thu: { open: '08:00', close: '18:00', is_open: true },
  fri: { open: '08:00', close: '18:00', is_open: true },
  sat: { open: '09:00', close: '14:00', is_open: true },
  sun: { open: '10:00', close: '13:00', is_open: false },
};

// ── Simple toggle switch ───────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
        checked ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

// ── Image upload card ──────────────────────────────────────────────────────

interface ImageUploadCardProps {
  label: string;
  helperText?: string;
  currentUrl?: string | null;
  onUpload: (url: string) => void;
  aspectClass?: string; // tailwind aspect ratio class
  id: string;
}

function ImageUploadCard({
  label,
  helperText,
  currentUrl,
  onUpload,
  aspectClass = 'aspect-square',
  id,
}: ImageUploadCardProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file) return;
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        // Use your existing Cloudinary upload endpoint
        const res = await apiClient.post('/tenant/settings/upload-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const url: string =
          res.data?.success?.data?.url || res.data?.url || '';
        if (url) onUpload(url);
        else toast.error('Upload failed — no URL returned');
      } catch {
        toast.error('Image upload failed');
      } finally {
        setUploading(false);
      }
    },
    [onUpload]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {helperText && (
        <span className="text-xs text-muted-foreground">{helperText}</span>
      )}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className={`relative ${aspectClass} w-full max-w-xs cursor-pointer rounded-xl border-2 border-dashed border-border bg-muted/30 transition-colors hover:border-primary hover:bg-primary/5 overflow-hidden group`}
      >
        {currentUrl ? (
          <>
            <img
              src={currentUrl}
              alt={label}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-white text-sm font-medium">Change Image</span>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4">
            {uploading ? (
              <Spinner size="sm" />
            ) : (
              <>
                <svg
                  className="h-8 w-8 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span className="text-xs text-muted-foreground text-center">
                  Click or drag to upload
                </span>
              </>
            )}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 rounded-xl">
            <Spinner size="sm" />
          </div>
        )}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function BusinessProfile() {
  const [isLoading, setIsLoading] = useState(true);

  // Section save states
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [isSavingPharmacy, setIsSavingPharmacy] = useState(false);

  // ── General info ──────────────────────────────────────────────────────
  const [profileData, setProfileData] = useState({
    storeName: '',
    description: '',
  });

  // ── Contact ───────────────────────────────────────────────────────────
  const [contactData, setContactData] = useState({
    email: '',
    phoneNumber: '',
    additionalNumber: '',
  });

  // ── Pharmacy settings ─────────────────────────────────────────────────
  const [pharmacyData, setPharmacyData] = useState({
    pharmacy_license_number: '',
    accepts_rx_orders: false,
    delivery_enabled: true,
    delivery_radius_km: '' as string | number,
    short_description: '',
    city: 'Accra',
    address: '',
    logo: null as string | null,
    cover_image: null as string | null,
  });

  const [universityIds, setUniversityIds] = useState<string[]>([]);
  const [operatingHours, setOperatingHours] = useState<OperatingHours>(DEFAULT_HOURS);
  const [universities, setUniversities] = useState<University[]>([]);
  const [loadingUniversities, setLoadingUniversities] = useState(false);

  // ── Fetch everything on mount ─────────────────────────────────────────
  useEffect(() => {
    const fetchAll = async () => {
      try {
        // Fetch general settings
        const settingsRes = await apiClient.get('/tenant/settings');
        const store = settingsRes.data?.success?.data?.store ?? {};
        setProfileData({
          storeName: store.name || '',
          description: store.description || '',
        });
        setContactData({
          email: store.email || '',
          phoneNumber: store.phoneNumber || '',
          additionalNumber: store.additionalNumber || '',
        });

        // Fetch pharmacy settings
        const pharmRes = await apiClient.get('/tenant/settings/pharmacy');
        const pharm = pharmRes.data?.success?.data ?? {};
        setPharmacyData({
          pharmacy_license_number: pharm.pharmacy_license_number || '',
          accepts_rx_orders: !!pharm.accepts_rx_orders,
          delivery_enabled: pharm.delivery_enabled !== false,
          delivery_radius_km: pharm.delivery_radius_km !== undefined && pharm.delivery_radius_km !== null ? pharm.delivery_radius_km : '',
          short_description: pharm.short_description || '',
          city: pharm.city || 'Accra',
          address: pharm.address || '',
          logo: pharm.logo || null,
          cover_image: pharm.cover_image || null,
        });
        if (Array.isArray(pharm.university_ids)) {
          setUniversityIds(pharm.university_ids);
        }
        if (pharm.operating_hours && typeof pharm.operating_hours === 'object') {
          setOperatingHours({ ...DEFAULT_HOURS, ...pharm.operating_hours });
        }
      } catch (error) {
        console.error('Fetch settings error:', error);
        toast.error('Failed to load business profile');
      } finally {
        setIsLoading(false);
      }
    };

    const fetchUniversities = async () => {
      setLoadingUniversities(true);
      try {
        const res = await apiClient.get('/public/universities');
        const list: University[] = res.data?.success?.data?.universities ?? [];
        setUniversities(list);
      } catch {
        // Silently fail — universities list is optional
      } finally {
        setLoadingUniversities(false);
      }
    };

    fetchAll();
    fetchUniversities();
  }, []);

  // ── Handlers ──────────────────────────────────────────────────────────

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await apiClient.patch('/tenant/settings/profile', profileData);
      toast.success('Business profile updated');
    } catch (error: any) {
      toast.error(
        error.response?.data?.error?.message || 'Failed to update profile'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingContact(true);
    try {
      await apiClient.patch('/tenant/settings/contact', contactData);
      toast.success('Contact information updated');
    } catch (error: any) {
      toast.error(
        error.response?.data?.error?.message || 'Failed to update contact info'
      );
    } finally {
      setIsSavingContact(false);
    }
  };

  const handlePharmacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPharmacy(true);
    try {
      const radius = pharmacyData.delivery_radius_km === '' ? null : Number(pharmacyData.delivery_radius_km);
      await apiClient.patch('/tenant/settings/pharmacy', {
        ...pharmacyData,
        delivery_radius_km: radius,
        university_ids: universityIds,
        operating_hours: operatingHours,
      });
      toast.success('Pharmacy settings saved');
    } catch (error: any) {
      toast.error(
        error.response?.data?.error?.message || 'Failed to save pharmacy settings'
      );
    } finally {
      setIsSavingPharmacy(false);
    }
  };

  const toggleUniversity = (uid: string) => {
    setUniversityIds((prev) =>
      prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]
    );
  };

  const updateHours = (
    day: DayKey,
    field: keyof DayHours,
    value: string | boolean
  ) => {
    setOperatingHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  // ── Loading screen ────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <PageLayout title="Business Profile">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </PageLayout>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <PageLayout title="Business Profile">
      <div className="max-w-4xl space-y-8">

        {/* ── General Information ─────────────────────────────────── */}
        <section className="bg-card text-card-foreground rounded-xl p-6 border border-border">
          <h2 className="text-xl font-bold mb-1 text-foreground">General Information</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Update your store's public-facing name and description.
          </p>

          <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-2xl">
            <CustomInputTextField
              label="Business Name"
              value={profileData.storeName}
              onChange={(e) =>
                setProfileData((p) => ({ ...p, storeName: e.target.value }))
              }
              required
            />
            <CustomTextareaField
              label="Business Description"
              value={profileData.description}
              onChange={(e) =>
                setProfileData((p) => ({ ...p, description: e.target.value }))
              }
              rows={4}
              placeholder="Tell your customers about your business..."
            />
            <div className="pt-2">
              <Button
                type="submit"
                isLoading={isSavingProfile}
                className="bg-primary text-primary-foreground font-bold"
              >
                Save Changes
              </Button>
            </div>
          </form>
        </section>

        {/* ── Contact Details ─────────────────────────────────────── */}
        <section className="bg-card text-card-foreground rounded-xl p-6 border border-border">
          <h2 className="text-xl font-bold mb-1 text-foreground">Contact Details</h2>
          <p className="text-sm text-muted-foreground mb-6">
            How customers and the platform can reach you.
          </p>

          <form onSubmit={handleContactSubmit} className="space-y-4 max-w-2xl">
            <CustomInputTextField
              label="Contact Email"
              type="email"
              value={contactData.email}
              onChange={(e) =>
                setContactData((p) => ({ ...p, email: e.target.value }))
              }
              required
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CustomInputTextField
                label="Primary Phone Number"
                type="tel"
                value={contactData.phoneNumber}
                onChange={(e) =>
                  setContactData((p) => ({ ...p, phoneNumber: e.target.value }))
                }
                required
              />
              <CustomInputTextField
                label="Additional Number (Optional)"
                type="tel"
                value={contactData.additionalNumber}
                onChange={(e) =>
                  setContactData((p) => ({
                    ...p,
                    additionalNumber: e.target.value,
                  }))
                }
              />
            </div>
            <div className="pt-2">
              <Button
                type="submit"
                isLoading={isSavingContact}
                className="bg-gray-900 text-white dark:bg-gray-100 dark:text-foreground font-bold"
              >
                Update Contact
              </Button>
            </div>
          </form>
        </section>

        {/* ── Pharmacy Settings ───────────────────────────────────── */}
        <section className="bg-card text-card-foreground rounded-xl p-6 border border-border">
          <h2 className="text-xl font-bold mb-1 text-foreground">Pharmacy Settings</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Configure your pharmacy's online presence and delivery options.
          </p>

          <form onSubmit={handlePharmacySubmit} className="space-y-8">

            {/* ── Branding images ────────────────────────────── */}
            <div>
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
                Branding
              </h3>
              <div className="flex flex-wrap gap-6">
                <ImageUploadCard
                  id="pharmacy-logo-upload"
                  label="Pharmacy Logo"
                  helperText="Square image, min 200×200px"
                  currentUrl={pharmacyData.logo}
                  onUpload={(url) =>
                    setPharmacyData((p) => ({ ...p, logo: url }))
                  }
                  aspectClass="aspect-square"
                />
                <ImageUploadCard
                  id="pharmacy-cover-upload"
                  label="Cover / Banner Image"
                  helperText="Wide image, min 1200×400px"
                  currentUrl={pharmacyData.cover_image}
                  onUpload={(url) =>
                    setPharmacyData((p) => ({ ...p, cover_image: url }))
                  }
                  aspectClass="aspect-[3/1]"
                />
              </div>
            </div>

            {/* ── Core pharmacy fields ───────────────────────── */}
            <div>
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
                Pharmacy Details
              </h3>
              <div className="space-y-4 max-w-2xl">
                <CustomInputTextField
                  label="Pharmacy Council License No."
                  value={pharmacyData.pharmacy_license_number}
                  onChange={(e) =>
                    setPharmacyData((p) => ({
                      ...p,
                      pharmacy_license_number: e.target.value,
                    }))
                  }
                  placeholder="e.g. PC/2024/001234"
                />

                <CustomTextareaField
                  label="Short Description"
                  value={pharmacyData.short_description}
                  onChange={(e) =>
                    setPharmacyData((p) => ({
                      ...p,
                      short_description: e.target.value.slice(0, 500),
                    }))
                  }
                  rows={3}
                  placeholder="A brief tagline shown on the marketplace listing…"
                />
                <p className="text-xs text-muted-foreground -mt-2">
                  {pharmacyData.short_description.length}/500 characters
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <CustomInputTextField
                    label="City"
                    value={pharmacyData.city}
                    onChange={(e) =>
                      setPharmacyData((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="Accra"
                  />
                  <CustomInputTextField
                    label="Address"
                    value={pharmacyData.address}
                    onChange={(e) =>
                      setPharmacyData((p) => ({ ...p, address: e.target.value }))
                    }
                    placeholder="14 Ring Road, Accra"
                  />
                </div>
              </div>
            </div>

            {/* ── Toggles ────────────────────────────────────── */}
            <div>
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
                Service Options
              </h3>
              <div className="space-y-4 max-w-2xl">

                {/* Accepts Rx */}
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <p className="font-medium text-foreground text-sm">
                      Accepts Online Prescriptions
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Customers can upload a prescription to order Rx-only medicines.
                    </p>
                  </div>
                  <Toggle
                    id="toggle-accepts-rx"
                    checked={pharmacyData.accepts_rx_orders}
                    onChange={(v) =>
                      setPharmacyData((p) => ({ ...p, accepts_rx_orders: v }))
                    }
                  />
                </div>

                {/* Delivery enabled */}
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <p className="font-medium text-foreground text-sm">
                      Delivery Enabled
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Show this pharmacy as available for delivery on the marketplace.
                    </p>
                  </div>
                  <Toggle
                    id="toggle-delivery-enabled"
                    checked={pharmacyData.delivery_enabled}
                    onChange={(v) =>
                      setPharmacyData((p) => ({ ...p, delivery_enabled: v }))
                    }
                  />
                </div>

                {/* Delivery Radius */}
                {pharmacyData.delivery_enabled && (
                  <div className="mt-4 max-w-xs">
                    <CustomInputTextField
                      id="delivery-radius"
                      label="Delivery Radius (km)"
                      type="number"
                      value={pharmacyData.delivery_radius_km.toString()}
                      onChange={(e) =>
                        setPharmacyData((p) => ({
                          ...p,
                          delivery_radius_km: e.target.value,
                        }))
                      }
                      placeholder="e.g. 10"
                      inputProps={{
                        min: 0,
                        step: "any",
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* ── Universities served ────────────────────────── */}
            <div>
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-1">
                Universities Served
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Select the campuses this pharmacy delivers to or is near.
              </p>

              {loadingUniversities ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner size="sm" />
                  Loading universities…
                </div>
              ) : universities.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Could not load university list.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl">
                  {universities.map((uni) => (
                    <label
                      key={uni.id}
                      htmlFor={`uni-${uni.id}`}
                      className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                        universityIds.includes(uni.id)
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <input
                        id={`uni-${uni.id}`}
                        type="checkbox"
                        checked={universityIds.includes(uni.id)}
                        onChange={() => toggleUniversity(uni.id)}
                        className="mt-0.5 accent-primary h-4 w-4 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground leading-tight">
                          {uni.shortName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {uni.city}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* ── Operating Hours ────────────────────────────── */}
            <div>
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-1">
                Operating Hours
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Set your opening and closing times for each day of the week.
              </p>

              <div className="rounded-xl border border-border overflow-hidden max-w-2xl">
                {/* Header */}
                <div className="grid grid-cols-[120px_1fr_1fr_80px] gap-0 bg-muted/50 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  <span>Day</span>
                  <span>Opens</span>
                  <span>Closes</span>
                  <span className="text-center">Open</span>
                </div>

                {DAYS.map(({ key, label }, idx) => {
                  const day = operatingHours[key];
                  return (
                    <div
                      key={key}
                      className={`grid grid-cols-[120px_1fr_1fr_80px] items-center gap-0 px-4 py-3 ${
                        idx % 2 === 0 ? 'bg-card' : 'bg-muted/20'
                      } ${!day.is_open ? 'opacity-50' : ''}`}
                    >
                      <span className="text-sm font-medium text-foreground">{label}</span>

                      <input
                        type="time"
                        value={day.open}
                        disabled={!day.is_open}
                        onChange={(e) => updateHours(key, 'open', e.target.value)}
                        className="mx-1 h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-1 focus:ring-primary"
                        id={`hours-open-${key}`}
                      />

                      <input
                        type="time"
                        value={day.close}
                        disabled={!day.is_open}
                        onChange={(e) => updateHours(key, 'close', e.target.value)}
                        className="mx-1 h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-1 focus:ring-primary"
                        id={`hours-close-${key}`}
                      />

                      <div className="flex justify-center">
                        <Toggle
                          id={`hours-isopen-${key}`}
                          checked={day.is_open}
                          onChange={(v) => updateHours(key, 'is_open', v)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Save button ────────────────────────────────── */}
            <div className="pt-2 border-t border-border">
              <Button
                type="submit"
                isLoading={isSavingPharmacy}
                className="bg-primary text-primary-foreground font-bold"
                id="save-pharmacy-settings"
              >
                Save Pharmacy Settings
              </Button>
            </div>
          </form>
        </section>

      </div>
    </PageLayout>
  );
}
