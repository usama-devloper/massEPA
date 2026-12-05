/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface BewonerViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
}

const BewonerView: React.FC<BewonerViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      <CollapsibleSection title={t('bewoner.title')}>
        <div className="grid grid-cols-1 gap-y-3">
          <FieldGroup label={t('bewoner.persoon')}>
            <input 
              className="input-field" 
              value={data.algemeen.bewoner.persoon || ''} 
              onChange={(e) => onChange('algemeen.bewoner.persoon', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('bewoner.telefoon')}>
            <input 
              type="tel"
              className="input-field" 
              value={data.algemeen.bewoner.telefoon || ''} 
              onChange={(e) => onChange('algemeen.bewoner.telefoon', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('bewoner.email')}>
            <input 
              type="email"
              className="input-field" 
              value={data.algemeen.bewoner.email || ''} 
              onChange={(e) => onChange('algemeen.bewoner.email', e.target.value)}
            />
          </FieldGroup>
          
          <div className="h-4" />
          <div className="flex justify-between items-center border-t border-gray-100 pt-4">
             <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">{t('bewoner.addressInfo')}</h3>
             <button 
              onClick={() => {
                onChange('algemeen.bewoner.adres', data.algemeen.woning.adres);
                onChange('algemeen.bewoner.postcode', data.algemeen.woning.postcode);
                onChange('algemeen.bewoner.plaats', data.algemeen.woning.plaats);
              }}
              className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>{t('bewoner.copyAddress')}</span>
            </button>
          </div>

          <FieldGroup label={t('general.adres')}>
            <input 
              className="input-field" 
              value={data.algemeen.bewoner.adres || ''} 
              onChange={(e) => onChange('algemeen.bewoner.adres', e.target.value)}
            />
          </FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <FieldGroup label={t('general.postcode')}>
              <input 
                className="input-field" 
                value={data.algemeen.bewoner.postcode || ''} 
                onChange={(e) => onChange('algemeen.bewoner.postcode', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={t('general.plaats')}>
              <input 
                className="input-field" 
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

export default BewonerView;
