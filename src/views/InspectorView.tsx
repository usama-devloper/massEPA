/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface InspectorViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
}

const InspectorView: React.FC<InspectorViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      <CollapsibleSection title={t('inspector.title')}>
        <div className="grid grid-cols-1 gap-y-3">
          <FieldGroup label={t('inspector.adviseur')}>
            <input 
              className="input-field" 
              value={data.algemeen.inspector.adviseur || ''} 
              onChange={(e) => onChange('algemeen.inspector.adviseur', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('general.adres')}>
            <input 
              className="input-field" 
              value={data.algemeen.inspector.adres || ''} 
              onChange={(e) => onChange('algemeen.inspector.adres', e.target.value)}
            />
          </FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <FieldGroup label={t('general.postcode')}>
              <input 
                className="input-field font-mono" 
                value={data.algemeen.inspector.postcode || ''} 
                onChange={(e) => onChange('algemeen.inspector.postcode', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={t('general.plaats')}>
              <input 
                className="input-field" 
                value={data.algemeen.inspector.plaats || ''} 
                onChange={(e) => onChange('algemeen.inspector.plaats', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FieldGroup label={t('bewoner.telefoon')}>
              <input 
                className="input-field" 
                value={data.algemeen.inspector.telefoon || ''} 
                onChange={(e) => onChange('algemeen.inspector.telefoon', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={t('bewoner.email')}>
              <input 
                className="input-field" 
                value={data.algemeen.inspector.email || ''} 
                onChange={(e) => onChange('algemeen.inspector.email', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FieldGroup label={t('inspector.certificaathouder')}>
              <input 
                className="input-field" 
                value={data.algemeen.inspector.certificaathouder || ''} 
                onChange={(e) => onChange('algemeen.inspector.certificaathouder', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={t('inspector.gebruiker')}>
              <input 
                className="input-field" 
                value={data.algemeen.inspector.gebruiker || ''} 
                onChange={(e) => onChange('algemeen.inspector.gebruiker', e.target.value)}
              />
            </FieldGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FieldGroup label={t('inspector.opnamedatum')}>
              <input 
                type="date"
                className="input-field" 
                value={data.algemeen.inspector.opnamedatum || ''} 
                onChange={(e) => onChange('algemeen.inspector.opnamedatum', e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label={t('inspector.invoerdatum')}>
              <input 
                type="date"
                className="input-field" 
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

export default InspectorView;
