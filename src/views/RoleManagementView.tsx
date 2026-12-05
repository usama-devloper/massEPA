import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Shield, 
  X, 
  AlertCircle, 
  Loader2, 
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { roleService } from '../services/roleService';
import { Role } from '../types';
import { useLanguage } from '../context/LanguageContext';

const SYSTEM_ROLES = ["ADMIN", "BACK_OFFICE", "INSPECTOR", "BID_INTERN", "CLIENT"];

const RoleManagementView: React.FC = () => {
  const { t } = useLanguage();

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await roleService.getRoles();
      setRoles(data);
    } catch (err: any) {
      setError(err.message || 'Kon de rollenlijst niet laden.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleOpenAddModal = () => {
    setEditingRole(null);
    setRoleName('');
    setDescription('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (role: Role) => {
    if (SYSTEM_ROLES.includes(role.name)) {
      alert(t('roleManagement.systemRoleError') || 'Systeemrollen kunnen niet worden gewijzigd.');
      return;
    }
    setEditingRole(role);
    setRoleName(role.name);
    setDescription(role.description || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!editingRole && !roleName.trim()) {
      setFormError(t('roleManagement.nameRequired') || 'Rolnaam is verplicht');
      return;
    }

    setSubmitting(true);
    try {
      if (editingRole) {
        await roleService.updateRole(editingRole.id, { description });
        showSuccess(t('roleManagement.saveSuccess') || 'Rol succesvol opgeslagen.');
      } else {
        await roleService.createRole({ name: roleName.toUpperCase(), description });
        showSuccess(t('roleManagement.saveSuccess') || 'Rol succesvol opgeslagen.');
      }
      setIsModalOpen(false);
      fetchRoles();
    } catch (err: any) {
      setFormError(err.message || 'Er is een fout opgetreden bij het opslaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    if (SYSTEM_ROLES.includes(deleteTarget.name)) {
      setError(t('roleManagement.systemRoleError') || 'Systeemrollen kunnen niet worden verwijderd.');
      setDeleteTarget(null);
      return;
    }
    
    setDeleting(true);
    setError(null);
    try {
      await roleService.deleteRole(deleteTarget.id);
      showSuccess(t('roleManagement.deleteSuccess') || 'Rol succesvol verwijderd.');
      setDeleteTarget(null);
      fetchRoles();
    } catch (err: any) {
      setError(err.message || 'Kon rol niet verwijderen.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredRoles = roles.filter(role => {
    const searchString = `${role.name} ${role.description || ''}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  const getRoleBadgeStyle = (name: string) => {
    switch (name) {
      case 'ADMIN':
        return 'bg-red-50 text-red-700 border border-red-200/80';
      case 'BACK_OFFICE':
        return 'bg-purple-50 text-purple-700 border border-purple-200/80';
      case 'INSPECTOR':
        return 'bg-sky-50 text-sky-700 border border-sky-200/80';
      case 'BID_INTERN':
        return 'bg-amber-50 text-amber-700 border border-amber-200/80';
      case 'CLIENT':
        return 'bg-gray-50 text-gray-600 border border-gray-200/80';
      default:
        return 'bg-teal-50 text-teal-700 border border-teal-200/80';
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(t('common.yes') === 'Ja' ? 'nl-NL' : 'en-US', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans select-none animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2.5">
            <Shield className="text-[#039be5] w-7 h-7" />
            {t('roleManagement.title') || 'Rollenbeheer'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {t('roleManagement.subtitle') || 'Beheer de rollen en bijbehorende machtigingen'}
          </p>
        </div>
        
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#039be5] hover:bg-[#0288d1] active:scale-[0.98] text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all shadow-xs cursor-pointer font-sans"
        >
          <Plus size={15} />
          <span>{t('roleManagement.addRole') || 'Rol Toevoegen'}</span>
        </button>
      </div>

      {/* Global Success / Error banners */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2.5 shadow-sm"
          >
            <Check size={14} className="text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-800 text-xs font-semibold flex items-center gap-2.5 shadow-sm"
          >
            <AlertCircle size={14} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
        <div className="relative w-full md:max-w-md">
          <input
            type="text"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#039be5] focus:bg-white transition-all font-medium"
            placeholder={t('roleManagement.searchPlaceholder') || 'Zoek op rolnaam...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Roles list table */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-[#039be5] w-8 h-8" />
            <span className="text-xs text-slate-400 font-medium">Rollen laden uit database...</span>
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
              <Shield size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-500">{t('roleManagement.noRoles') || 'Geen rollen gevonden.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">{t('roleManagement.table.name') || 'Rolnaam'}</th>
                  <th className="py-3 px-5">{t('roleManagement.table.description') || 'Beschrijving'}</th>
                  <th className="py-3 px-5">{t('roleManagement.table.created') || 'Aangemaakt'}</th>
                  <th className="py-3 px-5 text-right">{t('roleManagement.table.actions') || 'Acties'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoles.map((role) => {
                  const isSystem = SYSTEM_ROLES.includes(role.name);
                  return (
                    <tr 
                      key={role.id} 
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="py-3 px-5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight uppercase ${getRoleBadgeStyle(role.name)}`}>
                          {role.name}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-600 font-medium">
                        {role.description || <em className="text-slate-450 text-[11px] font-normal italic">Geen beschrijving</em>}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-550 font-mono">
                        {formatDate(role.created_at)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditModal(role)}
                            disabled={isSystem}
                            className={`p-1.5 rounded-lg transition-all ${
                              isSystem
                                ? 'text-slate-200 cursor-not-allowed'
                                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                            }`}
                            title={isSystem ? 'Systeemrollen kunnen niet worden bewerkt' : (t('roleManagement.editTooltip') || 'Bewerken')}
                          >
                            <Edit size={14} />
                          </button>
                          
                          <button
                            onClick={() => setDeleteTarget(role)}
                            disabled={isSystem}
                            className={`p-1.5 rounded-lg transition-all ${
                              isSystem 
                                ? 'text-slate-200 cursor-not-allowed' 
                                : 'text-slate-400 hover:text-red-650 hover:bg-red-50 cursor-pointer'
                            }`}
                            title={isSystem ? 'Systeemrollen kunnen niet worden verwijderd' : (t('roleManagement.deleteTooltip') || 'Verwijderen')}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Role sliding drawer */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-end font-sans">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black cursor-pointer"
              onClick={() => setIsModalOpen(false)}
            />

            {/* Modal Body */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-md h-full bg-white shadow-2xl flex flex-col z-10 border-l border-slate-200"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm tracking-tight flex items-center gap-2">
                    <Shield size={16} className="text-[#039be5]" />
                    {editingRole ? t('roleManagement.modalEditTitle') : t('roleManagement.modalAddTitle')}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {editingRole ? 'Bewerk de beschrijving van de rol.' : 'Maak een nieuwe rol aan in de database.'}
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 hover:bg-slate-200/60 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-800 text-xs font-semibold flex items-start gap-2.5">
                    <AlertCircle size={14} className="text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Role Name */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {t('roleManagement.nameLabel') || 'Rolnaam'} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingRole}
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="bijv. AUDITOR"
                    className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white disabled:bg-slate-50 disabled:text-slate-400 uppercase font-mono"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {t('roleManagement.descLabel') || 'Beschrijving'}
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Voer de omschrijving van de rol in..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                  />
                </div>
              </form>

              {/* Form Footer */}
              <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50/50">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-md text-slate-500 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 transition-all cursor-pointer font-sans"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-5 py-2 bg-[#039be5] hover:bg-[#0288d1] disabled:bg-[#039be5]/60 text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs font-sans"
                >
                  {submitting && <Loader2 className="animate-spin w-3.5 h-3.5" />}
                  <span>{editingRole ? t('common.save') : t('roleManagement.addRole')}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center font-sans">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black cursor-pointer"
              onClick={() => setDeleteTarget(null)}
            />

            {/* Confirmation Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white max-w-sm w-full mx-4 rounded-xl border border-slate-200 overflow-hidden shadow-2xl p-6 z-10 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-50 text-red-600 rounded-full flex items-center justify-center border border-red-100/50 shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">{t('roleManagement.deleteConfirmTitle') || 'Rol verwijderen'}</h4>
                  <p className="text-[10px] text-slate-400 font-semibold">Deze actie kan niet ongedaan worden gemaakt.</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                {t('roleManagement.deleteConfirmDesc', { name: deleteTarget.name }) || `Weet u zeker dat u de rol "${deleteTarget.name}" wilt verwijderen?`}
              </p>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 border border-slate-200 rounded-md text-slate-500 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 transition-all cursor-pointer font-sans"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-600/60 text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs font-sans"
                >
                  {deleting && <Loader2 className="animate-spin w-3.5 h-3.5" />}
                  <span>{t('roleManagement.deleteConfirmButton') || 'Rol verwijderen'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default RoleManagementView;
