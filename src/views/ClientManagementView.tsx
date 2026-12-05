import React, { useState, useEffect } from 'react';
import { 
  FolderOpen,
  Plus,
  Edit, 
  Trash2, 
  Search, 
  Mail, 
  Phone, 
  X, 
  AlertCircle, 
  Loader2, 
  Check,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { userService } from '../services/userService';
import { clientService } from '../services/clientService';
import { User, Client } from '../types';
import { useLanguage } from '../context/LanguageContext';

const ClientManagementView: React.FC = () => {
  const { t } = useLanguage();

  // Success and global errors
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Users (for linking to clients) ---
  const [users, setUsers] = useState<User[]>([]);
  
  // --- Clients List & Modal States ---
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [straatnaam, setStraatnaam] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [toev, setToev] = useState('');
  const [postcode, setPostcode] = useState('');
  const [woonplaats, setWoonplaats] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [advisorName, setAdvisorName] = useState('');
  const [certificaathouder, setCertificaathouder] = useState('');
  const [userId, setUserId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchClients();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (err: any) {
      console.error("Kon gebruikers niet laden voor koppeling:", err);
    }
  };

  const fetchClients = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await clientService.getClients();
      setClients(data);
    } catch (err: any) {
      setError(err.message || 'Kon de klantenlijst niet laden.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // --- Form Handlers ---
  const handleOpenAddModal = () => {
    setEditingClient(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setStraatnaam('');
    setHouseNumber('');
    setToev('');
    setPostcode('');
    setWoonplaats('');
    setCompanyName('');
    setAdvisorName('');
    setCertificaathouder('');
    setUserId('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (client: Client) => {
    setEditingClient(client);
    setFullName(client.full_name);
    setEmail(client.email || '');
    setPhone(client.phone || '');
    setAddress(client.address || '');
    setStraatnaam(client.straatnaam || '');
    setHouseNumber(client.house_number || '');
    setToev(client.toev || '');
    setPostcode(client.postcode || '');
    setWoonplaats(client.woonplaats || '');
    setCompanyName(client.company_name || '');
    setAdvisorName(client.advisor_name || '');
    setCertificaathouder(client.certificaathouder || '');
    setUserId(client.user_id || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError(t('clientDirectory.fullNameRequired'));
      return;
    }

    setSubmitting(true);
    const payload: Partial<Client> = {
      full_name: fullName.trim(),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      straatnaam: straatnaam.trim() || undefined,
      house_number: houseNumber.trim() || undefined,
      toev: toev.trim() || undefined,
      postcode: postcode.trim() || undefined,
      woonplaats: woonplaats.trim() || undefined,
      company_name: companyName.trim() || undefined,
      advisor_name: advisorName.trim() || undefined,
      certificaathouder: certificaathouder.trim() || undefined,
      user_id: userId || undefined,
    };

    try {
      if (editingClient) {
        await clientService.updateClient(editingClient.id, payload);
        showSuccess(t('clientDirectory.saveSuccess', { name: fullName }));
      } else {
        await clientService.createClient(payload);
        showSuccess(t('clientDirectory.saveSuccess', { name: fullName }));
      }
      setIsModalOpen(false);
      fetchClients();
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
      await clientService.deleteClient(deleteTarget.id);
      showSuccess(t('clientDirectory.deleteSuccess', { name: deleteTarget.full_name }));
      setDeleteTarget(null);
      fetchClients();
    } catch (err: any) {
      setError(err.message || 'Kon de klant niet verwijderen.');
    } finally {
      setDeleting(false);
    }
  };

  const handleLinkedUserChange = (selectedUserId: string) => {
    setUserId(selectedUserId);
    if (selectedUserId) {
      const selectedUser = users.find(u => u.id === selectedUserId);
      if (selectedUser) {
        if (selectedUser.full_name) {
          setFullName(selectedUser.full_name);
        }
        if (selectedUser.email) {
          setEmail(selectedUser.email);
        }
        if (selectedUser.phone_number) {
          setPhone(selectedUser.phone_number);
        }
      }
    }
  };

  // --- Filtering Logic ---
  const filteredClients = clients.filter(client => {
    const searchString = `${client.full_name} ${client.email || ''} ${client.address || ''} ${client.company_name || ''}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans select-none animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2.5">
            <FolderOpen className="text-[#039be5] w-7 h-7" />
            {t('clientDirectory.title') || 'Klantenbeheer'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {t('clientDirectory.subtitle') || 'Beheer de geregistreerde klanten en hun profielen'}
          </p>
        </div>
        
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#039be5] hover:bg-[#0288d1] active:scale-[0.98] text-white rounded-md text-xs font-bold uppercase tracking-wider tracking-wider transition-all shadow-xs cursor-pointer font-sans"
        >
          <Plus size={15} />
          <span>{t('clientDirectory.addClient') || 'Klant Toevoegen'}</span>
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
            placeholder={t('clientDirectory.searchPlaceholder') || 'Zoek op naam, e-mail, adres...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Clients list table */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-[#039be5] w-8 h-8" />
            <span className="text-xs text-slate-400 font-medium">Klanten laden uit database...</span>
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
              <UserCheck size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-500">{t('clientDirectory.noClients') || 'Geen klanten gevonden.'}</p>
            <button
              onClick={() => setSearchTerm('')}
              className="text-xs font-bold text-[#039be5] hover:underline"
            >
              {t('clientDirectory.resetFilters') || 'Zoekfilter wissen'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">{t('clientDirectory.table.name') || 'Naam'}</th>
                  <th className="py-3 px-5">{t('clientDirectory.table.company') || 'Bedrijf'}</th>
                  <th className="py-3 px-5">{t('clientDirectory.table.contact') || 'Contactgegevens'}</th>
                  <th className="py-3 px-5">{t('clientDirectory.table.details') || 'Details'}</th>
                  <th className="py-3 px-5 text-right">{t('clientDirectory.table.actions') || 'Acties'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.map((client) => {
                  const linkedUser = users.find(u => u.id === client.user_id);
                  return (
                    <tr 
                      key={client.id} 
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="py-3 px-5">
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-slate-800 text-[13px] truncate">
                            {client.full_name}
                          </span>
                          {linkedUser && (
                            <span className="text-[9px] bg-sky-50 text-[#039be5] font-bold px-1.5 py-0.5 rounded-sm self-start mt-0.5 border border-sky-100">
                              {linkedUser.email}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-600 font-medium">
                        {client.company_name || <em className="text-slate-400">-</em>}
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex flex-col gap-0.5 text-xs text-slate-500 font-medium">
                          {client.email && (
                            <span className="flex items-center gap-1.5">
                              <Mail size={11} className="text-slate-400" />
                              <a href={`mailto:${client.email}`} className="hover:text-[#039be5] transition-colors">{client.email}</a>
                            </span>
                          )}
                          {client.phone && (
                            <span className="flex items-center gap-1.5">
                              <Phone size={11} className="text-slate-400" />
                              <span>{client.phone}</span>
                            </span>
                          )}
                          {client.address && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[200px] block mt-0.5">
                              {client.address}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex flex-col gap-0.5 text-[11px] text-slate-500 font-medium">
                          {client.advisor_name && (
                            <span>Adviseur: <strong className="text-slate-700">{client.advisor_name}</strong></span>
                          )}
                          {client.certificaathouder && (
                            <span>Certificaat: <strong className="text-slate-700">{client.certificaathouder}</strong></span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditModal(client)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                            title={t('userManagement.editTooltip') || 'Bewerken'}
                          >
                            <Edit size={14} />
                          </button>
                          
                          <button
                            onClick={() => setDeleteTarget(client)}
                            className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                            title={t('userManagement.deleteTooltip') || 'Verwijderen'}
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

      {/* Center Popup Modal for Client (Add/Edit) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center font-sans">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 cursor-pointer"
              onClick={() => setIsModalOpen(false)}
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl flex flex-col z-10 border border-slate-200 overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm tracking-tight flex items-center gap-2">
                    <FolderOpen size={16} className="text-[#039be5]" />
                    {editingClient ? t('clientDirectory.editClient') : t('clientDirectory.addClient')}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {editingClient ? 'Pas de klantgegevens aan in de database.' : 'Voeg een nieuwe klant toe aan de database.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 hover:bg-slate-200/60 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-800 text-xs font-semibold flex items-start gap-2.5">
                    <AlertCircle size={14} className="text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.fullName') || 'Volledige Naam'} *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="bijv. Jan Jansen"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.email') || 'E-mailadres'}
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="client@mail.com"
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                      />
                      <Mail size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.phone') || 'Telefoonnummer'}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+31612345678"
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white font-mono"
                      />
                      <Phone size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* Company Name */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.companyName') || 'Bedrijfsnaam'}
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="bijv. Jansen Bouw B.V."
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Advisor Name */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.advisorName') || 'Adviseur Naam'}
                    </label>
                    <input
                      type="text"
                      value={advisorName}
                      onChange={(e) => setAdvisorName(e.target.value)}
                      placeholder="bijv. Kees de Vries"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Street Name */}
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.straatnaam') || 'Straatnaam'}
                    </label>
                    <input
                      type="text"
                      value={straatnaam}
                      onChange={(e) => setStraatnaam(e.target.value)}
                      placeholder="bijv. Hoofdstraat"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* House Number and Addition */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.houseNumber') || 'Huisnummer'}
                    </label>
                    <input
                      type="text"
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      placeholder="bijv. 12"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.toev') || 'Toevoeging'}
                    </label>
                    <input
                      type="text"
                      value={toev}
                      onChange={(e) => setToev(e.target.value)}
                      placeholder="bijv. A"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Postcode and Woonplaats */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.postcode') || 'Postcode'}
                    </label>
                    <input
                      type="text"
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      placeholder="bijv. 1234AB"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.woonplaats') || 'Woonplaats'}
                    </label>
                    <input
                      type="text"
                      value={woonplaats}
                      onChange={(e) => setWoonplaats(e.target.value)}
                      placeholder="bijv. Amsterdam"
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Certificaathouder */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.certificaathouder') || 'Certificaathouder'}
                    </label>
                    <input
                      type="text"
                      value={certificaathouder}
                      onChange={(e) => setCertificaathouder(e.target.value)}
                      placeholder="bijv. Certificaat B.V."
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    />
                  </div>

                  {/* Gekoppelde Gebruiker (Linked User) */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('clientDirectory.fields.linkedUser') || 'Gekoppelde Gebruiker'}
                    </label>
                    <select
                      value={userId}
                      onChange={(e) => handleLinkedUserChange(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-md text-xs outline-none focus:border-[#039be5] focus:ring-1 focus:ring-[#039be5]/20 font-medium text-slate-800 bg-white"
                    >
                      <option value="">-- Geen gekoppelde gebruiker --</option>
                      {users
                        .filter(u => u.role === 'CLIENT')
                        .map(u => (
                          <option key={u.id} value={u.id}>{u.full_name || u.email} ({u.email})</option>
                        ))
                      }
                    </select>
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
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-5 py-2 bg-[#039be5] hover:bg-[#0288d1] disabled:bg-[#039be5]/60 text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs font-sans"
                >
                  {submitting && <Loader2 className="animate-spin w-3.5 h-3.5" />}
                  <span>{editingClient ? t('common.save') : t('clientDirectory.addClient')}</span>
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
                  <h4 className="font-bold text-slate-800 text-sm">{t('clientDirectory.deleteConfirmTitle') || 'Klant verwijderen'}</h4>
                  <p className="text-[10px] text-slate-400 font-semibold">Deze actie kan niet ongedaan worden gemaakt.</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                {t('clientDirectory.deleteConfirmDesc', { name: deleteTarget.full_name }) || `Weet u zeker dat u klant ${deleteTarget.full_name} wilt verwijderen?`}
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
                  <span>{t('clientDirectory.deleteConfirmButton') || 'Verwijderen'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ClientManagementView;
