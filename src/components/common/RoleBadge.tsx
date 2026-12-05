import React, { useEffect, useState } from 'react';

interface RoleBadgeProps {
  fieldKey: string;
  clientId: string | undefined;
  className?: string;
  defaultRole?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ fieldKey, clientId, className = '', defaultRole = 'SYS' }) => {
  const getNormalizedKey = (k: string) => {
    if (k.startsWith('bewoner_')) return `algemeen.bewoner.${k.substring(8)}`;
    if (k.startsWith('bid_')) return `algemeen.bidIntern.${k.substring(4)}`;
    const inspectorKeys = ['adviseur', 'adres', 'postcode', 'plaats', 'telefoon', 'email', 'certificaathouder', 'gebruiker', 'opnamedatum', 'invoerdatum'];
    if (inspectorKeys.includes(k)) return `algemeen.inspector.${k}`;
    return k;
  };

  const normalizedKey = getNormalizedKey(fieldKey);

  const getDefaultRole = (key: string) => {
    if (key.startsWith('algemeen.bewoner.')) return 'BWO';
    if (key.startsWith('algemeen.inspector.')) {
      if (['algemeen.inspector.certificaathouder', 'algemeen.inspector.gebruiker', 'algemeen.inspector.invoerdatum'].includes(key)) return 'SYS';
      return 'INS';
    }
    if (key.startsWith('algemeen.bidIntern.')) return 'SYS';
    if (key.startsWith('algemeen.woning.')) {
      if (['algemeen.woning.gebouwtype', 'algemeen.woning.subtype', 'algemeen.woning.daktype', 'algemeen.woning.ligging', 'algemeen.woning.bouwfase', 'algemeen.woning.opname', 'algemeen.woning.floorConstructieType', 'algemeen.woning.wallConstructieType'].includes(key)) return 'INS';
      return 'SYS';
    }
    if (key.startsWith('algemeen.technical.')) return 'SYS';
    if (key.startsWith('inst_')) {
      const parsedKey = key.split('_').slice(2).join('_').toLowerCase();
      if (['venttypetoestel', 'verwarmtypetoestel', 'taptypeinstallatie', 'koeltypetoestel', 'zontypetoestel', 'ventventilatoren', 'ventp'].includes(parsedKey)) return 'BWO';
      if (['ventmerktype', 'verwarmmerktype', 'tapmerktype', 'koelmerktype', 'zonmerktype', 'ventsysteem', 'verwarmsysteem', 'tapsysteem', 'koelsysteem'].includes(parsedKey)) return 'SYS';
      return 'INS';
    }
    return defaultRole;
  };

  const calculatedDefault = getDefaultRole(normalizedKey);
  const [role, setRole] = useState(calculatedDefault);

  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const id = clientId || 'default';
        const savedRoles = localStorage.getItem(`field_roles_${id}`);
        if (savedRoles) {
          const roles = JSON.parse(savedRoles);
          // Use raw fieldKey for lookup
          if (roles[fieldKey]) {
            setRole(roles[fieldKey]);
            return;
          }
        }
      } catch (e) {
        console.error('Failed to parse field_roles:', e);
      }
      // Fallback to calculated default role
      setRole(calculatedDefault);
    };

    // Initial load
    handleStorageChange();

    // Listen to local storage changes to keep it in sync
    window.addEventListener('storage', handleStorageChange);
    // Custom event for same-tab updates
    window.addEventListener('field_roles_updated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('field_roles_updated', handleStorageChange);
    };
  }, [clientId, fieldKey, calculatedDefault]);

  return (
    <span className={`text-[9px] font-black tracking-wider leading-none ${className} ${
      role === 'INS' ? 'text-[#005a04] bg-[#c3ffc4] px-1.5 py-0.5 rounded-sm' :
      role === 'BWO' ? 'text-[#004e8a] bg-[#c3e6ff] px-1.5 py-0.5 rounded-sm' :
      'text-neutral-500' // Default / SYS
    }`}>
      {role}
    </span>
  );
};
