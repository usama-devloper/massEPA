/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface BIDInternViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
}

const BIDInternView: React.FC<BIDInternViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      <CollapsibleSection title={t('bidIntern.title')}>
        <div className="grid grid-cols-1 gap-y-3">
          <FieldGroup label={t('bidIntern.fullName')}>
            <input 
              className="input-field"
              value={data.algemeen.bidIntern.fullName || ''}
              onChange={(e) => onChange('algemeen.bidIntern.fullName', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('bidIntern.phoneNumber')}>
            <input 
              type="tel"
              className="input-field"
              value={data.algemeen.bidIntern.phoneNumber || ''}
              onChange={(e) => onChange('algemeen.bidIntern.phoneNumber', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('bidIntern.email')}>
            <input 
              type="email"
              className="input-field"
              value={data.algemeen.bidIntern.email || ''}
              onChange={(e) => onChange('algemeen.bidIntern.email', e.target.value)}
            />
          </FieldGroup>
          <FieldGroup label={t('bidIntern.contactAddress')}>
            <input 
              className="input-field"
              value={data.algemeen.bidIntern.contactAddress || ''}
              onChange={(e) => onChange('algemeen.bidIntern.contactAddress', e.target.value)}
            />
          </FieldGroup>
        </div>
      </CollapsibleSection>
    </div>
  );
};

export default BIDInternView;
