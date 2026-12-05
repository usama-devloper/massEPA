/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Filter, Home, MapPin, Database, Edit } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { auditService } from '../services/auditService';

interface BuildingDetailsRow {
  auditId: string;
  adres: string;
  postcode: string;
  plaats: string;
  bouwjaar: string;
  gebouwtype: string;
  subtype: string;
  bouwfase: string;
  opname: string;
}

interface BuildingDetailsManagementViewProps {
  onStartAudit: (id: string) => void;
}

const BuildingDetailsManagementView: React.FC<BuildingDetailsManagementViewProps> = ({ onStartAudit }) => {
  const { t } = useLanguage();
  const [rows, setRows] = useState<BuildingDetailsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedSubtype, setSelectedSubtype] = useState('');

  useEffect(() => {
    const fetchBuildingDetails = async () => {
      try {
        setLoading(true);
        const auditsData = await auditService.getAudits();
        
        const mapped = auditsData.map((audit: any) => {
          const bd = audit.buildingDetails || {};
          return {
            auditId: audit.id,
            adres: bd.adres || 'Onbekend',
            postcode: bd.postcode || '0000 AA',
            plaats: bd.plaats || 'Onbekend',
            bouwjaar: bd.bouwjaar || 'Onbekend',
            gebouwtype: bd.gebouwtype || 'Woonhuis',
            subtype: bd.subtype || 'Eengezinswoning',
            bouwfase: bd.bouwfase || 'Bestaande bouw',
            opname: bd.opname || 'Basisopname'
          };
        });
        setRows(mapped);
      } catch (err: any) {
        setError(err.message || 'Kon gebouwgegevens niet laden');
      } finally {
        setLoading(false);
      }
    };
    fetchBuildingDetails();
  }, []);

  // Unique lists for filters
  const cities = Array.from(new Set(rows.map(r => r.plaats))).filter(Boolean).sort();
  const types = Array.from(new Set(rows.map(r => r.gebouwtype))).filter(Boolean).sort();
  const subtypes = Array.from(new Set(rows.map(r => r.subtype))).filter(Boolean).sort();

  // Helper to translate Dutch database values to English if locale is English
  const translateDbValue = (val: string) => {
    if (!val) return val;
    const strVal = val.trim();
    const mapping: Record<string, string> = {
      'Bestaande bouw': t('general.options.bestaandeBouw') || 'Bestaande bouw',
      'Nieuwbouw': t('general.options.nieuwbouw') || 'Nieuwbouw',
      'Renovatie': t('general.options.renovatie') || 'Renovatie',
      'Basisopname': t('general.options.basisopname') || 'Basisopname',
      'Detailopname': t('general.options.detailopname') || 'Detailopname',
      'Woonhuis': t('general.options.woonhuis') || 'Woonhuis',
      'Woongebouw': t('general.options.woongebouw') || 'Woongebouw',
      'Woonwagen': t('general.options.woonwagen') || 'Woonwagen',
      'Tussenwoning': t('general.options.tussenwoning') || 'Tussenwoning',
      'Hoekwoning': t('general.options.hoekwoning') || 'Hoekwoning',
      'Eindwoning': t('general.options.eindwoning') || 'Eindwoning',
      'Twee-onder-één-kap': t('general.options.tweeOnderEenKap') || 'Twee-onder-één-kap',
      'Vrijstaande woning': t('general.options.vrijstaand') || 'Vrijstaande woning',
      'Eengezinswoning': t('general.options.eengezinswoning') || 'Eengezinswoning'
    };
    return mapping[strVal] !== undefined ? mapping[strVal] : val;
  };

  // Filter logic
  const filteredRows = rows.filter(row => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      row.adres.toLowerCase().includes(term) ||
      row.plaats.toLowerCase().includes(term) ||
      row.postcode.toLowerCase().includes(term);
      
    const matchesCity = selectedCity ? row.plaats === selectedCity : true;
    const matchesType = selectedType ? row.gebouwtype === selectedType : true;
    const matchesSubtype = selectedSubtype ? row.subtype === selectedSubtype : true;
    
    return matchesSearch && matchesCity && matchesType && matchesSubtype;
  });

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCity('');
    setSelectedType('');
    setSelectedSubtype('');
  };

  return (
    <div className="animate-in fade-in duration-500 space-y-6">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">
            {t('buildingManagement.title') || 'Gebouwbeheer Overzicht'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {t('buildingManagement.subtitle') || 'Overzicht van geconsolideerde gebouwgegevens over alle dossiers.'}
          </p>
        </div>
        <div className="p-2 bg-[#039be5]/10 rounded-full text-[#039be5]">
          <Database size={20} />
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white border border-gray-200 rounded-sm shadow-xs p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
            <input
              type="text"
              placeholder={t('buildingManagement.searchPlaceholder') || 'Zoek op adres, plaats, postcode...'}
              className="input-field pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* City Filter */}
          <select
            className="input-field font-sans"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
          >
            <option value="">{t('buildingManagement.cityFilter') || 'Alle steden'}</option>
            {cities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>

          {/* Building Type Filter */}
          <select
            className="input-field font-sans"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="">{t('buildingManagement.typeFilter') || 'Alle gebouwtypen'}</option>
            {types.map(type => (
              <option key={type} value={type}>{translateDbValue(type)}</option>
            ))}
          </select>

          {/* Subtype Filter */}
          <select
            className="input-field font-sans"
            value={selectedSubtype}
            onChange={(e) => setSelectedSubtype(e.target.value)}
          >
            <option value="">{t('buildingManagement.subtypeFilter') || 'Alle subtypes'}</option>
            {subtypes.map(subtype => (
              <option key={subtype} value={subtype}>{translateDbValue(subtype)}</option>
            ))}
          </select>
        </div>

        {/* Clear Filters Button */}
        {(searchTerm || selectedCity || selectedType || selectedSubtype) && (
          <div className="flex justify-end">
            <button
              onClick={handleClearFilters}
              className="text-xs text-gray-500 hover:text-primary font-semibold flex items-center gap-1.5"
            >
              <Filter size={12} />
              {t('common.clearFilters') || 'Filters wissen'}
            </button>
          </div>
        )}
      </div>

      {/* Main Grid Table */}
      {loading ? (
        <div className="bg-white border border-gray-200 rounded-sm shadow-xs p-8 text-center text-gray-500 text-xs">
          {t('common.loading') || 'Laden...'}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-sm p-4 text-xs text-red-700">
          {error}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-sm shadow-xs p-8 text-center text-gray-400 text-xs">
          {t('buildingManagement.noResults') || 'Geen gebouwgegevens gevonden.'}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-sm shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    {t('buildingManagement.address') || 'Adres'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    {t('buildingManagement.postcode') || 'Postcode'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    {t('buildingManagement.city') || 'Plaats'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider text-center">
                    {t('buildingManagement.yearBuilt') || 'Bouwjaar'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    {t('buildingManagement.buildingType') || 'Gebouwtype'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    {t('buildingManagement.subtype') || 'Subtype'}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider text-center">
                    {t('common.actions') || 'Acties'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRows.map((row) => (
                  <tr key={row.auditId} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-4 py-3 text-[13px] font-medium text-gray-900">
                      <div className="flex items-center gap-2">
                        <Home size={14} className="text-gray-400 group-hover:text-primary transition-colors" />
                        <span>{row.adres}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-gray-600 font-mono">
                      {row.postcode}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={12} className="text-gray-400" />
                        <span>{row.plaats}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-gray-600 text-center font-mono">
                      {row.bouwjaar}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-gray-600">
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-sm text-[11px] font-semibold border border-gray-200">
                        {translateDbValue(row.gebouwtype)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-gray-600">
                      {translateDbValue(row.subtype)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => onStartAudit(row.auditId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary text-white text-[11px] font-bold rounded-sm hover:bg-primary/95 transition-all shadow-xs cursor-pointer"
                      >
                        <Edit size={12} />
                        <span>{t('common.edit') || 'Bewerken'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BuildingDetailsManagementView;
