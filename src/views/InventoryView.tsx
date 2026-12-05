import React, { useState, useEffect } from 'react';
import { Search, Filter, Trash2, ArrowRight, Home, MapPin, Building, Calendar, Clock, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { auditService } from '../services/auditService';

interface AuditItem {
  id: string;
  address: string;
  city: string;
  projectID: string;
  owner: string;
  date: Date;
}

interface InventoryViewProps {
  userProfile: User | null;
  onStartAudit: (id: string) => void;
}

const InventoryView: React.FC<InventoryViewProps> = ({ userProfile, onStartAudit }) => {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<'all' | 'week' | 'month' | '3months'>('all');
  const [audits, setAudits] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAudits = async () => {
      try {
        setLoading(true);
        const data = await auditService.getAudits();
        const mapped: AuditItem[] = data.map((audit: any) => ({
          id: audit.id,
          address: audit.buildingDetails?.adres || 'Hoofdstraat 123',
          city: audit.buildingDetails?.plaats || 'Amsterdam',
          projectID: audit.id === 'audit-1111-2222-3333' ? 'PRJ-2026-01' :
                     audit.id === 'audit-2222-3333-4444' ? 'PRJ-2026-02' :
                     audit.id === 'audit-3333-4444-5555' ? 'PRJ-2026-03' :
                     audit.id === 'audit-4444-5555-6666' ? 'PRJ-2026-04' :
                     audit.id === 'audit-5555-6666-7777' ? 'PRJ-2026-05' :
                     `PRJ-2026-${audit.id.substring(0, 4).toUpperCase()}`,
          owner: audit.client?.fullName || 'Onbekend',
          date: audit.inspectionDate ? new Date(audit.inspectionDate) : new Date(audit.createdAt || Date.now())
        }));
        setAudits(mapped);
      } catch (err: any) {
        setError(err.message || 'Kon projectenlijst niet laden');
      } finally {
        setLoading(false);
      }
    };
    fetchAudits();
  }, []);
  
  // Dropdown states
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  
  const handleDeleteAudit = async (auditId: string) => {
    if (window.confirm(t('inventory.confirmDelete') || 'Weet je zeker dat je deze audit wilt verwijderen? Dit kan niet ongedaan worden gemaakt.')) {
      try {
        await auditService.deleteAudit(auditId);
        setAudits(prev => prev.filter(a => a.id !== auditId));
      } catch (err: any) {
        alert('Failed to delete audit: ' + (err.message || String(err)));
      }
    }
  };
  const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState(false);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCity(null);
    setTimeFilter('all');
    setIsCityDropdownOpen(false);
    setIsTimeDropdownOpen(false);
  };

  const filteredAudits = audits.filter(audit => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      audit.address.toLowerCase().includes(term) ||
      audit.city.toLowerCase().includes(term) ||
      audit.projectID.toLowerCase().includes(term) ||
      audit.owner.toLowerCase().includes(term);
    
    const matchesCity = selectedCity ? audit.city === selectedCity : true;

    // Time filter logic
    const now = new Date();
    // Reset time components for accurate date comparisons
    const auditTime = audit.date.getTime();
    
    let matchesTime = true;
    if (timeFilter === 'week') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(now.getDate() - 7);
      matchesTime = auditTime >= oneWeekAgo.getTime();
    } else if (timeFilter === 'month') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setDate(now.getDate() - 30);
      matchesTime = auditTime >= oneMonthAgo.getTime();
    } else if (timeFilter === '3months') {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setDate(now.getDate() - 90);
      matchesTime = auditTime >= threeMonthsAgo.getTime();
    }
    
    return matchesSearch && matchesCity && matchesTime;
  });

  const cities = Array.from(new Set(audits.map(a => a.city)));

  const formatDate = (date: Date) => {
    return date.toLocaleDateString(t('common.yes') === 'Ja' ? 'nl-NL' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="flex-1 bg-gray-50/50 p-8 font-sans selection:bg-emerald-500/10 min-h-[calc(100vh-100px)]">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header Title */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="pb-2"
        >
          <h1 className="text-3xl font-black text-[#1e293b] tracking-tight">
            {t('inventory.welcomeBack', { name: userProfile?.full_name || localStorage.getItem('user_name') || 'Gebruiker' })}
          </h1>
        </motion.div>

        {/* Search Bar section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative shadow-xs"
        >
          <input
            type="text"
            className="w-full bg-white border border-gray-200/80 rounded-2xl pl-12 pr-4 py-4 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 shadow-md shadow-gray-100/40 transition-all font-medium"
            placeholder={t('inventory.searchPlaceholder')}
            value={searchTerm}
            onChange={handleSearch}
          />
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400/80 pointer-events-none" />
        </motion.div>

        {/* Filter Toolbar */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-2">
            {/* City Dropdown Selector */}
            <div className="relative">
              <button 
                type="button"
                onClick={() => {
                  setIsCityDropdownOpen(!isCityDropdownOpen);
                  setIsTimeDropdownOpen(false);
                }}
                className={`flex items-center justify-between gap-2 px-4 py-2 border rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer select-none ${
                  selectedCity 
                    ? 'border-[#039be5] bg-[#039be5]/5 text-[#0288d1]' 
                    : 'border-gray-200/80 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{selectedCity || t('inventory.filterCity')}</span>
                <ChevronDown size={13} className={`text-gray-400 transition-transform ${isCityDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isCityDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsCityDropdownOpen(false)} />
                  <div className="absolute left-0 mt-1.5 w-48 bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCity(null);
                        setIsCityDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedCity === null ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                      }`}
                    >
                      {t('inventory.allCities')}
                    </button>
                    {cities.map(city => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          setSelectedCity(city);
                          setIsCityDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                          selectedCity === city ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Vertical Separator */}
            <div className="h-5 w-px bg-gray-200 mx-1 hidden min-[480px]:block" />

            {/* Time Filter Dropdown Selector */}
            <div className="relative">
              <button 
                type="button"
                onClick={() => {
                  setIsTimeDropdownOpen(!isTimeDropdownOpen);
                  setIsCityDropdownOpen(false);
                }}
                className={`flex items-center justify-between gap-2 px-4 py-2 border rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer select-none ${
                  timeFilter !== 'all' 
                    ? 'border-[#039be5] bg-[#039be5]/5 text-[#0288d1]' 
                    : 'border-gray-200/80 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>
                  {timeFilter === 'all' && t('inventory.timeFilterAll')}
                  {timeFilter === 'week' && t('inventory.timeFilterWeek')}
                  {timeFilter === 'month' && t('inventory.timeFilterMonth')}
                  {timeFilter === '3months' && t('inventory.timeFilter3Months')}
                </span>
                <ChevronDown size={13} className={`text-gray-400 transition-transform ${isTimeDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isTimeDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsTimeDropdownOpen(false)} />
                  <div className="absolute left-0 mt-1.5 w-48 bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter('all');
                        setIsTimeDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                        timeFilter === 'all' ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                      }`}
                    >
                      {t('inventory.timeFilterAll')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter('week');
                        setIsTimeDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                        timeFilter === 'week' ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                      }`}
                    >
                      {t('inventory.timeFilterWeek')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter('month');
                        setIsTimeDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                        timeFilter === 'month' ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                      }`}
                    >
                      {t('inventory.timeFilterMonth')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter('3months');
                        setIsTimeDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer ${
                        timeFilter === '3months' ? 'text-[#039be5] bg-[#039be5]/5' : 'text-slate-600'
                      }`}
                    >
                      {t('inventory.timeFilter3Months')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Wis Filters Link */}
          {(searchTerm || selectedCity || timeFilter !== 'all') && (
            <button
              onClick={handleClearFilters}
              type="button"
              className="text-xs font-bold text-[#1b5e20] hover:text-[#2e7d32] transition-colors hover:underline cursor-pointer flex items-center justify-end gap-1 self-end sm:self-auto"
            >
              {t('inventory.clearFilters')}
            </button>
          )}
        </motion.div>

        {/* Property Cards List */}
        <div className="space-y-3.5">
          {loading ? (
            <div className="bg-white border border-gray-200/60 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#039be5] border-t-transparent animate-spin" />
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Projecten laden...</p>
            </div>
          ) : filteredAudits.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white border border-gray-200/60 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3"
            >
              <div className="p-3 bg-gray-50 rounded-full text-gray-400">
                <Home size={28} strokeWidth={1.5} />
              </div>
              <p className="text-sm font-semibold text-gray-500">{t('inventory.noAuditsFound')}</p>
              <button 
                onClick={handleClearFilters}
                className="text-xs font-bold text-[#039be5] hover:underline"
              >
                {t('inventory.resetFilters')}
              </button>
            </motion.div>
          ) : (
            filteredAudits.map((audit, index) => (
              <motion.div
                key={audit.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                className="w-full bg-white border border-gray-200/80 rounded-2xl p-5 hover:border-[#039be5]/30 hover:shadow-lg hover:shadow-gray-100/50 transition-all flex items-center justify-between group shadow-sm"
              >
                <div className="flex items-center gap-4">
                  {/* Decorative Icon */}
                  <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 border border-gray-100 group-hover:bg-[#039be5]/5 group-hover:text-[#039be5] transition-colors">
                    <Building size={18} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-base font-bold text-[#1e293b] tracking-tight leading-snug">
                      {audit.address}, {audit.city}
                    </span>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-gray-400 font-medium flex-wrap">
                      <span className="bg-gray-100 px-2 py-0.5 rounded-sm font-mono text-gray-500 text-[10px]">
                        {audit.projectID}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin size={11} /> {audit.city}
                      </span>
                      <span>•</span>
                      <span>{t('inventory.owner')}: {audit.owner}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-gray-500/80 font-semibold bg-gray-50 px-2 py-0.5 rounded-sm">
                        <Calendar size={11} />
                        {formatDate(audit.date)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Audit trigger button (styled exact color to requested image) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartAudit(audit.id)}
                    className="px-6 py-2 bg-[#2d5a27] hover:bg-[#1f3f1b] hover:scale-[1.02] active:scale-[0.98] transition-all rounded-lg font-bold text-xs text-white border-b-2 border-emerald-950 flex items-center gap-2 cursor-pointer shadow-sm shadow-emerald-900/10 uppercase tracking-wider shrink-0"
                  >
                    <span>{t('inventory.startAudit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAudit(audit.id)}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-all flex items-center justify-center cursor-pointer shadow-sm shadow-red-900/10 active:scale-[0.98]"
                    title={t('inventory.deleteAudit') || 'Audit verwijderen'}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};

export default InventoryView;
