import React, { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Edit, 
  Trash2, 
  Search, 
  Shield, 
  Mail, 
  Phone, 
  X, 
  Lock, 
  AlertCircle, 
  Loader2, 
  Check,
  UserCheck,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { userService } from '../services/userService';
import { roleService } from '../services/roleService';
import { User, Role } from '../types';
import { useLanguage } from '../context/LanguageContext';

const UserManagementView: React.FC = () => {
  const { t } = useLanguage();

  // Success and global errors
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Users List & Modal States ---
  const [users, setUsers] = useState<User[]>([]);
  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roles, setRoles] = useState<string[]>(['CLIENT']);
  const [profilePicture, setProfilePicture] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentEmail = localStorage.getItem('user_email');

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Kon de gebruikerslijst niet laden.');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const data = await roleService.getRoles();
      setAvailableRoles(data);
    } catch (err: any) {
      console.error("Failed to load roles list:", err);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // --- User Form Handlers ---
  const handleOpenAddModal = () => {
    setEditingUser(null);
    setEmail('');
    setPassword('');
    setFullName('');
    setPhoneNumber('');
    setRoles(['CLIENT']);
    setProfilePicture('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setEmail(user.email);
    setPassword('');
    setFullName(user.full_name || '');
    setPhoneNumber(user.phone_number || '');
    
    const userRoles = user.role.split(',').map(r => r.trim()).filter(Boolean);
    setRoles(userRoles.length > 0 ? userRoles : ['CLIENT']);
    
    setProfilePicture(user.profile_picture || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email) {
      setFormError(t('userManagement.emailRequired'));
      return;
    }

    if (!editingUser && !password) {
      setFormError(t('userManagement.passwordRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const roleStr = roles.join(',');
      if (editingUser) {
        const updatePayload: any = {
          email,
          full_name: fullName,
          phone_number: phoneNumber,
          role: roleStr,
          profile_picture: profilePicture,
        };
        if (password.trim() !== '') {
          updatePayload.password = password;
        }
        await userService.updateUser(editingUser.id, updatePayload);
        showSuccess(t('userManagement.saveSuccess', { name: fullName || email }));
      } else {
        const createPayload = {
          email,
          password,
          full_name: fullName,
          phone_number: phoneNumber,
          role: roleStr,
          profile_picture: profilePicture,
        };
        await userService.createUser(createPayload);
        showSuccess(t('userManagement.saveSuccess', { name: fullName || email }));
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      setFormError(err.message || 'Er is een fout opgetreden bij het opslaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await userService.deleteUser(deleteTarget.id);
      showSuccess(t('userManagement.deleteSuccess', { name: deleteTarget.full_name || deleteTarget.email }));
      setDeleteTarget(null);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Kon gebruiker niet verwijderen.');
    } finally {
      setDeleting(false);
    }
  };

  // --- Filtering Logic ---
  const filteredUsers = users.filter(user => {
    const searchString = `${user.email} ${user.full_name || ''} ${user.phone_number || ''}`.toLowerCase();
    const matchesSearch = searchString.includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'ALL' ? true : user.role.split(',').map(r => r.trim()).includes(selectedRole);
    return matchesSearch && matchesRole;
  });

  // --- UI Helpers ---
  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-50 text-red-700 border border-red-200/80';
      case 'BACK_OFFICE':
        return 'bg-purple-50 text-purple-700 border border-purple-200/80';
      case 'INSPECTOR':
        return 'bg-sky-50 text-sky-700 border border-sky-200/80';
      case 'BID_INTERN':
        return 'bg-amber-50 text-amber-700 border border-amber-200/80';
      case 'CLIENT':
      default:
        return 'bg-gray-50 text-gray-600 border border-gray-200/80';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return t('userManagement.roleAdmin') || 'Admin';
      case 'BACK_OFFICE':
        return t('userManagement.roleBackOffice') || 'Beheerder';
      case 'INSPECTOR':
        return t('userManagement.roleInspector') || 'EPA-Adviseur';
      case 'BID_INTERN':
        return t('userManagement.roleBidIntern') || 'Medewerker';
      case 'CLIENT':
        return t('userManagement.roleClient') || 'Klant';
      default:
        return role;
    }
  };

  const getRoleOptionLabel = (roleName: string, description?: string) => {
    switch (roleName) {
      case 'CLIENT':
        return 'Client (Klant)';
      case 'INSPECTOR':
        return 'Inspector (EPA-Adviseur)';
      case 'BID_INTERN':
        return 'BID Intern (Medewerker)';
      case 'BACK_OFFICE':
        return 'Back Office (Beheerder)';
      case 'ADMIN':
        return 'Admin (Administrator)';
      default:
        return description ? `${roleName} (${description})` : roleName;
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
            {t('userManagement.title') || 'Gebruikersbeheer'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {t('userManagement.subtitle') || 'Beheer de geregistreerde gebruikers en hun rollen'}
          </p>
        </div>
        
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#039be5] hover:bg-[#0288d1] active:scale-[0.98] text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all shadow-xs cursor-pointer font-sans"
        >
          <UserPlus size={15} />
          <span>{t('userManagement.addUser') || 'Gebruiker Toevoegen'}</span>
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
            placeholder={t('userManagement.searchPlaceholder') || 'Zoek op naam, e-mail...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-start md:justify-end">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-2">{t('userManagement.filterRole') || 'Rol'}:</span>
          {['ALL', ...availableRoles.map(r => r.name)].map((roleKey) => (
            <button
              key={roleKey}
              onClick={() => setSelectedRole(roleKey)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                selectedRole === roleKey 
                  ? 'bg-[#039be5]/10 text-[#0288d1] border-[#039be5]/30' 
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              {roleKey === 'ALL' ? (t('userManagement.filterAll') || 'Alle') : getRoleLabel(roleKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Users list table */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-[#039be5] w-8 h-8" />
            <span className="text-xs text-slate-400 font-medium">Gebruikers laden uit database...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
              <UserCheck size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-500">{t('userManagement.noUsers') || 'Geen gebruikers gevonden.'}</p>
            <button
              onClick={() => { setSearchTerm(''); setSelectedRole('ALL'); }}
              className="text-xs font-bold text-[#039be5] hover:underline"
            >
              {t('userManagement.resetFilters') || 'Zoekfilter wissen'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">{t('userManagement.table.name') || 'Naam'}</th>
                  <th className="py-3 px-5">{t('userManagement.table.role') || 'Rol'}</th>
                  <th className="py-3 px-5">{t('userManagement.table.contact') || 'Contact'}</th>
                  <th className="py-3 px-5">{t('userManagement.table.created') || 'Geregistreerd'}</th>
                  <th className="py-3 px-5 text-right">{t('userManagement.table.actions') || 'Acties'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr 
                    key={user.id} 
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200/50 text-slate-500 flex items-center justify-center overflow-hidden font-bold text-xs shrink-0 shadow-inner">
                          {user.profile_picture ? (
                            <img src={user.profile_picture} alt="Avatar" className="w-full h-full object-cover" />
                          ) : (
                            (user.full_name || user.email).substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-slate-800 text-[13px] truncate">
                            {user.full_name || <em className="text-slate-400 text-xs">{t('userManagement.nameUnknown') || 'Naam onbekend'}</em>}
                          </span>
                          {user.email === currentEmail && (
                            <span className="text-[9px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded-sm self-start mt-0.5 border border-slate-200/40">
                              {t('common.you') || 'U'}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex flex-wrap gap-1">
                        {user.role.split(',').map(r => {
                          const trimmed = r.trim();
                          if (!trimmed) return null;
                          return (
                            <span key={trimmed} className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold tracking-tight capitalize ${getRoleBadgeStyle(trimmed)}`}>
                              {getRoleLabel(trimmed)}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex flex-col gap-0.5 text-xs text-slate-500 font-medium">
                        <span className="flex items-center gap-1.5">
                          <Mail size={11} className="text-slate-400" />
                          <a href={`mailto:${user.email}`} className="hover:text-[#039be5] transition-colors">{user.email}</a>
                        </span>
                        {user.phone_number && (
                          <span className="flex items-center gap-1.5">
                            <Phone size={11} className="text-slate-400" />
                            <span>{user.phone_number}</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-500 font-mono">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEditModal(user)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                          title={t('userManagement.editTooltip') || 'Bewerken'}
                        >
                          <Edit size={14} />
                        </button>
                        
                        <button
                          onClick={() => setDeleteTarget(user)}
                          disabled={user.email === currentEmail}
                          className={`p-1.5 rounded-lg transition-all ${
                            user.email === currentEmail 
                              ? 'text-slate-200 cursor-not-allowed' 
                              : 'text-slate-400 hover:text-red-650 hover:bg-red-50 cursor-pointer'
                          }`}
                          title={user.email === currentEmail ? (t('userManagement.deleteOwnError') || 'U kunt uzelf niet verwijderen') : (t('userManagement.deleteTooltip') || 'Verwijderen')}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Users sliding drawer */}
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
                    <UserPlus size={16} className="text-[#039be5]" />
                    {editingUser ? t('userManagement.modalEditTitle') : t('userManagement.modalAddTitle')}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {editingUser ? 'Pas de gegevens van de gebruiker aan.' : 'Registreer een nieuwe gebruiker op het platform.'}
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

                {/* Profile Picture / Photo field */}
                <div className="flex flex-col items-center justify-center pb-3 border-b border-slate-100">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 self-start">
                    {t('userManagement.avatarLabel') || 'Profielfoto'}
                  </label>
                  <div className="relative group w-16 h-16 rounded-full border-2 border-slate-200 overflow-hidden cursor-pointer shadow-xs hover:border-[#039be5] transition-all">
                    {profilePicture ? (
                      <img src={profilePicture} alt="User Profile" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-slate-50 text-slate-400 flex items-center justify-center text-xl font-bold font-sans">
                        {fullName ? fullName.substring(0, 1).toUpperCase() : 'U'}
                      </div>
                    )}
                    
                    <label className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center text-[9px] text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <Camera size={14} className="mb-0.5" />
                      <span className="font-semibold text-[8px] uppercase tracking-wide">{t('profile.avatarChange')}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) {
                            setFormError(t('profile.avatarSizeError'));
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setProfilePicture(event.target?.result as string);
                          };
                          reader.readAsDataURL(file);
                        }} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                  {profilePicture && (
                    <button 
                      type="button" 
                      onClick={() => setProfilePicture('')}
                      className="text-[9px] font-semibold text-red-500 hover:text-red-700 mt-1 transition-colors cursor-pointer"
                    >
                      {t('profile.avatarRemove')}
                    </button>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {t('profile.email')} *
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voorbeeld@mail.com"
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                    <Mail size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {editingUser ? t('userManagement.passwordHintEdit') : t('userManagement.passwordHintAdd')}
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required={!editingUser}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                    <Lock size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {t('profile.fullName')}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="bijv. Jan Jansen"
                    className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {t('profile.phoneNumber')}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+31612345678"
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white font-mono"
                    />
                    <Phone size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Role selections (Checkboxes) */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {t('userManagement.table.role')} *
                  </label>
                  <div className="space-y-2 border border-slate-200 rounded-md p-3 bg-white">
                    {availableRoles.map((opt) => {
                      const isChecked = roles.includes(opt.name);
                      return (
                        <label key={opt.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setRoles([...roles, opt.name]);
                              } else {
                                // Ensure at least one role is checked
                                if (roles.length > 1) {
                                  setRoles(roles.filter(r => r !== opt.name));
                                } else {
                                  alert('Minimaal één rol is vereist.');
                                }
                              }
                            }}
                            className="rounded border-slate-350 text-[#039be5] focus:ring-[#039be5]/20 h-4 w-4"
                          />
                          <span>{getRoleOptionLabel(opt.name, opt.description)}</span>
                        </label>
                      );
                    })}
                  </div>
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
                  <span>{editingUser ? t('common.save') : t('userManagement.addUser')}</span>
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
                  <h4 className="font-bold text-slate-800 text-sm">{t('userManagement.deleteConfirmTitle')}</h4>
                  <p className="text-[10px] text-slate-400 font-semibold">Deze actie kan niet ongedaan worden gemaakt.</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                {t('userManagement.deleteConfirmDesc', { name: deleteTarget.full_name || deleteTarget.email })}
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
                  <span>{t('userManagement.deleteConfirmButton')}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default UserManagementView;
