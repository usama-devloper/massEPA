import React, { useState } from 'react';
import { Bell, User as UserIcon, Save, LogOut, X, Check, Loader2, Camera, Globe } from 'lucide-react';
import { User, ViewType } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface EditProfileFormProps {
  initialUser: User | null;
  onClose: () => void;
  onSaved: (user: User) => void;
}

const EditProfileForm: React.FC<EditProfileFormProps> = ({ initialUser, onClose, onSaved }) => {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState(initialUser?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(initialUser?.phone_number || '');
  const [email, setEmail] = useState(initialUser?.email || '');
  const [password, setPassword] = useState('');
  
  // Avatar state - loaded from DB (initialUser.profile_picture)
  const [avatar, setAvatar] = useState<string>(initialUser?.profile_picture || '');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError(t('profile.avatarSizeError'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setAvatar(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError(t('profile.emailRequired'));
      return;
    }
    setError('');
    setIsSubmitting(true);

    try {
      const payload: any = {
        full_name: fullName,
        phone_number: phoneNumber,
        email: email,
        profile_picture: avatar, // Persist avatar base64 to DB
      };
      if (password) {
        payload.password = password;
      }
      
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Fout bij het bijwerken van profiel');
      }

      const updatedUser = await response.json();
      setSuccess(true);
      setTimeout(() => {
        onSaved(updatedUser);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Kon profiel niet bijwerken');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-[11px] font-semibold rounded-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-2.5 bg-green-50 border border-green-100 text-green-600 text-[11px] font-semibold rounded-sm flex items-center gap-2">
          <Check size={14} className="text-emerald-600" />
          <span>{t('profile.successUpdate')}</span>
        </div>
      )}

      {/* Avatar Upload */}
      <div className="flex flex-col items-center justify-center pb-2">
        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
          {t('profile.avatarLabel')}
        </label>
        <div className="relative group w-20 h-20 rounded-full border-2 border-slate-200 overflow-hidden cursor-pointer shadow-xs hover:border-[#039be5] transition-all">
          {avatar ? (
            <img src={avatar} alt="Profile Preview" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-slate-50 text-slate-400 flex items-center justify-center text-2xl font-bold">
              {fullName ? fullName.substring(0, 1).toUpperCase() : 'U'}
            </div>
          )}
          
          <label className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
            <Camera size={16} className="mb-0.5" />
            <span className="font-semibold text-[8px] uppercase tracking-wide">{t('profile.avatarChange')}</span>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleAvatarChange} 
              className="hidden" 
            />
          </label>
        </div>
        {avatar && (
          <button 
            type="button" 
            onClick={() => setAvatar('')}
            className="text-[10px] font-semibold text-red-500 hover:text-red-700 mt-1.5 transition-colors cursor-pointer"
          >
            {t('profile.avatarRemove')}
          </button>
        )}
      </div>

      <div>
        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          {t('profile.fullName')}
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={t('profile.fullNamePlaceholder')}
          className="w-full px-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-slate-800"
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          {t('profile.phoneNumber')}
        </label>
        <input
          type="text"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder={t('profile.phoneNumberPlaceholder')}
          className="w-full px-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-slate-800"
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          {t('profile.email')}
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('profile.emailPlaceholder')}
          className="w-full px-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-slate-800"
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          {t('profile.password')}
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('profile.passwordPlaceholder')}
          className="w-full px-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-slate-800"
        />
      </div>

      <div className="pt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border border-gray-200 text-gray-600 rounded-sm font-bold text-xs uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-[#039be5] text-white rounded-sm font-bold text-xs uppercase tracking-wider hover:bg-[#0288d1] transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          {isSubmitting ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <span>{t('common.save')}</span>
          )}
        </button>
      </div>
    </form>
  );
};

interface TopbarProps {
  currentView: ViewType;
  projectAddress: string;
  projectCity: string;
  userProfile: User | null;
  setUserProfile: (user: User | null) => void;
  onLogout: () => void;
  onDataExtracted: (data: any) => void;
  onSave?: () => Promise<void>;
}

export const Topbar: React.FC<TopbarProps> = ({
  currentView,
  projectAddress,
  projectCity,
  userProfile,
  setUserProfile,
  onLogout,
  onDataExtracted,
  onSave
}) => {
  const { locale, setLocale, t } = useLanguage();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);

  const rolesList = userProfile?.role
    ? userProfile.role.split(',').map((r) => r.trim()).filter(Boolean)
    : [];
  const activeRole = userProfile?.active_role || localStorage.getItem('user_role') || 'CLIENT';

  const getRoleLabel = (roleVal: string) => {
    switch (roleVal) {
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
        return roleVal;
    }
  };

  const handleSwitchRole = async (targetRole: string) => {
    setIsSwitchingRole(true);
    try {
      const response = await fetch('/api/auth/switch-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ role: targetRole })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Fout bij het wisselen van rol');
      }

      const data = await response.json();
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user_role', data.role);

      // Fetch profile again to update userProfile state
      const profileResponse = await fetch('/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${data.access_token}`
        }
      });
      
      if (profileResponse.ok) {
        const profile = await profileResponse.json();
        setUserProfile(profile);
      } else {
        setUserProfile(prev => prev ? { ...prev, active_role: data.role as any } : null);
      }
      
      setIsProfileOpen(false);
    } catch (err: any) {
      alert(err.message || 'Kon niet wisselen van rol');
    } finally {
      setIsSwitchingRole(false);
    }
  };

  const handleSaveClick = async () => {
    setIsSaving(true);
    try {
      if (onSave) {
        await onSave();
      } else {
        await new Promise(resolve => setTimeout(resolve, 800));
      }
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (err: any) {
      alert(err.message || t('common.saveError') || 'Fout bij het opslaan van dossier');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10 w-full">
        <div className="flex items-center gap-4">
          {currentView !== 'inventory' ? (
            <>
              <span className="text-[13px] font-medium text-gray-500">{t('topbar.project')}: </span>
              <span className="text-[13px] font-bold text-gray-800">#INS-2024-001 | {projectAddress}, {projectCity}</span>
            </>
          ) : (
            <span className="text-sm font-bold text-[#1e293b]">{t('nav.inventory')}</span>
          )}
        </div>
        
        <div className="flex items-center gap-6">
          {currentView !== 'inventory' && currentView !== 'dashboard' && (
            <>
              <button 
                onClick={handleSaveClick}
                disabled={isSaving}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#039be5] text-white rounded-[2px] font-medium text-[12px] hover:bg-[#0288d1] transition-colors shadow-sm animate-in fade-in duration-200 disabled:opacity-85"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{t('common.saving')}</span>
                  </>
                ) : showSuccess ? (
                  <>
                    <Check size={14} className="text-white animate-in zoom-in duration-150" />
                    <span>{t('common.saved')}</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>{t('common.save')}</span>
                  </>
                )}
              </button>
              <div className="h-6 w-px bg-gray-200" />
            </>
          )}
          
          <div className="flex items-center gap-4 text-gray-500">
            {/* Language Selector Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 hover:text-[#039be5] hover:bg-slate-50 transition-colors rounded-md text-[11px] font-bold uppercase tracking-wider border border-gray-200 cursor-pointer"
                title="Taal wijzigen / Change language"
              >
                <Globe size={13} className="text-slate-400" />
                <span>{locale}</span>
              </button>
              
              {isLanguageDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsLanguageDropdownOpen(false)} />
                  <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => {
                        setLocale('nl');
                        setIsLanguageDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center justify-between ${
                        locale === 'nl' ? 'text-[#039be5] bg-sky-50/10' : 'text-slate-700'
                      }`}
                    >
                      <span>Nederlands</span>
                      {locale === 'nl' && <Check size={12} className="text-[#039be5]" />}
                    </button>
                    <button
                      onClick={() => {
                        setLocale('en');
                        setIsLanguageDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center justify-between ${
                        locale === 'en' ? 'text-[#039be5] bg-sky-50/10' : 'text-slate-700'
                      }`}
                    >
                      <span>English</span>
                      {locale === 'en' && <Check size={12} className="text-[#039be5]" />}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Notification Trigger & Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="hover:text-[#039be5] transition-colors cursor-pointer relative flex items-center justify-center p-1"
              >
                <Bell size={18} />
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
              </button>
              
              {isNotificationOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100 mb-3">
                      <div className="flex items-center gap-1.5">
                        <Bell size={14} className="text-[#039be5]" />
                        <span className="text-xs font-bold text-slate-800">{t('topbar.notifications')}</span>
                      </div>
                      <button 
                        onClick={() => setIsNotificationOpen(false)}
                        className="text-[10px] font-semibold text-slate-400 hover:text-slate-600"
                      >
                        {t('common.close')}
                      </button>
                    </div>
                    
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      <div className="p-2.5 bg-blue-50/50 border-l-2 border-[#039be5] rounded-r-lg space-y-0.5">
                        <p className="text-[11px] font-bold text-slate-800">{t('topbar.notificationTitleNewProject')}</p>
                        <p className="text-[10px] text-slate-500">{t('topbar.notificationDescNewProject')}</p>
                        <p className="text-[9px] text-slate-400 font-medium">{t('topbar.timeAgoJustNow')}</p>
                      </div>
                      
                      <div className="p-2.5 bg-green-50/50 border-l-2 border-emerald-500 rounded-r-lg space-y-0.5">
                        <p className="text-[11px] font-bold text-slate-800">{t('topbar.notificationTitleAudit')}</p>
                        <p className="text-[10px] text-slate-500">{t('topbar.notificationDescAudit')}</p>
                        <p className="text-[9px] text-slate-400 font-medium">{t('topbar.timeAgoHours', { count: 1 })}</p>
                      </div>
                      
                      <div className="p-2.5 bg-gray-50 border-l-2 border-gray-400 rounded-r-lg space-y-0.5">
                        <p className="text-[11px] font-bold text-slate-800">{t('topbar.notificationTitleUpdate')}</p>
                        <p className="text-[10px] text-slate-500">{t('topbar.notificationDescUpdate')}</p>
                        <p className="text-[9px] text-slate-400 font-medium">{t('topbar.timeAgoYesterday')}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            {/* Profile Dropdown Trigger */}
            <div className="relative">
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center overflow-hidden hover:border-[#039be5] transition-all cursor-pointer"
                title="Gebruikersprofiel"
              >
                {userProfile?.profile_picture ? (
                  <img 
                    src={userProfile.profile_picture} 
                    alt="Avatar" 
                    className="w-full h-full object-cover animate-in fade-in duration-200"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 text-[#039be5] flex items-center justify-center font-bold text-xs hover:bg-[#039be5]/5">
                    {userProfile?.full_name 
                      ? userProfile.full_name.substring(0, 1).toUpperCase()
                      : (localStorage.getItem('user_email') || 'U').substring(0, 1).toUpperCase()}
                  </div>
                )}
              </button>
              
              {isProfileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2.5 border-b border-gray-100 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full border border-slate-200 overflow-hidden shrink-0">
                        {userProfile?.profile_picture ? (
                          <img 
                            src={userProfile.profile_picture} 
                            alt="Avatar" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-100 text-[#039be5] flex items-center justify-center font-bold text-sm">
                            {userProfile?.full_name 
                              ? userProfile.full_name.substring(0, 1).toUpperCase()
                              : (localStorage.getItem('user_email') || 'U').substring(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {userProfile?.full_name || localStorage.getItem('user_name') || 'Gebruiker'}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium truncate">
                          {userProfile?.email || localStorage.getItem('user_email') || ''}
                        </p>
                        {activeRole && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-sky-50 text-[#0288d1] border border-sky-100 rounded text-[9px] font-bold uppercase tracking-wider">
                            {getRoleLabel(activeRole)}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        setIsEditProfileOpen(true);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <UserIcon size={13} className="text-slate-400" />
                      {t('topbar.editProfile')}
                    </button>
                    
                    {rolesList.length > 1 && (
                      <>
                        <div className="h-px bg-gray-100 my-1" />
                        <div className="px-4 py-1.5 bg-slate-50/50">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            {t('topbar.switchRole')}
                          </p>
                          <div className="flex flex-col gap-0.5">
                            {rolesList.map((r) => {
                              const isActive = r === activeRole;
                              return (
                                <button
                                  key={r}
                                  onClick={() => handleSwitchRole(r)}
                                  disabled={isActive || isSwitchingRole}
                                  className={`w-full text-left px-2 py-1 rounded text-[11px] font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-sky-50 text-[#0288d1] font-bold border border-sky-100'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                                  }`}
                                >
                                  <span>{getRoleLabel(r)}</span>
                                  {isActive && <Check size={11} className="text-[#0288d1] shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                    
                    <div className="h-px bg-gray-100 my-1" />
                    
                    <button
                      onClick={onLogout}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut size={13} className="text-red-500" />
                      {t('topbar.logout')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-xs" 
            onClick={() => setIsEditProfileOpen(false)}
          />
          <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-2xl w-full max-w-md p-6 z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="font-bold text-slate-800 text-sm">{t('profile.title')}</h3>
              <button 
                onClick={() => setIsEditProfileOpen(false)}
                className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            
            <EditProfileForm 
              initialUser={userProfile} 
              onClose={() => setIsEditProfileOpen(false)}
              onSaved={(updatedUser) => {
                setUserProfile(updatedUser);
                setIsEditProfileOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};
