import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import { TopBar } from '../components/common/TopBar';
import { AppSidebar } from '../components/common/AppSidebar';
import { MobileSidebar } from '../components/common/MobileSidebar';
import { BackToTop } from '../components/common/BackToTop';
import { HybridStreetView } from '../components/common/HybridStreetView';
import { Step, UserRole, type FormData } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { loadAlgemeenFromStorage } from '../storage/algemeenData';
import { parseAddressBarParts } from '../utils/addressDisplay';
import {
  getAddressOnlyPropertyMap,
  resolvePropertyMapPresentation,
  type PropertyMapPresentation,
  parseGoogleMapsUrl
} from '../utils/propertyMap';

interface HomePageProps {
  formData: FormData;
  currentStep: Step;
  setCurrentStep: (step: Step) => void;
  onLogout: () => void;
  onManageProfile: () => void;
  onOpenSettings?: () => void;
  onLogoClick?: () => void;
  userName: string;
  selectedRole: UserRole;
  profilePhoto?: string;
}

export function HomePage({
  formData,
  currentStep,
  setCurrentStep,
  onLogout,
  onManageProfile,
  onOpenSettings,
  onLogoClick,
  userName,
  selectedRole,
  profilePhoto,
  streetviewUrl,
  onSaveStreetviewUrl,
}: HomePageProps) {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [propertyMap, setPropertyMap] = useState<PropertyMapPresentation | null>(null);
  const [mapLoading, setMapLoading] = useState(Boolean(formData.address?.trim()));

  useEffect(() => {
    if (streetviewUrl) {
      const parsed = parseGoogleMapsUrl(streetviewUrl);
      if (parsed) {
        setPropertyMap(parsed);
        setMapLoading(false);
        return;
      }
    }

    const address = formData.address?.trim();
    if (!address) {
      setPropertyMap(null);
      setMapLoading(false);
      return;
    }

    let cancelled = false;
    setMapLoading(true);
    void resolvePropertyMapPresentation(address)
      .then((result) => {
        if (!cancelled) setPropertyMap(result);
      })
      .catch(() => {
        if (!cancelled) setPropertyMap(getAddressOnlyPropertyMap(address));
      })
      .finally(() => {
        if (!cancelled) setMapLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [formData.address, streetviewUrl]);



  const displayName = formData.fullName?.trim() || userName;
  const { postalCode, street, city } = parseAddressBarParts(formData.address);
  const hasAddressBar = Boolean(postalCode || street || city);

  const handleStepChange = (step: Step) => setCurrentStep(step);

  return (
    <div className="min-h-screen bg-background">
      <TopBar
        showMenu
        showUserMenu
        userName={userName}
        onMenuClick={() => setMobileMenuOpen(true)}
        onManageProfile={onManageProfile}
        onLogout={onLogout}
        onOpenSettings={onOpenSettings}
        onLogoClick={onLogoClick}
        profilePhoto={profilePhoto}
      />

      <AppSidebar
        currentStep={currentStep}
        handleStepChange={handleStepChange}
        onLogout={onLogout}
        userName={userName}
        selectedRole={selectedRole}
      />

      <MobileSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentStep={currentStep}
        handleStepChange={handleStepChange}
        onLogout={onLogout}
        userName={userName}
        selectedRole={selectedRole}
      />

      <main className="app-page-main md:ml-64 pb-28">
        <BackToTop />

        <div className="app-shell-content mx-auto max-w-lg px-4 pt-6 sm:px-6">
          {displayName && (
            <h1 className="text-center font-display text-2xl font-black tracking-tight text-on-surface sm:text-3xl">
              {displayName}
            </h1>
          )}


          {hasAddressBar && (
            <>
              {/* Mobile: stacked address — full text, no truncation */}
              <div className="mt-5 space-y-1 rounded-xl bg-primary px-4 py-3 text-white shadow-sm md:hidden">
                {street && (
                  <p className="text-center text-base font-black leading-snug">{street}</p>
                )}
                <p className="text-center text-xs font-semibold leading-snug opacity-95">
                  {[postalCode, city].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              {/* Desktop: three columns */}
              <div className="mt-5 hidden items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-white shadow-sm md:flex">
                <span className="shrink-0 text-sm font-bold tracking-wide">
                  {postalCode || '—'}
                </span>
                <span className="min-w-0 flex-1 text-center text-base font-black">
                  {street || '—'}
                </span>
                <span className="shrink-0 max-w-[40%] text-right text-sm font-bold leading-snug">
                  {city || '—'}
                </span>
              </div>
            </>
          )}

          {/* Map — fits within container margins with rounded corners to prevent horizontal scrollbar */}
          <div className="mt-4">
            <HybridStreetView 
              address={formData.address}
              latitude={formData.latitude}
              longitude={formData.longitude}
              heading={formData.sv_heading}
              pitch={formData.sv_pitch}
              zoom={formData.sv_zoom}
              streetviewUrl={streetviewUrl || propertyMap?.externalUrl}
              onSaveCamera={async (pov) => {
                console.log("Saved new POV:", pov);
                if (onSaveStreetviewUrl) {
                  onSaveStreetviewUrl(`https://maps.google.com/maps?layer=c&cbll=${pov.lat},${pov.lng}&cbp=0,${pov.heading},0,${pov.zoom},${pov.pitch}`);
                }
                
                try {
                  // Save coordinates to backend API dynamically
                  const { apiRequest } = await import('../services/api');
                  const audits = await apiRequest('/api/audits', { method: 'GET' });
                  if (Array.isArray(audits) && audits.length > 0) {
                    const activeAudit = audits.find(a => 
                      (a.client?.address?.toLowerCase().trim() === formData.address?.toLowerCase().trim()) || 
                      (a.building_details?.adres?.toLowerCase().trim() === formData.address?.toLowerCase().trim())
                    ) || audits[0];

                    if (activeAudit) {
                      await apiRequest(`/api/audits/${activeAudit.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          building_details: {
                            latitude: String(pov.lat),
                            longitude: String(pov.lng),
                            sv_heading: String(pov.heading),
                            sv_pitch: String(pov.pitch),
                            sv_zoom: String(pov.zoom)
                          }
                        })
                      });
                      console.log("Successfully saved camera settings to backend.");
                    }
                  }
                } catch (e) {
                  console.error("Failed to save camera settings to backend", e);
                }
              }}
            />
          </div>

          {(propertyMap?.externalUrl || streetviewUrl) && (
            <a
              href={streetviewUrl || propertyMap?.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mx-0 mt-2 flex items-center justify-end gap-1 px-4 text-xs font-semibold text-primary hover:underline md:px-0"
            >
              {t('home.openStreetView')}
              <ExternalLink size={12} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setCurrentStep(Step.DASHBOARD)}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-black text-white shadow-md transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            {t('home.startAudit')}
            <ArrowRight size={18} />
          </button>
        </div>
      </main>
    </div>
  );
}
