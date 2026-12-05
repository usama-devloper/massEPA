import React from 'react';
import { 
  LayoutDashboard, 
  Info, 
  Ruler, 
  Wrench, 
  Triangle,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  User,
  ShieldCheck,
  Database,
  Layers,
  FileDigit,
  LogIn,
  ClipboardList,
  Users,
  FolderOpen,
  Shield,
  Image as ImageIcon
} from 'lucide-react';
import { ViewType } from '../types';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  userRole?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, userRole }) => {
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [expandedItems, setExpandedItems] = React.useState<Record<string, boolean>>({
    identificatie: true,
    geometry: true
  });
  const { t } = useLanguage();

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const menuItems = [
    { id: 'user-management' as ViewType, key: 'gebruikersbeheer', label: 'Gebruikersbeheer', icon: Users, roleRequired: 'ADMIN' },
    { id: 'role-management' as ViewType, key: 'rollenbeheer', label: 'Rollenbeheer', icon: Shield, roleRequired: 'ADMIN' },
    { id: 'client-management' as ViewType, key: 'relatiebeheer', label: 'Relatiebeheer', icon: FolderOpen, roleRequired: ['BACK_OFFICE', 'ADMIN'] },
    { id: 'building-details-management' as ViewType, key: 'buildingDetails', label: 'Building Details', icon: Database, roleRequired: ['BACK_OFFICE', 'ADMIN'] },
    { id: 'installation-library-management' as ViewType, key: 'installatiebeheer', label: 'Installatie Bibliotheek', icon: Wrench, roleRequired: ['BACK_OFFICE', 'ADMIN'] },
    { id: 'room-management' as ViewType, key: 'room', label: 'Kamers & Componenten', icon: Layers, roleRequired: ['BACK_OFFICE', 'ADMIN'] },
    { id: 'photo-management' as ViewType, key: 'foto', label: "Foto's Beheer", icon: ImageIcon, roleRequired: ['BACK_OFFICE', 'ADMIN'] },
    { id: 'inventory' as ViewType, key: 'inventory', label: 'Inventory', icon: ClipboardList },
    { id: 'dashboard' as ViewType, key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { 
      id: 'identificatie' as ViewType, 
      key: 'identificatie',
      label: 'Identificatie', 
      icon: ShieldCheck,
      subItems: [
        { id: 'bewoner' as ViewType, key: 'bewoner', label: 'Bewoner', icon: User },
        { id: 'inspector' as ViewType, key: 'inspector', label: 'Inspector', icon: ShieldCheck },
        { id: 'bid-intern' as ViewType, key: 'bidIntern', label: 'BID intern', icon: Database },
      ]
    },
    { id: 'algemeen' as ViewType, key: 'algemeen', label: 'Algemeen', icon: Info },
    { id: 'installatie' as ViewType, key: 'installatie', label: 'Installatie', icon: Wrench },
    { 
      id: 'geometry' as ViewType, 
      key: 'bouwkundig',
      label: 'Bouwkundig', 
      icon: Triangle,
      subItems: [
        { id: 'constructie' as ViewType, key: 'constructie', label: 'Constructie', icon: Ruler },
        { id: 'bouwkundig-gevel' as ViewType, key: 'gevel', label: 'Gevel', icon: Info },
        { id: 'bouwkundig-vloer' as ViewType, key: 'vloer', label: 'Vloer', icon: Info },
        { id: 'bouwkundig-dak' as ViewType, key: 'dak', label: 'Dak', icon: Info },
        { id: 'geometry-kozijn' as ViewType, key: 'kozijn', label: 'Kozijn', icon: Info },
        { id: 'geometry-overstek' as ViewType, key: 'overstek', label: 'Overstek & belemmering', icon: Triangle },
      ]
    },
    { id: 'woningdossier' as ViewType, key: 'woningdossier', label: 'WoningDossier', icon: Layers },
    { id: 'invoersheet' as ViewType, key: 'invoersheet', label: 'Invoersheet', icon: FileDigit },
  ];

  const roleToCheck = userRole || localStorage.getItem('user_role') || 'CLIENT';
  const visibleMenuItems = menuItems.filter(item => {
    const roleReq = (item as any).roleRequired;
    if (roleReq) {
      if (Array.isArray(roleReq)) {
        if (!roleReq.includes(roleToCheck)) return false;
      } else if (roleReq !== roleToCheck) {
        return false;
      }
    }
    return true;
  });

  return (
    <aside className={`bg-[#455a64] text-white flex flex-col shrink-0 h-screen transition-all duration-300 ease-in-out ${isCollapsed ? 'w-16' : 'w-64'}`}>
      <div className={`p-4 bg-[#37474f] flex items-center justify-between ${isCollapsed ? 'flex-col gap-3 px-2 py-4' : ''}`}>
        <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="bg-[#039be5] p-1.5 rounded-sm">
            <LayoutDashboard size={18} className="text-white" />
          </div>
          {!isCollapsed && (
            <span className="font-semibold tracking-tight">MassEPA</span>
          )}
        </div>
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-white/50 hover:text-white transition-colors p-1 hover:bg-[#455a64]/55 rounded-sm"
          title={isCollapsed ? "Menu uitklappen" : "Menu inklappen"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      
      <nav className="flex-1 py-4 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const itemLabel = item.key ? t(`nav.${item.key}`) : item.label;
          return (
            <React.Fragment key={item.id}>
              <button
                onClick={() => {
                  if (isCollapsed) {
                    if (item.subItems) {
                      setIsCollapsed(false);
                      setExpandedItems(prev => ({ ...prev, [item.id]: true }));
                    } else {
                      onViewChange(item.id);
                    }
                  } else {
                    if (item.subItems) {
                      toggleExpand(item.id);
                    } else {
                      onViewChange(item.id);
                    }
                  }
                }}
                title={isCollapsed ? itemLabel : undefined}
                className={`w-full flex items-center transition-all relative ${
                  isCollapsed ? 'justify-center py-3.5 px-0' : 'px-4 py-3 gap-3'
                } ${
                  currentView === item.id || (item.subItems && item.subItems.some(sub => sub.id === currentView))
                    ? 'bg-[#039be5] text-white' 
                    : 'text-white/70 hover:bg-[#37474f] hover:text-white'
                }`}
              >
                {(currentView === item.id || (item.subItems && item.subItems.some(sub => sub.id === currentView))) && (
                  <motion.div 
                    layoutId="active-nav"
                    className="absolute left-0 w-1 h-full bg-white" 
                  />
                )}
                <item.icon size={18} className={isCollapsed ? 'shrink-0' : ''} />
                
                {!isCollapsed && (
                  <span className="font-medium text-[13px] flex-1 text-left">{itemLabel}</span>
                )}
                
                {!isCollapsed && item.subItems && (
                  expandedItems[item.id] ? <ChevronDown size={14} className="opacity-50" /> : <ChevronRight size={14} className="opacity-50" />
                )}
              </button>
              
              {!isCollapsed && item.subItems && expandedItems[item.id] && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="bg-[#37474f]/50 py-1 overflow-hidden"
                >
                   {item.subItems.map((sub) => {
                    const subLabel = sub.key ? t(`nav.${sub.key}`) : sub.label;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => onViewChange(sub.id)}
                        className={`w-full flex items-center gap-3 pl-12 pr-4 py-2.5 transition-all relative ${
                          currentView === sub.id 
                            ? 'text-white font-bold bg-[#0288d1]/30 border-l-4 border-[#039be5] shadow-inner' 
                            : 'text-white/50 hover:text-white hover:bg-[#37474f]/35'
                        }`}
                      >
                        <sub.icon size={14} className={`transition-colors ${currentView === sub.id ? 'text-[#29b6f6] opacity-100 scale-105' : 'opacity-50'}`} />
                        <span className="text-[12px]">{subLabel}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </React.Fragment>
          );
        })}
      </nav>
      
      <div className={`p-4 text-white/40 border-t border-white/5 transition-all ${isCollapsed ? 'text-center text-[9px] px-1' : 'text-[11px]'}`}>
        {isCollapsed ? "v1.0.4" : "EcoInspect v1.0.4"}
      </div>
    </aside>
  );
};

export default Sidebar;
