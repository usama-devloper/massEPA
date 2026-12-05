import React, { useState } from 'react';
import { LogIn, Mail, Lock, Eye, EyeOff, Shield, ArrowLeft, CheckCircle2, Globe, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { userService } from '../services/userService';
import { useLanguage } from '../context/LanguageContext';

interface LoginViewProps {
  onLoginSuccess: () => void;
  resetToken?: string | null;
}

const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, resetToken }) => {
  const { locale, setLocale, t } = useLanguage();
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);
  const [view, setView] = useState<'login' | 'forgot' | 'reset'>(() => resetToken ? 'reset' : 'login');
  const [email, setEmail] = useState('bimdev004@gmail.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot password states
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotSubmitted, setIsForgotSubmitted] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Reset password states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError(t('login.emailRequired'));
      return;
    }
    if (!password) {
      setError(t('login.passwordRequired'));
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await userService.login(email, password);
      onLoginSuccess();
    } catch (err: any) {
      setError(err.message || t('login.errorGeneric'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError(t('login.emailRequired'));
      return;
    }

    setForgotError('');
    setIsSubmitting(true);

    try {
      await userService.forgotPassword(forgotEmail);
      setIsForgotSubmitted(true);
    } catch (err: any) {
      setForgotError(err.message || t('login.forgotError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setResetError(t('login.passwordRequired'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError(t('login.passwordsMustMatch'));
      return;
    }

    setResetError('');
    setIsSubmitting(true);

    try {
      if (!resetToken) {
        throw new Error('Geen herstelcode gevonden.');
      }
      await userService.resetPassword(resetToken, newPassword);
      setResetSuccess(true);
    } catch (err: any) {
      setResetError(err.message || t('login.forgotError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-100px)] w-full flex items-center justify-center py-6 px-4 font-sans selection:bg-primary/10 relative">
      {/* Floating Language Selector */}
      <div className="absolute top-6 right-6 z-50">
        <div className="relative">
          <button 
            type="button"
            onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:text-[#039be5] hover:bg-slate-50 transition-colors rounded-md text-[11px] font-bold uppercase tracking-wider border border-gray-200 shadow-xs cursor-pointer text-slate-600"
            title="Taal wijzigen / Change language"
          >
            <Globe size={13} className="text-slate-400" />
            <span>{locale}</span>
          </button>
          
          {isLanguageDropdownOpen && (
            <>
              <div className="fixed inset-0 z-45" onClick={() => setIsLanguageDropdownOpen(false)} />
              <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  type="button"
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
                  type="button"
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
      </div>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-md bg-white rounded-2xl border border-gray-200/80 shadow-xl overflow-hidden p-8 flex flex-col justify-center min-h-[380px]"
      >
        <div>
          <div className="flex items-center gap-2 mb-8">
            <div className="bg-[#039be5] p-2 rounded-sm text-white shadow-xs">
              <Shield size={20} />
            </div>
            <div>
              <span className="font-bold text-gray-900 tracking-tight block text-sm">MassEPA</span>
              <span className="text-[10px] text-gray-400 font-mono leading-none">VERIFIED PLATFORM</span>
            </div>
          </div>

          {view === 'login' ? (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">{t('login.title')}</h2>
                <p className="text-xs text-gray-500 mt-1">{t('login.subtitle')}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-[11px] font-semibold rounded-sm flex items-start gap-2.5">
                    <span className="mt-0.5">•</span>
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="mail@example.com"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-gray-800"
                    />
                    <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-9 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-gray-800"
                    />
                    <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                    >
                      {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setView('forgot');
                        setForgotError('');
                        setIsForgotSubmitted(false);
                      }}
                      className="text-[11px] font-semibold text-[#039be5] hover:text-[#0277bd] transition-colors outline-none cursor-pointer"
                    >
                      {t('login.forgotPassword')}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 bg-transparent text-[#00e676] rounded-xs font-bold text-xs uppercase tracking-wider border-2 border-[#00e676] hover:bg-[#00e676]/5 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-[#00e676] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <LogIn size={14} />
                        <span>{t('login.submit')}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </>
          ) : view === 'forgot' ? (
            <>
              {!isForgotSubmitted ? (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-gray-900 tracking-tight">{t('login.forgotTitle')}</h2>
                    <p className="text-xs text-gray-500 mt-1">{t('login.forgotSubtitle')}</p>
                  </div>

                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    {forgotError && (
                      <div className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-[11px] font-semibold rounded-sm flex items-start gap-2.5">
                        <span className="mt-0.5">•</span>
                        <span>{forgotError}</span>
                      </div>
                    )}

                    <div>
                      <div className="relative">
                        <input
                          type="email"
                          required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="mail@example.com"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-gray-800"
                        />
                        <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2.5">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 px-4 bg-transparent text-[#00e676] rounded-xs font-bold text-xs uppercase tracking-wider border-2 border-[#00e676] hover:bg-[#00e676]/5 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        {isSubmitting ? (
                          <div className="w-4 h-4 border-2 border-[#00e676] border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <span>{t('login.forgotSubmit')}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setView('login');
                          setForgotError('');
                        }}
                        className="w-full py-2 px-4 text-xs font-semibold text-gray-500 hover:text-gray-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft size={12} />
                        <span>{t('login.forgotBack')}</span>
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="mx-auto w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-4 text-[#00e676]">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2">{t('login.forgotSentTitle')}</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6 leading-relaxed">
                    {t('login.forgotSentDesc', { email: forgotEmail })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setView('login');
                      setIsForgotSubmitted(false);
                      setForgotEmail('');
                    }}
                    className="w-full py-2 px-4 border border-gray-200 text-gray-700 rounded-xs font-bold text-xs uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer shadow-xs"
                  >
                    {t('login.forgotBack')}
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {!resetSuccess ? (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-gray-900 tracking-tight">{t('login.resetTitle')}</h2>
                    <p className="text-xs text-gray-500 mt-1">{t('login.resetSubtitle')}</p>
                  </div>

                  <form onSubmit={handleResetSubmit} className="space-y-4">
                    {resetError && (
                      <div className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-[11px] font-semibold rounded-sm flex items-start gap-2.5">
                        <span className="mt-0.5">•</span>
                        <span>{resetError}</span>
                      </div>
                    )}

                    <div>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder={t('login.newPassword')}
                          className="w-full pl-9 pr-9 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-gray-800"
                        />
                        <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                        >
                          {showNewPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder={t('login.confirmPassword')}
                          className="w-full pl-9 pr-9 py-2 text-xs border border-gray-200 focus:border-[#039be5] rounded-xs bg-gray-50/50 focus:bg-white transition-all outline-none font-medium text-gray-800"
                        />
                        <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                        >
                          {showConfirmPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2.5">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 px-4 bg-transparent text-[#00e676] rounded-xs font-bold text-xs uppercase tracking-wider border-2 border-[#00e676] hover:bg-[#00e676]/5 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        {isSubmitting ? (
                          <div className="w-4 h-4 border-2 border-[#00e676] border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <span>{t('login.resetSubmit')}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setView('login');
                          setResetError('');
                          setNewPassword('');
                          setConfirmPassword('');
                        }}
                        className="w-full py-2 px-4 text-xs font-semibold text-gray-500 hover:text-gray-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft size={12} />
                        <span>{t('login.forgotBack')}</span>
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="mx-auto w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-4 text-[#00e676]">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2">{t('login.resetSuccessTitle')}</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6 leading-relaxed">
                    {t('login.resetSuccessDesc')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setView('login');
                      setResetSuccess(false);
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="w-full py-2 px-4 border border-gray-200 text-gray-700 rounded-xs font-bold text-xs uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer shadow-xs"
                  >
                    {t('login.forgotBack')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LoginView;
