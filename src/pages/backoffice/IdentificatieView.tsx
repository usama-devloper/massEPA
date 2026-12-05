import React from 'react';
import { CollapsibleSection, FieldGroup } from '../../components/ui/BackOfficeUI';
import { InspectionData } from './backofficeTypes';
import { useLanguage } from '../../context/LanguageContext';
import { AppFlaggedLabel } from '../../components/common/AppFlaggedLabel';

interface IdentificatieViewProps {
  data: InspectionData;
  onChange: (path: string | Record<string, string>, value?: string) => void;
}

const useInspectorFlags = (clientId: string | undefined, fieldFlags: string, onChange: any) => {
  const key = `inspector_flags_${clientId || 'default'}`;
  const [flags, setFlags] = React.useState<Record<string, 'red' | 'yellow' | 'green' | null>>(() => {
    try {
      return fieldFlags ? JSON.parse(fieldFlags) : {};
    } catch {
      try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : {};
      } catch { return {}; }
    }
  });

  React.useEffect(() => {
    try {
      if (fieldFlags) {
        setFlags(JSON.parse(fieldFlags));
      }
    } catch {}
  }, [fieldFlags]);

  const toggleFlag = (fieldKey: string, status: 'red' | 'yellow' | 'green' | null) => {
    const current = flags[fieldKey];
    const nextVal = current === status ? null : status;
    const next = { ...flags };
    if (nextVal === null) {
      delete next[fieldKey];
    } else {
      next[fieldKey] = nextVal;
    }
    setFlags(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch (e) { console.error(e); }
    onChange('algemeen.field_flags', JSON.stringify(next));
  };

  const getFieldBorder = (fieldKey: string) => {
    const status = flags[fieldKey];
    if (status === 'red') return '!border-red-500 ring-2 ring-red-100 bg-red-50/20';
    if (status === 'yellow') return '!border-amber-500 ring-2 ring-amber-100 bg-amber-50/20';
    if (status === 'green') return '!border-green-500 ring-2 ring-green-100 bg-green-50/20';
    return '';
  };

  const renderLabelWithFlags = (fieldKey: string, label: string) => (
    <AppFlaggedLabel
      label={label}
      value={flags[fieldKey]}
      onChange={(val) => toggleFlag(fieldKey, val)}
    />
  );

  return { flags, toggleFlag, getFieldBorder, renderLabelWithFlags };
};

// 1. Bewoner (Resident) View
export const BewonerView: React.FC<IdentificatieViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const { getFieldBorder, renderLabelWithFlags } = useInspectorFlags(data.clientId, data.algemeen.field_flags || '', onChange);

  return (
    <div className="max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      {/* Title Header */}
      <div className="pb-2">
        <h1 className="text-3xl font-black text-on-background tracking-tight flex items-center gap-2">
          <span className="text-on-surface-variant/40 font-normal">{t('nav.identificatie') || 'Identificatie'}</span>
          <span className="text-on-surface-variant/40 font-normal text-xl">/</span>
          <span>{t('nav.bewoner') || 'Bewoner'}</span>
        </h1>
      </div>

      <CollapsibleSection title={t('bewoner.title') || 'Bewoner'}>
        <div className="grid grid-cols-1 gap-y-3.5">
          <FieldGroup label={renderLabelWithFlags('bewoner_persoon', t('bewoner.persoon') || 'Contactpersoon')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bewoner_persoon')}`}
              value={data.algemeen.bewoner.persoon || ''}
              onChange={(e) => onChange('algemeen.bewoner.persoon', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('bewoner_telefoon', t('bewoner.telefoon') || 'Telefoonnummer')}>
            <input
              type="tel"
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bewoner_telefoon')}`}
              value={data.algemeen.bewoner.telefoon || ''}
              onChange={(e) => onChange('algemeen.bewoner.telefoon', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('bewoner_email', t('bewoner.email') || 'E-mailadres')}>
            <input
              type="email"
              autoComplete="new-password"
              data-lpignore="true"
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bewoner_email')}`}
              value={data.algemeen.bewoner.email || ''}
              onChange={(e) => onChange('algemeen.bewoner.email', e.target.value)}
            />
            {Boolean(data.algemeen.bewoner.email && (
              data.algemeen.bewoner.email.toLowerCase().includes('inspector') ||
              (data.algemeen.inspector.email && data.algemeen.bewoner.email.toLowerCase() === data.algemeen.inspector.email.toLowerCase())
            )) && (
              <p className="text-xs text-red-500 font-bold mt-1">
                ⚠️ Let op: Dit veld is voor het e-mailadres van de bewoner. Inspecteur-gegevens kunnen hier niet gebruikt worden.
              </p>
            )}
          </FieldGroup>

          <div className="h-px bg-outline-variant/10 my-3" />
          <div className="flex justify-between items-center pb-2">
            <h3 className="text-xs font-black text-on-surface-variant/40 uppercase tracking-wider">{t('bewoner.addressInfo') || 'Adresgegevens'}</h3>
            <button
              type="button"
              onClick={() => {
                onChange({
                  'algemeen.bewoner.adres': data.algemeen.woning.adres || '',
                  'algemeen.bewoner.postcode': data.algemeen.woning.postcode || '',
                  'algemeen.bewoner.plaats': data.algemeen.woning.plaats || ''
                });
              }}
              className="text-[11px] font-black text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('bewoner.copyAddress') || 'Kopieer adres van woning'}</span>
            </button>
          </div>

          <FieldGroup label={renderLabelWithFlags('bewoner_adres', t('general.adres') || 'Adres')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bewoner_adres')}`}
              value={data.algemeen.bewoner.adres || ''}
              onChange={(e) => onChange('algemeen.bewoner.adres', e.target.value)}
            />
          </FieldGroup>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldGroup label={renderLabelWithFlags('bewoner_postcode', t('general.postcode') || 'Postcode')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-mono font-bold ${getFieldBorder('bewoner_postcode')}`}
                value={data.algemeen.bewoner.postcode || ''}
                onChange={(e) => onChange('algemeen.bewoner.postcode', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('bewoner_plaats', t('general.plaats') || 'Plaats')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bewoner_plaats')}`}
                value={data.algemeen.bewoner.plaats || ''}
                onChange={(e) => onChange('algemeen.bewoner.plaats', e.target.value)}
              />
            </FieldGroup>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
};

// 2. Inspector View
export const InspectorView: React.FC<IdentificatieViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const { getFieldBorder, renderLabelWithFlags } = useInspectorFlags(data.clientId, data.algemeen.field_flags || '', onChange);

  return (
    <div className="max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      {/* Title Header */}
      <div className="pb-2">
        <h1 className="text-3xl font-black text-on-background tracking-tight flex items-center gap-2">
          <span className="text-on-surface-variant/40 font-normal">{t('nav.identificatie') || 'Identificatie'}</span>
          <span className="text-on-surface-variant/40 font-normal text-xl">/</span>
          <span>{t('nav.inspector') || 'Inspector'}</span>
        </h1>
      </div>

      <CollapsibleSection title={t('inspector.title') || 'Inspecteur'}>
        <div className="grid grid-cols-1 gap-y-3.5">
          <FieldGroup label={renderLabelWithFlags('adviseur', t('inspector.adviseur') || 'Inspector')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('adviseur')}`}
              value={data.algemeen.inspector.adviseur || ''}
              onChange={(e) => onChange('algemeen.inspector.adviseur', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('adres', t('general.adres') || 'Adres')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('adres')}`}
              value={data.algemeen.inspector.adres || ''}
              onChange={(e) => onChange('algemeen.inspector.adres', e.target.value)}
            />
          </FieldGroup>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldGroup label={renderLabelWithFlags('postcode', t('general.postcode') || 'Postcode')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-mono font-bold ${getFieldBorder('postcode')}`}
                value={data.algemeen.inspector.postcode || ''}
                onChange={(e) => onChange('algemeen.inspector.postcode', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('plaats', t('general.plaats') || 'Plaats')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('plaats')}`}
                value={data.algemeen.inspector.plaats || ''}
                onChange={(e) => onChange('algemeen.inspector.plaats', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldGroup label={renderLabelWithFlags('telefoon', t('bewoner.telefoon') || 'Telefoonnummer')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('telefoon')}`}
                value={data.algemeen.inspector.telefoon || ''}
                onChange={(e) => onChange('algemeen.inspector.telefoon', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('email', t('bewoner.email') || 'E-mailadres')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('email')}`}
                value={data.algemeen.inspector.email || ''}
                onChange={(e) => onChange('algemeen.inspector.email', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldGroup label={renderLabelWithFlags('certificaathouder', t('inspector.certificaathouder') || 'Certificate Number')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('certificaathouder')}`}
                value={data.algemeen.inspector.certificaathouder || ''}
                onChange={(e) => onChange('algemeen.inspector.certificaathouder', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('gebruiker', t('inspector.gebruiker') || 'Certificate Holder')}>
              <input
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('gebruiker')}`}
                value={data.algemeen.inspector.gebruiker || ''}
                onChange={(e) => onChange('algemeen.inspector.gebruiker', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldGroup label={renderLabelWithFlags('opnamedatum', t('inspector.opnamedatum') || 'Opnamedatum')}>
              <input
                type="date"
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('opnamedatum')}`}
                value={data.algemeen.inspector.opnamedatum || ''}
                onChange={(e) => onChange('algemeen.inspector.opnamedatum', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('invoerdatum', t('inspector.invoerdatum') || 'Invoerdatum')}>
              <input
                type="date"
                className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('invoerdatum')}`}
                value={data.algemeen.inspector.invoerdatum || ''}
                onChange={(e) => onChange('algemeen.inspector.invoerdatum', e.target.value)}
              />
            </FieldGroup>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
};

// 3. BID Intern View
export const BIDInternView: React.FC<IdentificatieViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const { getFieldBorder, renderLabelWithFlags } = useInspectorFlags(data.clientId, data.algemeen.field_flags || '', onChange);

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      {/* Title Header */}
      <div className="pb-2">
        <h1 className="text-3xl font-black text-on-background tracking-tight flex items-center gap-2">
          <span className="text-on-surface-variant/40 font-normal">{t('nav.identificatie') || 'Identificatie'}</span>
          <span className="text-on-surface-variant/40 font-normal text-xl">/</span>
          <span>{t('nav.bidIntern') || 'BID intern'}</span>
        </h1>
      </div>

      <CollapsibleSection title={t('bidIntern.title') || 'BID Intern'}>
        <div className="grid grid-cols-1 gap-y-3.5">
          <FieldGroup label={renderLabelWithFlags('bid_fullName', t('bidIntern.fullName') || 'Volledige naam')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bid_fullName')}`}
              value={data.algemeen.bidIntern.fullName || ''}
              onChange={(e) => onChange('algemeen.bidIntern.fullName', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('bid_phoneNumber', t('bidIntern.phoneNumber') || 'Telefoonnummer')}>
            <input
              type="tel"
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bid_phoneNumber')}`}
              value={data.algemeen.bidIntern.phoneNumber || ''}
              onChange={(e) => onChange('algemeen.bidIntern.phoneNumber', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('bid_email', t('bidIntern.email') || 'E-mailadres')}>
            <input
              type="email"
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bid_email')}`}
              value={data.algemeen.bidIntern.email || ''}
              onChange={(e) => onChange('algemeen.bidIntern.email', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={renderLabelWithFlags('bid_contactAddress', t('bidIntern.contactAddress') || 'Contactadres')}>
            <input
              className={`bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border border-transparent transition-all font-semibold ${getFieldBorder('bid_contactAddress')}`}
              value={data.algemeen.bidIntern.contactAddress || ''}
              onChange={(e) => onChange('algemeen.bidIntern.contactAddress', e.target.value)}
            />
          </FieldGroup>
        </div>
      </CollapsibleSection>
    </div>
  );
};
