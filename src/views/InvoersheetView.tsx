/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { InspectionData } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  User, 
  MapPin, 
  Wrench, 
  Square, 
  Trash2, 
  Plus, 
  Camera, 
  CheckCircle, 
  Printer, 
  AlertTriangle, 
  ChevronRight, 
  RefreshCw, 
  Image as ImageIcon,
  Check,
  Download,
  Upload,
  Calendar,
  Wind,
  Flame,
  Droplet,
  Snowflake,
  Sun,
  ExternalLink,
  Layers,
  Ruler
} from 'lucide-react';

interface InvoersheetViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
  onViewChange?: (view: any) => void;
}

const InvoersheetView: React.FC<InvoersheetViewProps> = ({ data, onChange, onViewChange }) => {
  // Navigation & Page State
  const [activeTab, setActiveTab] = useState<'p1' | 'p2' | 'p3' | 'p4'>('p1');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [validationRun, setValidationRun] = useState<boolean>(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUploadKeyRef = useRef<string | null>(null);

  // Derive installations directly from global state data
  const installations = data.installations || {
    // 3.1 Ventilatie
    ventSysteem: 'Mechanische afvoer',
    ventMerkType: 'Itho Daalderop CVE-S',
    ventSpecsBcrg: 'BCRG 2023.0124',
    ventVentilatiesysteem: 'Type C.4a',
    ventSubsysteem: 'Woonhuisventilator',
    ventLuchtdichtheid: 'Klasse 2',
    ventVentilatoren: 'Gelijkstroom',
    ventTypeVentilator: 'Centrifugaal',
    ventCode: 'V-01-IDCVE',

    // 3.2 Verwarming
    verwarmSysteem: 'HR-Combiketel',
    verwarmMerkType: 'Nefit Trendline HRC30',
    verwarmSpecsBcrg: 'BCRG 2022.0911',
    verwarmTypeopwekker: 'Gasgestookte ketel',
    verwarmTypeToestel: 'Individueel',
    verwarmDistributiemedium: 'Water',
    verwarmWatertemprater: '55°C / 45°C',
    verwarmAfgiftesysteem: 'LT Radiatoren + Vloer',
    verwarmCode: 'W-01-NEF-T',
    verwarmRegeling: 'Weersafhankelijk',

    // 3.3 Tapwater
    tapSysteem: 'Gecombineerd met CV',
    tapMerkType: 'Nefit Trendline (Interne)',
    tapSpecsBcrg: '-',
    tapTypeInstallatie: 'Individueel',
    tapTypeOpwekker: '-',
    tapTypeToestel: '-',
    tapCode: 'TW-01-COMBI',
    tapAfgifteKeuken: 'L <= 3m',
    tapAfgifteBadkamer: 'L <= 1m',
    tapCirculatieleiding: 'Niet aanwezig',
    tapDwtw: 'Niet aanwezig',

    // 3.4 Koeling
    koelSysteem: 'Niet aanwezig',
    koelMerkType: '-',
    koelSpecsBcrg: '-',
    koelTypeInstallatie: '-',
    koelExpansie: '-',
    koelCode: '-',
    koelDistributiemedium: '-',
    koelWatertemprater: '-',
    koelAfgiftesysteem: '-',
    koelRegeling: '-',

    // 3.5 Zonne-panelen
    zonSysteem: 'PV-panelen',
    zonMerkType: 'JA Solar Mono',
    zonSpecsBcrg: '-',
    zonAantal: '12 stuks',
    zonHellingshook: '35° (Zuid-West)',
    zonCode: 'PV-01-JASOL',
    zonOppPerPanelen: '1.75 m²',
    zonWattpiekvermogen: '410 Wp / paneel',
    zonBouwintegratie: 'Op dakbedekking',
  };

  const [constructies, setConstructies] = useState<any[]>([
    { id: '1', category: 'Deur', subtitle: 'Beslisschema', type: '-', code: '-', isolatie: 'Ja', valueLabel: 'U-waarde', value: '2.00', gValue: '-' },
    { id: '2', category: 'Raam', subtitle: 'Kwaliteitsverklaring', type: 'K-Vision HR++', kozijn: 'Kunststof', glas: 'HR++', code: '2022156GK', valueLabel: 'U-waarde', value: '1.10', gValue: '0.46' },
    { id: '3', category: 'Raam', subtitle: 'Kwaliteitsverklaring', type: 'Velux GGL FK06', kozijn: 'Kunststof', glas: 'HR++', code: '2023163GK', valueLabel: 'U-waarde', value: '1.30', gValue: '0.46' },
    { id: '4', category: 'Gevel', subtitle: 'Kwaliteitsverklaring', type: 'H2Foam Lite', dikte: '60 mm', code: '20210007GK', valueLabel: 'Rc-value', value: '1.56', gValue: '-' },
    { id: '5', category: 'Vloer', subtitle: 'Beslisschema', type: '-', dikte: '90', code: '-', valueLabel: 'Rc-value', value: '2.15', gValue: '-' },
    { id: '6', category: 'Platdak', subtitle: 'Beslisschema', type: 'PUR/PIR', dikte: '100', code: '-', valueLabel: 'Rc-value', value: '2.44', gValue: '-' },
    { id: '7', category: 'Hellenddak', subtitle: 'Kwaliteitsverklaring', type: 'Unidek Reno dekfolie', dikte: '189', code: '20210140GK', valueLabel: 'Rc-value', value: '6.32', gValue: '-' },
  ]);

  // Sync constructies with global data.constructies
  useEffect(() => {
    if (!data.constructies || data.constructies.length === 0) return;
    
    setConstructies(prev => {
      const nextConstructies = [...prev];
      const usedIds = new Set<string>();

      // 1. Deur
      const deur = data.constructies.find(c => c.type === 'Deur');
      if (deur) {
        usedIds.add(deur.id);
        nextConstructies[0] = {
          ...nextConstructies[0],
          id: deur.id,
          subtitle: deur.invoer || nextConstructies[0].subtitle,
          type: deur.merk || deur.naam || nextConstructies[0].type,
          code: deur.code || nextConstructies[0].code,
          isolatie: deur.isolatie || nextConstructies[0].isolatie,
          value: deur.uGren || deur.uNiet || nextConstructies[0].value,
          gValue: deur.g || nextConstructies[0].gValue
        };
      }

      // 2. Raam (Standard)
      const raam1 = data.constructies.find(c => c.type === 'Raam');
      if (raam1) {
        usedIds.add(raam1.id);
        nextConstructies[1] = {
          ...nextConstructies[1],
          id: raam1.id,
          subtitle: raam1.invoer || nextConstructies[1].subtitle,
          type: raam1.merk || raam1.naam || nextConstructies[1].type,
          kozijn: raam1.kozijn || (nextConstructies[1] as any).kozijn,
          glas: raam1.glas || (nextConstructies[1] as any).glas,
          code: raam1.code || nextConstructies[1].code,
          value: raam1.uGren || raam1.uNiet || nextConstructies[1].value,
          gValue: raam1.g || nextConstructies[1].gValue
        };
      }

      // 3. Raam (Dak)
      const raam2 = data.constructies.find(c => c.type === 'Raam' && !usedIds.has(c.id));
      if (raam2) {
        usedIds.add(raam2.id);
        nextConstructies[2] = {
          ...nextConstructies[2],
          id: raam2.id,
          subtitle: raam2.invoer || nextConstructies[2].subtitle,
          type: raam2.merk || raam2.naam || nextConstructies[2].type,
          kozijn: raam2.kozijn || (nextConstructies[2] as any).kozijn,
          glas: raam2.glas || (nextConstructies[2] as any).glas,
          code: raam2.code || nextConstructies[2].code,
          value: raam2.uGren || raam2.uNiet || nextConstructies[2].value,
          gValue: raam2.g || nextConstructies[2].gValue
        };
      }

      // 4. Gevel
      const gevel = data.constructies.find(c => c.type === 'Gevel');
      if (gevel) {
        usedIds.add(gevel.id);
        nextConstructies[3] = {
          ...nextConstructies[3],
          id: gevel.id,
          subtitle: gevel.invoer || nextConstructies[3].subtitle,
          type: gevel.merk || gevel.naam || nextConstructies[3].type,
          dikte: gevel.dikte || (nextConstructies[3] as any).dikte,
          code: gevel.code || nextConstructies[3].code,
          value: gevel.rc || nextConstructies[3].value
        };
      }

      // 5. Vloer
      const vloer = data.constructies.find(c => c.type === 'Vloer');
      if (vloer) {
        usedIds.add(vloer.id);
        nextConstructies[4] = {
          ...nextConstructies[4],
          id: vloer.id,
          subtitle: vloer.invoer || nextConstructies[4].subtitle,
          type: vloer.merk || vloer.naam || nextConstructies[4].type,
          dikte: vloer.dikte || (nextConstructies[4] as any).dikte,
          code: vloer.code || nextConstructies[4].code,
          value: vloer.rc || nextConstructies[4].value
        };
      }

      // 6. Platdak
      const platdak = data.constructies.find(c => c.type === 'Dak' && c.dakType === 'Plat dak');
      if (platdak) {
        usedIds.add(platdak.id);
        nextConstructies[5] = {
          ...nextConstructies[5],
          id: platdak.id,
          subtitle: platdak.invoer || nextConstructies[5].subtitle,
          type: platdak.merk || platdak.naam || nextConstructies[5].type,
          dikte: platdak.dikte || (nextConstructies[5] as any).dikte,
          code: platdak.code || nextConstructies[5].code,
          value: platdak.rc || nextConstructies[5].value
        };
      }

      // 7. Hellenddak
      const hellenddak = data.constructies.find(c => c.type === 'Dak' && c.dakType !== 'Plat dak');
      if (hellenddak) {
        usedIds.add(hellenddak.id);
        nextConstructies[6] = {
          ...nextConstructies[6],
          id: hellenddak.id,
          subtitle: hellenddak.invoer || nextConstructies[6].subtitle,
          type: hellenddak.merk || hellenddak.naam || nextConstructies[6].type,
          dikte: hellenddak.dikte || (nextConstructies[6] as any).dikte,
          code: hellenddak.code || nextConstructies[6].code,
          value: hellenddak.rc || nextConstructies[6].value
        };
      }

      return nextConstructies;
    });
  }, [data.constructies]);

  const [bouwkundig, setBouwkundig] = useState({
    // 5.1.1 Voorgevel
    voorgevelIso: 'H2Foam lite 60mm',
    voorgevelOri: 'NO',
    voorgevelGrens: 'Buitenlucht',
    voorgevelArea: '18.7 m2',
    kozijnenVoorgevel: [
      { id: 'D1', area: '1.96', constructie: 'Geïsoleerd', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: 'kozijnD1' as const },
      { id: 'D1W', area: '0.28', constructie: 'TripleHR', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: 'kozijnD1W' as const },
      { id: 'W2', area: '2.58', constructie: 'HR++', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: 'kozijnW2' as const },
      { id: 'W4', area: '1.03', constructie: 'HR++', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: null },
    ],
    // 5.1.1 Linkergevel
    linkergevelIso: 'H2Foam lite 60mm',
    linkergevelOri: 'ZO',
    linkergevelGrens: 'Buitenlucht',
    linkergevelArea: '39.1 m2',
    kozijnenLinkergevel: [
      { id: 'WS', area: '0.82', constructie: 'HR++', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: null },
    ],
    // 5.2.1 Platdak
    platdakIso: 'PUR/PIR | - 80mm',
    platdakArea: '29.9 m2',
    platdakGrens: 'Buitenlucht',
    // 5.2.2 Achterdak
    achterdakIso: 'Unidek Reno Dekfolie 189mm',
    achterdakOri: 'ZW',
    achterdakAngle: '45°',
    achterdakGrens: 'Buitenlucht',
    achterdakArea: '17.99 m2',
    kozijnenAchterdak: [
      { id: 'S1_1', area: '0.78', constructie: 'Velux GGL FX', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: null },
      { id: 'S1_2', area: '0.78', constructie: 'Velux GGL FX', zonwering: 'Geen', hb: '', bb: '', ho: '', belemmering: 'Geen', imgKey: null },
    ],
    // legacy placeholders to prevent structural breakages:
    dak1Type: 'Plat dak',
    dak1Iso: 'PUR 40mm',
    dak1Area: '12.4',
    dak2Type: 'Hellend dak',
    dak2Iso: 'Minerale wol 120mm',
    dak2Angle: '45 graden',
    vloerType: 'Betonnen begane grondvloer',
    vloerIso: 'EPS 80mm (Kruipruimte)',
    vloerRc: '3.2',
    vloerGrens: 'Kruipruimte',
    kozijnenAchtergevel: [],
    achtergevelIso: 'H2Foam lite 60mm',
    achtergevelOri: 'ZW',
    achtergevelGrens: 'Buitenlucht',
    achtergevelArea: '31.2',
  });

  const currentAddress = data.algemeen?.woning?.adres || 'default';

  const defaultImages = {
    vent: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDSMyq_7VZaazDU5G4rqFLfOeDDc_x-whZbBcug19sfP396fGLKkCcZ-eRoUqr8CnLOyPm9RAuPzA3InINSE3HMOC8KMYfxjGnEhGl51eh6Plu182X-GFvxj8LLcsrD0mgvBsXJGPOuEo83QBiylLI12wNLJOESJQAE5Kd5d7yHx889TAAgpGoKVw5DgX-9jdpVZ399Nc89NHpzQP67wcVBNGkn3oeh1Viw9nA88tGKoEatmHuj29H4e6VtXTfchL7wc5Fn6IUYxnkwbBU',
    ketel: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCa_YTLtSDefLO0lLvcyF9Y3XRD-n0CGfmRfYTvG2CsNCNyFqwa7miuP7SdJv331rH1WixkLVtDrwFjIr_rKm1Cc10KFSghenimyXgn2nMBC2eJoXRIuzsqQ6hzOYRs9IFdMKzAxiy_W9JNm4Ls_AmTE8rAwb90YTDeRHQYJmKgsGPCRm4_wRogo0epbq0c0KYnupoHxvHaDUVA7OHVBtHb1Y4ilh_yhVPVoZLcog0bCEdP51CI8vH8-AFuAbxOX_EJ9ctONUWihelEodU',
    tapwater: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=400&q=80',
    solar: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=400&q=80',
    voorgevel_p1: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=300&q=80',
    voorgevel_p2: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=300&q=80',
    voorgevel_p3: 'https://images.unsplash.com/photo-1549556250-d47455249685?auto=format&fit=crop&w=300&q=80',
    kozijnD1: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=300&q=80',
    kozijnD1W: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=300&q=80',
    kozijnW2: 'https://images.unsplash.com/photo-1549556250-d47455249685?auto=format&fit=crop&w=300&q=80',
    linkergevel_p1: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=300&q=80',
    linkergevel_p2: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=300&q=80',
    achterdak_p1: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=300&q=80',
  };

  const [images, setImages] = useState<Record<string, string>>(() => {
    try {
      const stored = localStorage.getItem(`invoersheet_images_${currentAddress}`);
      return stored ? JSON.parse(stored) : defaultImages;
    } catch {
      return defaultImages;
    }
  });

  // Sync state whenever active address changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`invoersheet_images_${currentAddress}`);
      setImages(stored ? JSON.parse(stored) : defaultImages);
    } catch {
      setImages(defaultImages);
    }
  }, [currentAddress]);

  // Save changes to the address-scoped localStorage key
  useEffect(() => {
    if (!currentAddress || Object.keys(images).length === 0) return;
    try {
      localStorage.setItem(`invoersheet_images_${currentAddress}`, JSON.stringify(images));
    } catch (e) {
      console.error('Failed to save invoersheet images to localStorage:', e);
    }
  }, [images, currentAddress]);

  // Photo slot click / upload logic
  const triggerPhotoUpload = (key: string) => {
    activeUploadKeyRef.current = key;
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const key = activeUploadKeyRef.current;
    if (file && key) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setImages(prev => ({
          ...prev,
          [key]: dataUrl
        }));
      };
      reader.readAsDataURL(file);
    }
    activeUploadKeyRef.current = null;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setImages(prev => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  // Live Score Calculator
  const computeCompletionStats = () => {
    let totalFields = 45;
    let filledFields = 0;

    // Check primary data fields
    if (data.algemeen?.woning?.adres) filledFields++;
    if (data.algemeen?.woning?.postcode) filledFields++;
    if (data.algemeen?.woning?.plaats) filledFields++;
    if (data.algemeen?.woning?.gebouwtype) filledFields++;
    if (data.algemeen?.woning?.subtype) filledFields++;
    if (data.algemeen?.woning?.daktype) filledFields++;
    if (data.algemeen?.bewoner?.persoon) filledFields++;
    if (data.algemeen?.inspector?.adviseur) filledFields++;
    if (data.algemeen?.inspector?.certificaathouder) filledFields++;

    // Local Installations check
    Object.keys(installations).forEach(key => {
      totalFields++;
      const val = installations[key as keyof typeof installations];
      if (val && val !== '-' && val !== '') filledFields++;
    });

    // Local Constructies check
    constructies.forEach(c => {
      totalFields += 3;
      if (c.type && c.type !== '-') filledFields++;
      if (c.value && c.value !== '-') filledFields++;
      if (c.code && c.code !== '-') filledFields++;
    });

    const percent = Math.round((filledFields / totalFields) * 100);
    return { percent, filledFields, totalFields };
  };

  const { percent, filledFields, totalFields } = computeCompletionStats();

  const handleInstallationChange = (key: string, val: string) => {
    onChange(`installations.${key}`, val);
  };

  const handleConstructieRowChange = (index: number, key: string, val: string) => {
    // 1. Update local state
    setConstructies(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: val };
      return copy;
    });

    // 2. Retrieve the local row that is edited
    const editedLocalRow = { ...constructies[index], [key]: val };
    const targetId = editedLocalRow.id;

    // Check if we already have this construction in the global data.constructies
    const existingIndex = data.constructies ? data.constructies.findIndex(item => item.id === targetId) : -1;

    let updatedGlobalConstructies = data.constructies ? [...data.constructies] : [];

    if (existingIndex !== -1) {
      // Update existing item
      const item = updatedGlobalConstructies[existingIndex];
      const updatedItem = { ...item };
      
      if (key === 'subtitle') updatedItem.invoer = val;
      else if (key === 'type') updatedItem.merk = val;
      else if (key === 'code') updatedItem.code = val;
      else if (key === 'isolatie') updatedItem.isolatie = val;
      else if (key === 'dikte') updatedItem.dikte = val;
      else if (key === 'kozijn') updatedItem.kozijn = val;
      else if (key === 'glas') updatedItem.glas = val;
      else if (key === 'value') {
        if (item.type === 'Raam' || item.type === 'Deur' || item.type === 'Paneel') {
          updatedItem.uGren = val;
        } else {
          updatedItem.rc = val;
        }
      }
      else if (key === 'gValue') updatedItem.g = val;

      updatedGlobalConstructies[existingIndex] = updatedItem;
    } else {
      // Create a brand new item in data.constructies!
      let type: 'Deur' | 'Raam' | 'Gevel' | 'Vloer' | 'Dak' = 'Deur';
      let dakType: string | undefined = undefined;
      
      if (index === 0) type = 'Deur';
      else if (index === 1 || index === 2) type = 'Raam';
      else if (index === 3) type = 'Gevel';
      else if (index === 4) type = 'Vloer';
      else if (index === 5) {
        type = 'Dak';
        dakType = 'Plat dak';
      }
      else if (index === 6) {
        type = 'Dak';
        dakType = 'Hellend dak';
      }

      const newId = `c-invoer-${Date.now()}`;
      
      const newGlobalItem: any = {
        id: newId,
        type,
        naam: `${type} ${editedLocalRow.type || ''}`,
        invoer: key === 'subtitle' ? val : editedLocalRow.subtitle,
        merk: key === 'type' ? val : editedLocalRow.type,
        code: key === 'code' ? val : editedLocalRow.code,
        isolatie: key === 'isolatie' ? val : editedLocalRow.isolatie,
        dikte: key === 'dikte' ? val : (editedLocalRow as any).dikte,
        kozijn: key === 'kozijn' ? val : (editedLocalRow as any).kozijn,
        glas: key === 'glas' ? val : (editedLocalRow as any).glas,
        dakType
      };

      if (type === 'Raam' || type === 'Deur') {
        newGlobalItem.uGren = key === 'value' ? val : editedLocalRow.value;
        newGlobalItem.g = key === 'gValue' ? val : editedLocalRow.gValue;
      } else {
        newGlobalItem.rc = key === 'value' ? val : editedLocalRow.value;
      }

      // Update local state item's id to point to the newly created global id to keep them linked!
      setConstructies(prev => {
        const copy = [...prev];
        copy[index].id = newId;
        return copy;
      });

      updatedGlobalConstructies.push(newGlobalItem);
    }

    onChange('constructies', updatedGlobalConstructies as any);
  };

  const renderInstallationPhotoSlot = (key: string, label: string, defaultUrl?: string) => {
    const activeUrl = images[key] || defaultUrl;
    return (
      <div 
        onClick={() => triggerPhotoUpload(key)}
        className="group relative border border-slate-200 rounded overflow-hidden bg-[#e0e4eb]/30 flex items-center justify-center text-center cursor-pointer hover:bg-neutral-100 hover:border-blue-400 transition aspect-square w-full"
      >
        {activeUrl && activeUrl !== '-' && activeUrl !== '' ? (
          <>
            <img src={activeUrl} alt={label} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity no-print z-10">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  removePhoto(key, e);
                }}
                className="bg-red-600 hover:bg-red-750 text-white rounded p-1 shadow transition cursor-pointer"
                title="Verwijder foto"
              >
                <Trash2 size={11} />
              </button>
            </div>
            {/* Soft dark overlay on hover */}
            <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center p-2 text-neutral-400">
            <ImageIcon size={22} className="text-neutral-300 group-hover:text-blue-500 transition-colors" />
          </div>
        )}
      </div>
    );
  };

  const renderPhotoSlot = (key: string, label: string) => {
    const hasImg = !!images[key];
    return (
      <div 
        onClick={() => triggerPhotoUpload(key)}
        className="group relative border border-dashed border-[#c2c6d4] hover:border-primary/50 bg-[#f8f9fa] rounded p-1.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all aspect-video overflow-hidden"
      >
        {hasImg ? (
          <>
            <img src={images[key]} alt={label} className="w-full h-full object-cover rounded-sm" referrerPolicy="no-referrer" />
            <div className="absolute top-1 right-1 flex gap-1 opaque-button opacity-0 group-hover:opacity-100 transition-opacity z-10">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  removePhoto(key, e);
                }}
                className="bg-red-600 text-white rounded p-1 shadow hover:bg-red-700 transition"
                title="Foto verwijderen"
              >
                <Trash2 size={12} />
              </button>
            </div>
            <div className="absolute bottom-0 text-[9px] bg-black/60 text-white w-full py-0.5 text-center truncate pointer-events-none">
              {label}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center p-2 text-neutral-400">
            <Camera size={20} className="mb-1 text-neutral-400/80 group-hover:text-primary transition-colors" />
            <span className="text-[10px] font-medium leading-tight group-hover:text-primary transition-colors">Foto koppelen</span>
            <span className="text-[8px] text-neutral-400/75 mt-0.5">Slepen of klikken</span>
          </div>
        )}
      </div>
    );
  };

  // Helper field viewer with validation warnings
  const renderField = (
    label: string, 
    value: string, 
    pathOrLocalKey: string, 
    isLocal: boolean = false, 
    type: 'text' | 'select' = 'text',
    options?: string[]
  ) => {
    const isMissing = !value || value === '-' || value.trim() === '';
    const showWarning = validationRun && isMissing;

    return (
      <div className={`p-1.5 rounded transition ${showWarning ? 'bg-amber-50/50 border-l-2 border-amber-500' : 'hover:bg-neutral-50'}`}>
        <div className="flex justify-between items-baseline mb-0.5">
          <label className="text-[10px] font-bold text-neutral-500 tracking-wider uppercase">{label}</label>
          {showWarning && (
            <span className="text-[8px] font-semibold text-amber-600 flex items-center gap-0.5">
              <AlertTriangle size={8} /> Vereist
            </span>
          )}
        </div>
        
        {type === 'select' && options ? (
          <select
            value={value}
            onChange={(e) => {
              if (isLocal) {
                handleInstallationChange(pathOrLocalKey as keyof typeof installations, e.target.value);
              } else {
                onChange(pathOrLocalKey, e.target.value);
              }
            }}
            className={`w-full text-[12px] font-medium bg-transparent border-b border-transparent hover:border-neutral-300 focus:border-primary focus:outline-none py-0.5 text-[#191c1d] ${isMissing ? 'text-amber-600 font-bold' : ''}`}
          >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        ) : (
          <input
            type="text"
            value={value || ''}
            placeholder="-"
            onChange={(e) => {
              if (isLocal) {
                handleInstallationChange(pathOrLocalKey as keyof typeof installations, e.target.value);
              } else {
                onChange(pathOrLocalKey, e.target.value);
              }
            }}
            className={`w-full text-[12px] font-medium bg-transparent border-b border-transparent hover:border-neutral-300 focus:border-primary focus:outline-none py-0.5 text-[#191c1d] ${isMissing ? 'text-amber-600 font-bold placeholder-amber-400' : ''}`}
          />
        )}
      </div>
    );
  };

  // Helper to parse date string back to YYYY-MM-DD for native date input load
  const parseToDateInputValue = (friendlyDate: string): string => {
    if (!friendlyDate) return '';
    const dateStr = friendlyDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    
    const months = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    const parts = dateStr.split(/\s+/);
    if (parts.length === 3) {
      const day = parts[0].padStart(2, '0');
      const monthName = parts[1].toLowerCase();
      const year = parts[2];
      const monthIndex = months.findIndex(m => m === monthName || m.startsWith(monthName.substring(0, 3)));
      if (monthIndex !== -1 && /^\d+$/.test(year) && /^\d+$/.test(day)) {
        const month = String(monthIndex + 1).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    }

    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const rday = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${rday}`;
    }
    return '';
  };

  // Helper to format YYYY-MM-DD to friendly 'DD MMMM YYYY' date string
  const formatToDutchDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const day = String(date.getDate()).padStart(2, '0');
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  // Dedicated Form Cell Renderer matching PDF image perfectly
  const renderFormCell = (
    label: string,
    value: string,
    pathOrLocalKey: string,
    isLocal: boolean = false,
    type: 'text' | 'select' = 'text',
    options?: string[],
    hasCalendarIcon: boolean = false
  ) => {
    // Retrieve flag
    let flag: 'critical' | 'moderate' | 'confirmed' | null = null;
    try {
      const flagsStr = data?.algemeen?.woning?.fieldFlags;
      if (flagsStr) {
        const parsed = typeof flagsStr === 'string' ? JSON.parse(flagsStr) : flagsStr;
        const parts = pathOrLocalKey.split('.');
        const fieldKey = parts[parts.length - 1];
        const snakeKey = fieldKey.replace(/[A-Z]/g, letter => "_" + letter.toLowerCase());
        flag = parsed[snakeKey] || parsed[fieldKey] || null;
      }
    } catch (e) {
      // ignore
    }

    const isDash = !value || value === '-' || value.trim() === '';
    const displayVal = isDash ? '-' : value;
    const isDate = label.toLowerCase().includes('datum') || hasCalendarIcon;

    let cellBgClass = "bg-[#f4f5f7] hover:bg-[#ebedf0]";
    let labelColorClass = "text-neutral-400";
    let borderClass = "";

    if (flag === 'critical') {
      cellBgClass = "bg-red-50 hover:bg-red-100";
      labelColorClass = "text-red-700 font-bold";
      borderClass = "border border-red-300";
    } else if (flag === 'moderate') {
      cellBgClass = "bg-amber-50 hover:bg-amber-100";
      labelColorClass = "text-amber-700 font-bold";
      borderClass = "border border-amber-300";
    } else if (flag === 'confirmed') {
      cellBgClass = "bg-green-50 hover:bg-green-100";
      labelColorClass = "text-green-700 font-bold";
      borderClass = "border border-green-300";
    }

    return (
      <div className="w-full flex flex-col">
        <label className={`text-[8.5px] font-bold tracking-wider block mb-1 uppercase font-sans ${labelColorClass}`}>{label}</label>
        <div className={`flex items-center justify-between gap-1.5 min-h-[25px] px-2 py-1 rounded-[3px] transition duration-150 ${cellBgClass} ${borderClass}`}>
          {type === 'select' && options ? (
            <select
              value={value || ''}
              onChange={(e) => {
                if (isLocal) {
                  handleInstallationChange(pathOrLocalKey as keyof typeof installations, e.target.value);
                } else {
                  onChange(pathOrLocalKey, e.target.value);
                }
              }}
              className="w-full text-[11px] font-medium text-neutral-800 bg-transparent border-none p-0 focus:outline-none focus:ring-0 leading-tight outline-none cursor-pointer"
            >
              {options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={displayVal}
              onChange={(e) => {
                const val = e.target.value;
                if (isLocal) {
                  handleInstallationChange(pathOrLocalKey as keyof typeof installations, val);
                } else {
                  onChange(pathOrLocalKey, val);
                }
              }}
              style={isDate ? { width: `${Math.max(displayVal.length * 7.5, 90)}px` } : undefined}
              className={`${
                isDate ? 'w-auto' : 'w-full'
              } text-[11px] font-medium text-neutral-800 bg-transparent border-none p-0 focus:outline-none focus:ring-0 leading-tight outline-none ${
                isDash ? 'text-neutral-400 font-medium' : ''
              }`}
            />
          )}
          {isDate && (
            <div className="relative inline-flex items-center">
              <button 
                className="text-blue-500 hover:text-blue-700 transition duration-150 p-0.5 rounded cursor-pointer no-print flex-shrink-0" 
                title="Kies datum"
                type="button"
              >
                <Calendar size={13} className="text-[#039be5]" />
              </button>
              <input
                type="date"
                value={parseToDateInputValue(value)}
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  if (selectedVal) {
                    const formatted = formatToDutchDate(selectedVal);
                    if (isLocal) {
                      handleInstallationChange(pathOrLocalKey as keyof typeof installations, formatted);
                    } else {
                      onChange(pathOrLocalKey, formatted);
                    }
                  }
                }}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Kies datum"
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div id="invoersheet-container" className="flex flex-col h-full bg-[#f1f3f4] text-[#191c1d]">
      
      {/* Invisible file input for photos */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Control Workspace Header */}
      <div className="no-print bg-white border-b border-[#e1e3e4] px-6 py-4 flex flex-wrap items-center justify-center gap-4 shrink-0 shadow-xs">
        {/* Tab Selector */}
        <div className="flex bg-neutral-100 p-1 rounded-lg gap-0.5 text-[11px] font-medium border border-neutral-200">
          <button
            onClick={() => setActiveTab('p1')}
            className={`px-3 py-1.5 rounded-md transition ${activeTab === 'p1' ? 'bg-primary text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            1. Identificatie & Algemeen
          </button>
          <button
            onClick={() => setActiveTab('p2')}
            className={`px-3 py-1.5 rounded-md transition ${activeTab === 'p2' ? 'bg-primary text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            2. Installaties
          </button>
          <button
            onClick={() => setActiveTab('p3')}
            className={`px-3 py-1.5 rounded-md transition ${activeTab === 'p3' ? 'bg-primary text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            3. Constructies
          </button>
          <button
            onClick={() => setActiveTab('p4')}
            className={`px-3 py-1.5 rounded-md transition ${activeTab === 'p4' ? 'bg-primary text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            4. Bouwkundig
          </button>
        </div>
      </div>

      {/* Sheet canvas wrapper */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
        
        {/* Printable/exportable page containers */}
        <div 
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }} 
          className="transition-transform duration-100 w-full max-w-[850px] min-h-[1100px] bg-white text-black p-10 relative border border-[#e1e3e4] shadow-md my-4 flex flex-col justify-between print-page"
        >
          {/* Page Background Watermark design */}
          <div className="absolute top-0 right-0 w-32 h-32 pointer-events-none opacity-5 border-t-[40px] border-r-[40px] border-primary" />
          
          <div>
            {/* Header section (Uniform across reports) */}
            <div className="border-b-[1.5px] border-[#00478d] pb-2 mb-6 flex justify-between items-end">
              <div>
                <h1 className="text-[#00478d] text-[15.5px] font-bold tracking-tight">EPA Audit Rapportage</h1>
                <p className="text-neutral-900 text-[11px] font-medium mt-0.5">MassEPA</p>
              </div>
              <div className="text-right">
                <h1 className="text-[#00478d] text-[12px] font-extrabold tracking-tight">Project 202605</h1>
                <p className="text-neutral-900 text-[11px] font-medium mt-0.5">
                  {data.algemeen?.woning?.adres || 'Finstraat 1'}, {data.algemeen?.woning?.plaats?.toLowerCase().includes('almere') ? 'Almere' : (data.algemeen?.woning?.plaats || 'Almere')}
                </p>
              </div>
            </div>

            {/* --- TAB 1: IDENTIFICATIE & ALGEMEEN --- */}
            <AnimatePresence mode="wait">
              {activeTab === 'p1' && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  {/* --- SECTION 1: IDENTIFICATIE --- */}
                  <div className="space-y-4">
                    <div className="border-b border-neutral-300 pb-1 flex justify-between items-center">
                      <h2 className="text-sm font-bold text-[#00478d]">1. Identificatie</h2>
                    </div>
                    
                    <div>
                      <h3 className="text-xs font-bold text-[#00478d] mb-1.5">Bewoner</h3>
                      
                      {/* Bewoner Card */}
                      <div className="border border-slate-200 rounded-lg bg-white p-4 shadow-xs">
                        <div className="grid grid-cols-3 gap-6">
                          {renderFormCell('Name', data.algemeen?.bewoner?.persoon || 'Mevrouw S. van Wessum', 'algemeen.bewoner.persoon')}
                          {renderFormCell('Contact', data.algemeen?.bewoner?.telefoon || '+621354340', 'algemeen.bewoner.telefoon')}
                          {renderFormCell('Email', data.algemeen?.bewoner?.email || 'ssjonker@gmail.com', 'algemeen.bewoner.email')}
                        </div>
                      </div>
                    </div>

                    <div className="pt-1">
                      <h3 className="text-xs font-bold text-[#00478d] mb-1.5">Adviseur</h3>
                      
                      {/* Adviseur Card */}
                      <div className="border-t border-r border-b border-l-[3.5px] border-l-[#00478d] border-slate-200 rounded-lg bg-white p-4 shadow-xs overflow-hidden">
                        <div className="grid grid-cols-3 gap-x-6 gap-y-3">
                          {/* Row 1 */}
                          {renderFormCell('Adviseur Name', data.algemeen?.inspector?.adviseur || 'Mevrouw S. van Wessum', 'algemeen.inspector.adviseur')}
                          {renderFormCell('Certificaathouder', data.algemeen?.inspector?.certificaathouder || '5923.3337.5020', 'algemeen.inspector.certificaathouder')}
                          {renderFormCell('Adress', data.algemeen?.inspector?.adres || '-', 'algemeen.inspector.adres')}

                          {/* Row 2 */}
                          {renderFormCell('Postcode', data.algemeen?.inspector?.postcode || '-', 'algemeen.inspector.postcode')}
                          {renderFormCell('Telephone', data.algemeen?.inspector?.telefoon || '-', 'algemeen.inspector.telefoon')}
                          {renderFormCell('Email', data.algemeen?.inspector?.email || 'joep.esser@buildingid.nl', 'algemeen.inspector.email')}

                          {/* Row 3 */}
                          {renderFormCell('Opnamedatum', data.algemeen?.inspector?.opnamedatum || '06 December 2024', 'algemeen.inspector.opnamedatum', false, 'text', undefined, true)}
                          {renderFormCell('Invoerdatum', data.algemeen?.inspector?.invoerdatum || '23 February 2025', 'algemeen.inspector.invoerdatum', false, 'text', undefined, true)}
                          <div /> {/* Spacer */}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* --- SECTION 2: ALGEMEEN --- */}
                  <div className="space-y-4 pt-2">
                    <div className="border-b border-neutral-300 pb-1 flex justify-between items-center">
                      <h2 className="text-sm font-bold text-[#00478d]">2. Algemeen</h2>
                    </div>
                    
                    <div>
                      <h3 className="text-xs font-bold text-[#00478d] mb-1.5">2.1 General details</h3>
                      
                      {/* 2.1 General Details Card */}
                      <div className="border-t border-r border-b border-l-[3.5px] border-l-[#00478d] border-slate-200 rounded-lg bg-white p-4 shadow-xs overflow-hidden">
                        <div className="grid grid-cols-5 gap-x-4 gap-y-3">
                          {/* Column 1 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Complex', data.algemeen?.woning?.technischComplex || '1690', 'algemeen.woning.technischComplex')}
                            {renderFormCell('Gemeente', data.algemeen?.woning?.gemeent || 'Almere', 'algemeen.woning.gemeent')}
                          </div>
                          {/* Column 2 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Adress', data.algemeen?.woning?.adres || 'Finstraat 1', 'algemeen.woning.adres')}
                            {renderFormCell('Bouwjaar', data.algemeen?.woning?.bouwfase || '1984', 'algemeen.woning.bouwfase')}
                          </div>
                          {/* Column 3 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Postcode', data.algemeen?.woning?.postcode || '1317JA', 'algemeen.woning.postcode')}
                            {renderFormCell('Pand ID', data.algemeen?.woning?.pandId || '003410000029155', 'algemeen.woning.pandId')}
                          </div>
                          {/* Column 4 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Plaats', data.algemeen?.woning?.plaats || 'Almere stad', 'algemeen.woning.plaats')}
                            {renderFormCell('VBO ID', data.algemeen?.woning?.vboId || '0034010000010168', 'algemeen.woning.vboId')}
                          </div>
                          {/* Column 5 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Wijk', data.algemeen?.woning?.wijk || 'Waterwijk', 'algemeen.woning.wijk')}
                            {renderFormCell('SVB-Status', data.algemeen?.woning?.svbStatus || '', 'algemeen.woning.svbStatus')}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1">
                      <h3 className="text-xs font-bold text-[#00478d] mb-1.5">2.2 Technical details</h3>
                      
                      {/* 2.2 Technical Details Card */}
                      <div className="border-t border-r border-b border-l-[3.5px] border-l-[#00478d] border-slate-200 rounded-lg bg-white p-4 shadow-xs overflow-hidden">
                        <div className="grid grid-cols-6 gap-x-4 gap-y-3">
                          {/* Column 1 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Gebouwtype', data.algemeen?.woning?.gebouwtype || '', 'algemeen.woning.gebouwtype')}
                            {renderFormCell('GBO-T_3', data.algemeen?.technical?.gboTs?.[2] || '-', 'algemeen.technical.gboTs.2')}
                          </div>
                          {/* Column 2 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Subtype', data.algemeen?.woning?.subtype || '', 'algemeen.woning.subtype')}
                            {renderFormCell('HWA-VWA', data.algemeen?.technical?.leidingdoorvoeren || 'Aanwezig', 'algemeen.technical.leidingdoorvoeren')}
                          </div>
                          {/* Column 3 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Daktype', data.algemeen?.woning?.daktype || '', 'algemeen.woning.daktype')}
                            {renderFormCell('Aantal', data.algemeen?.technical?.aantal || '2', 'algemeen.technical.aantal')}
                          </div>
                          {/* Column 4 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('Gebouwhoogte', data.algemeen?.woning?.gebouwhoogte || 'Almere stad', 'algemeen.woning.gebouwhoogte')}
                            {renderFormCell('AVR', data.algemeen?.technical?.avr || '3', 'algemeen.technical.avr')}
                          </div>
                          {/* Column 5 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('GBO-T_1', data.algemeen?.technical?.gboTs?.[0] || '42.10 m2', 'algemeen.technical.gboTs.0')}
                            {renderFormCell('Renovatiejaar', (data.algemeen as any)?.woning?.ligging || '2024', 'algemeen.woning.ligging')}
                          </div>
                          {/* Column 6 */}
                          <div className="flex flex-col gap-3">
                            {renderFormCell('GBO-T_2', data.algemeen?.technical?.gboTs?.[1] || '34 m2', 'algemeen.technical.gboTs.1')}
                            <div className="h-[36px]" /> {/* Spacer */}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                </motion.div>
              )}

              {/* --- TAB 2: INSTALLATIES --- */}
              {activeTab === 'p2' && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  <div className="border-b border-neutral-200 pb-2.5 flex justify-between items-center no-print">
                    <h2 className="text-sm font-bold text-[#00478d] flex items-center gap-1.5 font-sans">
                      <span>3. Installaties</span>
                    </h2>
                    {onViewChange && (
                      <button 
                        onClick={() => onViewChange('installatie')}
                        className="text-[11px] font-bold text-sky-700 hover:text-sky-950 flex items-center gap-1.5 transition-all no-print cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-[4px] shadow-2xs font-sans"
                      >
                        <Wrench size={11} className="text-sky-600" />
                        <span>Bewerk in Installaties</span>
                      </button>
                    )}
                  </div>
                  <div className="border-b border-neutral-200 pb-1.5 hidden print:block">
                    <h2 className="text-sm font-bold text-[#00478d]">3. Installaties</h2>
                  </div>

                  <div className="flex flex-col gap-6">
                    {/* 3.1 Ventilatie Card */}
                    <div className="border border-slate-200 border-l-[3.5px] border-l-[#00478d] rounded-lg bg-white p-4 shadow-sm flex flex-col md:flex-row gap-5">
                       {/* Left: Fields Grid */}
                      <div className="flex-grow md:w-[72%]">
                        <h3 className="text-xs font-bold text-[#00478d] mb-3 flex items-center justify-between gap-1.5 w-full">
                          <span className="flex items-center gap-1.5"><Wind size={14} className="text-[#00478d]" /> 3.1 Ventilatie</span>
                          {onViewChange && (
                            <button 
                              onClick={() => onViewChange('installatie')}
                              className="text-[10px] font-bold text-[#039be5] hover:text-[#0288d1] hover:underline no-print cursor-pointer bg-sky-50/50 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100/50 transition-all font-sans"
                            >
                              Configureer &rarr;
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 mt-1">
                          <div>{renderFormCell('SYSTEEM', installations.ventSysteem, 'ventSysteem', true)}</div>
                          <div>{renderFormCell('MERK & TYPE', installations.ventMerkType, 'ventMerkType', true)}</div>
                          <div>{renderFormCell('SPECS/BCRG', installations.ventSpecsBcrg, 'ventSpecsBcrg', true)}</div>
                          <div>{renderFormCell('VENTILATIESYSTEEM', installations.ventVentilatiesysteem, 'ventVentilatiesysteem', true)}</div>
                          <div>{renderFormCell('SUBSYSTEEM', installations.ventSubsysteem, 'ventSubsysteem', true)}</div>
                          <div>{renderFormCell('LUCHTDICHTHEID', installations.ventLuchtdichtheid, 'ventLuchtdichtheid', true)}</div>
                          <div>{renderFormCell('VENTILATOREN', installations.ventVentilatoren, 'ventVentilatoren', true)}</div>
                          <div>{renderFormCell('TYPE VENTILATOR', installations.ventTypeVentilator, 'ventTypeVentilator', true)}</div>
                          <div className="col-span-2 md:col-span-1">{renderFormCell('CODE', installations.ventCode, 'ventCode', true)}</div>
                        </div>
                      </div>
                      
                      {/* Right: Visual Evidence (2 slots) */}
                      <div className="w-full md:w-[28%] flex-shrink-0 flex flex-row md:flex-col gap-2.5">
                        <div className="flex-1 min-w-[100px]">
                          {renderInstallationPhotoSlot('vent', 'Ventilatiesysteem 1', images.vent)}
                        </div>
                        <div className="flex-1 min-w-[100px]">
                          {renderInstallationPhotoSlot('vent_extra', 'Ventilatiesysteem 2')}
                        </div>
                      </div>
                    </div>

                    {/* 3.2 Verwarming Card */}
                    <div className="border border-slate-200 border-l-[3.5px] border-l-[#00478d] rounded-lg bg-white p-4 shadow-sm flex flex-col md:flex-row gap-5">
                      {/* Left: Fields Grid */}
                      <div className="flex-grow md:w-[72%]">
                        <h3 className="text-xs font-bold text-[#00478d] mb-3 flex items-center justify-between gap-1.5 w-full">
                          <span className="flex items-center gap-1.5"><Flame size={14} className="text-[#00478d]" /> 3.2 Verwarming</span>
                          {onViewChange && (
                            <button 
                              onClick={() => onViewChange('installatie')}
                              className="text-[10px] font-bold text-[#039be5] hover:text-[#0288d1] hover:underline no-print cursor-pointer bg-sky-50/50 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100/50 transition-all font-sans"
                            >
                              Configureer &rarr;
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 mt-1">
                          <div>{renderFormCell('SYSTEEM', installations.verwarmSysteem, 'verwarmSysteem', true)}</div>
                          <div>{renderFormCell('MERK & TYPE', installations.verwarmMerkType, 'verwarmMerkType', true)}</div>
                          <div>{renderFormCell('SPECS/BCRG', installations.verwarmSpecsBcrg, 'verwarmSpecsBcrg', true)}</div>
                          <div>{renderFormCell('TYPEOPWEKKER', installations.verwarmTypeopwekker, 'verwarmTypeopwekker', true)}</div>
                          <div>{renderFormCell('TYPE TOESTEL', installations.verwarmTypeToestel, 'verwarmTypeToestel', true)}</div>
                          <div>{renderFormCell('DISTRIBUTIEMEDIUM', installations.verwarmDistributiemedium, 'verwarmDistributiemedium', true)}</div>
                          <div>{renderFormCell('WATERTEMPERATUUR', installations.verwarmWatertemprater, 'verwarmWatertemprater', true)}</div>
                          <div>{renderFormCell('AFGIFTESYSTEEM', installations.verwarmAfgiftesysteem, 'verwarmAfgiftesysteem', true)}</div>
                          <div>{renderFormCell('CODE', installations.verwarmCode, 'verwarmCode', true)}</div>
                          <div>{renderFormCell('REGELING', installations.verwarmRegeling, 'verwarmRegeling', true)}</div>
                        </div>
                      </div>
                      
                      {/* Right: Visual Evidence (2 slots) */}
                      <div className="w-full md:w-[28%] flex-shrink-0 flex flex-row md:flex-col gap-2.5">
                        <div className="flex-1 min-w-[100px]">
                          {renderInstallationPhotoSlot('ketel', 'Verwarming opwekker 1', images.ketel)}
                        </div>
                        <div className="flex-1 min-w-[100px]">
                          {renderInstallationPhotoSlot('ketel_extra', 'Verwarming opwekker 2')}
                        </div>
                      </div>
                    </div>

                    {/* 3.3 Tapwater Card */}
                    <div className="border border-slate-200 border-l-[3.5px] border-l-[#00478d] rounded-lg bg-white p-4 shadow-sm flex flex-col md:flex-row gap-5">
                      {/* Left: Fields Grid */}
                      <div className="flex-grow md:w-[72%]">
                        <h3 className="text-xs font-bold text-[#00478d] mb-3 flex items-center justify-between gap-1.5 w-full">
                          <span className="flex items-center gap-1.5"><Droplet size={14} className="text-[#00478d]" /> 3.3 Tapwater</span>
                          {onViewChange && (
                            <button 
                              onClick={() => onViewChange('installatie')}
                              className="text-[10px] font-bold text-[#039be5] hover:text-[#0288d1] hover:underline no-print cursor-pointer bg-sky-50/50 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100/50 transition-all font-sans"
                            >
                              Configureer &rarr;
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 mt-1">
                          <div>{renderFormCell('SYSTEEM', installations.tapSysteem, 'tapSysteem', true)}</div>
                          <div>{renderFormCell('MERK & TYPE', installations.tapMerkType, 'tapMerkType', true)}</div>
                          <div>{renderFormCell('TYPE INSTALLATIE', installations.tapTypeInstallatie, 'tapTypeInstallatie', true)}</div>
                          <div>{renderFormCell('AFGIFTE KEUKEN', installations.tapAfgifteKeuken, 'tapAfgifteKeuken', true)}</div>
                          <div>{renderFormCell('AFGIFTE BADKAMER', installations.tapAfgifteBadkamer, 'tapAfgifteBadkamer', true)}</div>
                          <div>{renderFormCell('CIRCULATIELEIDING', installations.tapCirculatieleiding, 'tapCirculatieleiding', true)}</div>
                          <div>{renderFormCell('DWTW', installations.tapDwtw, 'tapDwtw', true)}</div>
                          <div>{renderFormCell('CODE', installations.tapCode, 'tapCode', true)}</div>
                        </div>
                      </div>
                      
                      {/* Right: Visual Evidence (1 tall/square slot) */}
                      <div className="w-full md:w-[28%] flex-shrink-0 flex flex-col">
                        <div className="w-full animate-fade-in">
                          {renderInstallationPhotoSlot('tapwater', 'Tapwater opwekker', images.tapwater)}
                        </div>
                      </div>
                    </div>

                    {/* 3.4 Koeling Card */}
                    <div className="border border-slate-200 border-l-[3.5px] border-l-[#00478d] rounded-lg bg-white p-4 shadow-sm flex flex-col md:flex-row gap-5">
                      {/* Left: Fields Grid */}
                      <div className="flex-grow md:w-[72%]">
                        <h3 className="text-xs font-bold text-[#00478d] mb-3 flex items-center justify-between gap-1.5 w-full">
                          <span className="flex items-center gap-1.5"><Snowflake size={14} className="text-[#00478d]" /> 3.4 Koeling</span>
                          {onViewChange && (
                            <button 
                              onClick={() => onViewChange('installatie')}
                              className="text-[10px] font-bold text-[#039be5] hover:text-[#0288d1] hover:underline no-print cursor-pointer bg-sky-50/50 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100/50 transition-all font-sans"
                            >
                              Configureer &rarr;
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 mt-1">
                          <div>{renderFormCell('SYSTEEM', installations.koelSysteem, 'koelSysteem', true)}</div>
                          <div>{renderFormCell('MERK & TYPE', installations.koelMerkType, 'koelMerkType', true)}</div>
                          <div>{renderFormCell('EXPANSIE', installations.koelExpansie, 'koelExpansie', true)}</div>
                          <div>{renderFormCell('DISTRIBUTIEMEDIUM', installations.koelDistributiemedium, 'koelDistributiemedium', true)}</div>
                          <div>{renderFormCell('AFGIFTESYSTEEM', installations.koelAfgiftesysteem, 'koelAfgiftesysteem', true)}</div>
                          <div>{renderFormCell('REGELING', installations.koelRegeling, 'koelRegeling', true)}</div>
                        </div>
                      </div>
                      
                      {/* Right: Visual Evidence (1 tall/square slot) */}
                      <div className="w-full md:w-[28%] flex-shrink-0 flex flex-col">
                        <div className="w-full animate-fade-in">
                          {renderInstallationPhotoSlot('koeling', 'Koelsysteem')}
                        </div>
                      </div>
                    </div>

                    {/* 3.5 Zonne-panelen Card */}
                    <div className="border border-slate-200 border-l-[3.5px] border-l-[#00478d] rounded-lg bg-white p-4 shadow-sm flex flex-col md:flex-row gap-5">
                      {/* Left: Fields Grid */}
                      <div className="flex-grow md:w-[72%]">
                        <h3 className="text-xs font-bold text-[#00478d] mb-3 flex items-center justify-between gap-1.5 w-full">
                          <span className="flex items-center gap-1.5"><Sun size={14} className="text-[#00478d]" /> 3.5 Zonne-panelen</span>
                          {onViewChange && (
                            <button 
                              onClick={() => onViewChange('installatie')}
                              className="text-[10px] font-bold text-[#039be5] hover:text-[#0288d1] hover:underline no-print cursor-pointer bg-sky-50/50 hover:bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100/50 transition-all font-sans"
                            >
                              Configureer &rarr;
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 mt-1">
                          <div>{renderFormCell('AANTAL', installations.zonAantal, 'zonAantal', true)}</div>
                          <div>{renderFormCell('HELLINGSHOEK', installations.zonHellingshook, 'zonHellingshook', true)}</div>
                          <div>{renderFormCell('WATTPIEKVERMOGEN', installations.zonWattpiekvermogen, 'zonWattpiekvermogen', true)}</div>
                          <div>{renderFormCell('MERK & TYPE', installations.zonMerkType, 'zonMerkType', true)}</div>
                          <div>{renderFormCell('BOUWINTEGRATIE', installations.zonBouwintegratie, 'zonBouwintegratie', true)}</div>
                          <div>{renderFormCell('OPP. PER PANELEN', installations.zonOppPerPanelen, 'zonOppPerPanelen', true)}</div>
                          <div className="col-span-2">{renderFormCell('CODE', installations.zonCode, 'zonCode', true)}</div>
                        </div>
                      </div>
                      
                      {/* Right: Visual Evidence (1 tall/square slot) */}
                      <div className="w-full md:w-[28%] flex-shrink-0 flex flex-col">
                        <div className="w-full animate-fade-in">
                          {renderInstallationPhotoSlot('solar', 'PV zonne-energiesysteem', images.solar)}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* --- TAB 3: CONSTRUCTIES --- */}
              {activeTab === 'p3' && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  <div className="border-b border-neutral-200 pb-2 mb-2 flex justify-between items-center">
                    <h2 className="text-base font-black text-[#00478d] tracking-tight font-sans">
                      4. Constructie
                    </h2>
                    {onViewChange && (
                      <button
                        onClick={() => onViewChange('constructie')}
                        className="px-3 py-1 bg-[#00478d]/5 hover:bg-[#00478d]/10 text-[#00478d] rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer no-print shrink-0"
                      >
                        <Ruler size={11} strokeWidth={2.5} />
                        Naar Bouwkundig's Constructiepagina
                      </button>
                    )}
                  </div>

                  {/* 4.1 Deur / Raam / Paneel */}
                  <div className="space-y-3">
                    <h3 className="text-[12.5px] font-black text-neutral-800 tracking-tight font-sans">
                      4.1 Deur / Raam / Paneel
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {/* CARD 1: DEUR */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-sm transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Deur</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[0]?.subtitle || 'Beslisschema'}
                            onChange={(e) => handleConstructieRowChange(0, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[0]?.type || '-'}
                                onChange={(e) => handleConstructieRowChange(0, 'type', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-extrabold text-neutral-800 py-0.5 font-mono"
                                value={constructies[0]?.code || '-'}
                                onChange={(e) => handleConstructieRowChange(0, 'code', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Isolatie Aanwezig</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-bold text-neutral-800 py-0.5"
                                value={constructies[0]?.isolatie || 'Ja'}
                                onChange={(e) => handleConstructieRowChange(0, 'isolatie', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div className="grid grid-cols-2 gap-2 mt-auto">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">U-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[0]?.value || '2.00'}
                                  onChange={(e) => handleConstructieRowChange(0, 'value', e.target.value)}
                                />
                              </div>
                              <span className="text-[9px] text-neutral-400 block mt-0.5">W/(m2.K)</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">G-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[0]?.gValue || '-'}
                                  onChange={(e) => handleConstructieRowChange(0, 'gValue', e.target.value)}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* CARD 2: RAAM */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Raam</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[1]?.subtitle || 'Kwaliteitsverklaring'}
                            onChange={(e) => handleConstructieRowChange(1, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[1]?.type || 'K-Vision HR++'}
                                onChange={(e) => handleConstructieRowChange(1, 'type', e.target.value)}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Kozijn</span>
                                <input 
                                  className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-medium text-neutral-800 py-0.5"
                                  value={(constructies[1] as any)?.kozijn || 'Kunststof'}
                                  onChange={(e) => handleConstructieRowChange(1, 'kozijn', e.target.value)}
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Glas</span>
                                <input 
                                  className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-medium text-neutral-800 py-0.5"
                                  value={(constructies[1] as any)?.glas || 'HR++'}
                                  onChange={(e) => handleConstructieRowChange(1, 'glas', e.target.value)}
                                />
                              </div>
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[1]?.code || '2022156GK'}
                                onChange={(e) => handleConstructieRowChange(1, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div className="grid grid-cols-2 gap-2 mt-auto">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">U-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[1]?.value || '1.10'}
                                  onChange={(e) => handleConstructieRowChange(1, 'value', e.target.value)}
                                />
                              </div>
                              <span className="text-[9px] text-neutral-400 block mt-0.5">W/(m2.K)</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">G-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[1]?.gValue || '0.46'}
                                  onChange={(e) => handleConstructieRowChange(1, 'gValue', e.target.value)}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* CARD 3: RAAM (DAK) */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Raam (Dak)</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[2]?.subtitle || 'Kwaliteitsverklaring'}
                            onChange={(e) => handleConstructieRowChange(2, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[2]?.type || 'Velux GGL FK06'}
                                onChange={(e) => handleConstructieRowChange(2, 'type', e.target.value)}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Kozijn</span>
                                <input 
                                  className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-medium text-neutral-800 py-0.5"
                                  value={(constructies[2] as any)?.kozijn || 'Kunststof'}
                                  onChange={(e) => handleConstructieRowChange(2, 'kozijn', e.target.value)}
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Glas</span>
                                <input 
                                  className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-medium text-neutral-800 py-0.5"
                                  value={(constructies[2] as any)?.glas || 'HR++'}
                                  onChange={(e) => handleConstructieRowChange(2, 'glas', e.target.value)}
                                />
                              </div>
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[2]?.code || '2023163GK'}
                                onChange={(e) => handleConstructieRowChange(2, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div className="grid grid-cols-2 gap-2 mt-auto">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">U-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[2]?.value || '1.30'}
                                  onChange={(e) => handleConstructieRowChange(2, 'value', e.target.value)}
                                />
                              </div>
                              <span className="text-[9px] text-neutral-400 block mt-0.5">W/(m2.K)</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">G-waarde</span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <input 
                                  className="w-16 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-neutral-800"
                                  value={constructies[2]?.gValue || '0.46'}
                                  onChange={(e) => handleConstructieRowChange(2, 'gValue', e.target.value)}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4.2 Gevel / Vloer / Platdak / Hellenddak */}
                  <div className="space-y-3 pt-4">
                    <h3 className="text-[12.5px] font-black text-neutral-800 tracking-tight font-sans">
                      4.2 Gevel / Vloer / Platdak / Hellenddak
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {/* CARD 4: GEVEL */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Gevel</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[3]?.subtitle || 'Kwaliteitsverklaring'}
                            onChange={(e) => handleConstructieRowChange(3, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[3]?.type || 'H2Foam Lite'}
                                onChange={(e) => handleConstructieRowChange(3, 'type', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Isolatiedikte</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={(constructies[3] as any)?.dikte || '60 mm'}
                                onChange={(e) => handleConstructieRowChange(3, 'dikte', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[3]?.code || '20210007GK'}
                                onChange={(e) => handleConstructieRowChange(3, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div>
                            <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">Rc-value</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                              <input 
                                className="w-24 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-[#128a43]"
                                value={constructies[3]?.value || '1.56'}
                                onChange={(e) => handleConstructieRowChange(3, 'value', e.target.value)}
                              />
                            </div>
                            <span className="text-[9px] text-[#9a9fa5] block mt-0.5">[m2.K/W]</span>
                          </div>
                        </div>
                      </div>

                      {/* CARD 5: VLOER */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Vloer</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[4]?.subtitle || 'Beslisschema'}
                            onChange={(e) => handleConstructieRowChange(4, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[4]?.type || '-'}
                                onChange={(e) => handleConstructieRowChange(4, 'type', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Isolatiedikte</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={(constructies[4] as any)?.dikte || '90 mm'}
                                onChange={(e) => handleConstructieRowChange(4, 'dikte', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[4]?.code || '-'}
                                onChange={(e) => handleConstructieRowChange(4, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div>
                            <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">Rc-value</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                              <input 
                                className="w-24 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-[#128a43]"
                                value={constructies[4]?.value || '2.15'}
                                onChange={(e) => handleConstructieRowChange(4, 'value', e.target.value)}
                              />
                            </div>
                            <span className="text-[9px] text-neutral-400 block mt-0.5">W/(m2.K)</span>
                          </div>
                        </div>
                      </div>

                      {/* CARD 6: PLATDAK */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Platdak</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[5]?.subtitle || 'Beslisschema'}
                            onChange={(e) => handleConstructieRowChange(5, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[5]?.type || 'PUR/PIR'}
                                onChange={(e) => handleConstructieRowChange(5, 'type', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Isolatiedikte</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={(constructies[5] as any)?.dikte || '100 mm'}
                                onChange={(e) => handleConstructieRowChange(5, 'dikte', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[5]?.code || '-'}
                                onChange={(e) => handleConstructieRowChange(5, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div>
                            <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">Rc-value</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                              <input 
                                className="w-24 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-[#128a43]"
                                value={constructies[5]?.value || '2.44'}
                                onChange={(e) => handleConstructieRowChange(5, 'value', e.target.value)}
                              />
                            </div>
                            <span className="text-[9px] text-[#9b9fa5] block mt-0.5">W/(m2.K)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
                      {/* CARD 7: HELLENDDAK */}
                      <div className="border border-neutral-200 rounded-[10px] bg-white p-4.5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[#00478d] text-sm font-extrabold font-sans">Hellenddak</span>
                            <span className="flex items-center gap-1 bg-[#eefcf3] text-[#128a43] border border-[#d2f4df] px-2 py-0.5 rounded-full text-[10px] font-bold">
                              <Check size={10} strokeWidth={3} /> Isolatie
                            </span>
                          </div>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-neutral-400 italic text-[11px] text-neutral-500 mb-2.5 font-sans"
                            value={constructies[6]?.subtitle || 'Kwaliteitsverklaring'}
                            onChange={(e) => handleConstructieRowChange(6, 'subtitle', e.target.value)}
                          />
                          
                          <div className="space-y-2 mt-1">
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Merk & Type</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={constructies[6]?.type || 'Unidek Reno dekfolie'}
                                onChange={(e) => handleConstructieRowChange(6, 'type', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Isolatiedikte</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11.5px] font-medium text-neutral-800 py-0.5"
                                value={(constructies[6] as any)?.dikte || '189 mm'}
                                onChange={(e) => handleConstructieRowChange(6, 'dikte', e.target.value)}
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-[#9a9fa5] font-bold tracking-wider uppercase block">Code</span>
                              <input 
                                className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[11px] font-extrabold text-[#111827] py-0.5 font-mono"
                                value={constructies[6]?.code || '20210140GK'}
                                onChange={(e) => handleConstructieRowChange(6, 'code', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <hr className="border-neutral-100 my-3" />
                          <div>
                            <span className="text-[9px] text-[#9a9fa5] font-black tracking-wider uppercase block">Rc-value</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                              <input 
                                className="w-24 bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-[#00478d] text-[18px] font-bold text-[#128a43]"
                                value={constructies[6]?.value || '6.32'}
                                onChange={(e) => handleConstructieRowChange(6, 'value', e.target.value)}
                              />
                            </div>
                            <span className="text-[9px] text-[#9b9fa5] block mt-0.5">W/(m2.K)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>


                </motion.div>
              )}

              {/* --- TAB 4: BOUWKUNDIG --- */}
              {activeTab === 'p4' && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  {/* Title Headers */}
                  <div className="space-y-1 pb-1 border-b border-neutral-100">
                    <h2 className="text-lg font-bold font-sans text-[#1d4ed8] underline decoration-blue-500/30 underline-offset-4">5. Bouwkundig</h2>
                    <h3 className="text-sm font-bold font-sans text-[#1d4ed8] pl-2 underline decoration-blue-500/30 underline-offset-4">5.1 Gevel</h3>
                    <h4 className="text-xs font-bold font-sans text-[#1d4ed8] pl-4 underline decoration-blue-500/30 underline-offset-4">5.1.1 Voorgevel</h4>
                  </div>

                  {/* Main Voorgevel Characteristics layout */}
                  <div className="flex flex-col md:flex-row gap-6 mt-3">
                    {/* Left Custom Characteristics Card */}
                    <div className="border-[1.5px] border-blue-400 rounded-[14px] bg-white p-4 w-full md:w-[300px] shadow-xs flex flex-col justify-center">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 text-[11px]">
                        <div>
                          <span className="text-[10px] font-bold text-neutral-850 underline decoration-red-500/30 block mb-0.5">Isolatie</span>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-blue-400 text-[11.5px] text-neutral-700 font-medium py-0.5"
                            value={bouwkundig.voorgevelIso}
                            onChange={(e) => setBouwkundig(prev => ({ ...prev, voorgevelIso: e.target.value }))}
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-neutral-850 underline decoration-red-500/30 block mb-0.5">Orientation</span>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-blue-400 text-[11.5px] text-neutral-700 font-medium py-0.5"
                            value={bouwkundig.voorgevelOri}
                            onChange={(e) => setBouwkundig(prev => ({ ...prev, voorgevelOri: e.target.value }))}
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-neutral-850 underline decoration-red-500/30 block mb-0.5">Grenst aan</span>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-blue-400 text-[11.5px] text-neutral-700 font-medium py-0.5"
                            value={bouwkundig.voorgevelGrens}
                            onChange={(e) => setBouwkundig(prev => ({ ...prev, voorgevelGrens: e.target.value }))}
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-neutral-850 underline decoration-red-500/30 block mb-0.5">Oppervlakte</span>
                          <input 
                            className="w-full bg-transparent border-b border-transparent hover:border-dashed hover:border-neutral-300 focus:outline-none focus:border-blue-400 text-[11.5px] text-neutral-700 font-medium py-0.5"
                            value={bouwkundig.voorgevelArea}
                            onChange={(e) => setBouwkundig(prev => ({ ...prev, voorgevelArea: e.target.value }))}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right: 3 Facade Photos */}
                    <div className="flex-1 grid grid-cols-3 gap-3">
                      {['voorgevel_p1', 'voorgevel_p2', 'voorgevel_p3'].map((key) => {
                        const imgUrl = images[key];
                        return (
                          <div 
                            key={key} 
                            onClick={() => triggerPhotoUpload(key)}
                            className="group relative border border-neutral-200 hover:border-blue-400 rounded-[12px] overflow-hidden bg-neutral-50 shadow-xs hover:shadow-md transition duration-200 cursor-pointer aspect-[4/3]"
                          >
                            {imgUrl ? (
                              <>
                                <img 
                                  src={imgUrl} 
                                  alt="Voorgevel" 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removePhoto(key, e);
                                    }}
                                    className="bg-red-600 hover:bg-red-750 text-white rounded p-1 shadow transition cursor-pointer flex items-center justify-center"
                                    title="Verwijder foto"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 gap-1">
                                <Camera size={20} strokeWidth={1.5} />
                                <span className="text-[9px] font-bold uppercase">Foto</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1.5 pointer-events-none">
                              <Camera size={14} /> Upload
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2x2 Grid of Opening Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                    {bouwkundig.kozijnenVoorgevel.map((k, index) => {
                      const imgKey = k.imgKey || (k.id === 'W4' ? 'voorgevel_p3' : 'kozijnD1');
                      const imgUrl = images[imgKey];
                      return (
                        <div 
                          key={k.id}
                          className="border-[1.5px] border-blue-400/80 rounded-[24px] bg-white p-5 shadow-xs flex justify-between gap-5 relative group"
                        >
                          {/* Left Column: List of 8 Fields */}
                          <div className="flex-1 flex flex-col justify-between space-y-1">
                            {/* Line 1: Tag */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-850 text-[11px] underline decoration-red-500/30 tracking-wide">Tag</span>
                              <div className="flex items-center gap-1.5 justify-end">
                                <input 
                                  className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-20 py-0.5"
                                  value={k.id}
                                  onChange={(e) => {
                                    const copy = [...bouwkundig.kozijnenVoorgevel];
                                    copy[index].id = e.target.value;
                                    setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                  }}
                                />
                                <span className="text-[9px] text-neutral-600 font-bold ml-0.5 select-none">photo</span>
                              </div>
                            </div>

                            {/* Line 2: Area */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-850 text-[11px] tracking-wide">Area</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-24 py-0.5"
                                value={k.area}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].area = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 3: Constructie */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-850 text-[11px] underline decoration-red-500/30 tracking-wide">Constructie</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-28 py-0.5"
                                value={k.constructie}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].constructie = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 4: Zonwering */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-850 text-[11px] underline decoration-red-500/30 tracking-wide">Zonwering</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-24 py-0.5"
                                value={k.zonwering}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].zonwering = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 5: hb */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-800 text-[11px] underline decoration-red-500/30 tracking-wide">hb</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-20 py-0.5 placeholder-neutral-300"
                                placeholder="..."
                                value={k.hb}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].hb = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 6: bb */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-800 text-[11px] underline decoration-red-500/30 tracking-wide">bb</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-20 py-0.5 placeholder-neutral-300"
                                placeholder="..."
                                value={k.bb}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].bb = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 7: ho */}
                            <div className="flex justify-between items-center py-0.5 border-b border-dashed border-neutral-100">
                              <span className="font-bold text-neutral-800 text-[11px] underline decoration-red-500/30 tracking-wide">ho</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-20 py-0.5 placeholder-neutral-300"
                                placeholder="..."
                                value={k.ho}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].ho = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>

                            {/* Line 8: Belemmering */}
                            <div className="flex justify-between items-center py-0.5">
                              <span className="font-bold text-neutral-850 text-[11px] underline decoration-red-500/30 tracking-wide">Belemmering</span>
                              <input 
                                className="bg-transparent text-[11.5px] font-medium text-neutral-800 text-right focus:outline-none hover:bg-neutral-50 rounded px-1 w-24 py-0.5"
                                value={k.belemmering}
                                onChange={(e) => {
                                  const copy = [...bouwkundig.kozijnenVoorgevel];
                                  copy[index].belemmering = e.target.value;
                                  setBouwkundig(prev => ({ ...prev, kozijnenVoorgevel: copy }));
                                }}
                              />
                            </div>
                          </div>

                          {/* Right Column: Custom Kozijn Photo with upload capability */}
                          <div 
                            onClick={() => triggerPhotoUpload(imgKey)}
                            className="w-[120px] rounded-[18px] overflow-hidden bg-neutral-50 flex items-center justify-center relative shadow-xs hover:shadow-sm cursor-pointer transition select-none border border-neutral-150 group-hover:border-blue-400"
                          >
                            {imgUrl ? (
                              <>
                                <img 
                                  src={imgUrl} 
                                  alt={`${k.id}`} 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removePhoto(imgKey, e);
                                    }}
                                    className="bg-red-600 hover:bg-red-750 text-white rounded p-1 shadow transition cursor-pointer flex items-center justify-center"
                                    title="Verwijder foto"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="flex flex-col items-center justify-center text-neutral-400 gap-1">
                                <ImageIcon size={24} strokeWidth={1.5} />
                                <span className="text-[9px] font-bold uppercase">Foto</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1.5 pointer-events-none">
                              <Camera size={14} /> Upload
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>



        </div>

      </div>

      {/* Styled print block for @media print override */}
      <style>{`
        @media print {
          body, html, #root {
            background: white !important;
            color: black !important;
            height: auto !important;
            width: 100% !important;
            overflow: visible !important;
          }
          aside, header, nav, .no-print, #invoersheet-container > div:first-child, #invoersheet-container > div:nth-child(2) {
            display: none !important;
          }
          .print-page {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 2.5cm !important;
            width: 100% !important;
            height: auto !important;
            min-height: auto !important;
            transform: none !important;
            page-break-after: always;
            box-sizing: border-box;
          }
          #invoersheet-container {
            overflow: visible !important;
            display: block !important;
            background: white !important;
          }
        }
      `}</style>

    </div>
  );
};

export default InvoersheetView;
