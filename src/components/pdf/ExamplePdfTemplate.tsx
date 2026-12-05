import React, { useMemo, useEffect, useState } from 'react';
import { getPhotoDisplayUrl } from '../../services/api';

interface ExamplePdfTemplateProps {
  data?: any;
}

const ExamplePdfTemplate: React.FC<ExamplePdfTemplateProps> = ({ data }) => {
  const currentDate = new Date().toLocaleDateString('nl-NL');
  
  // Safe extraction of data with fallbacks
  const algemeen = data?.algemeen || {};
  const bewoner = algemeen.bewoner || {};
  const inspector = algemeen.inspector || {};
  const woning = algemeen.woning || {};
  const technical = algemeen.technical || {};
  const bidIntern = algemeen.bidIntern || {};
  
  const installationsList = data?.allInstallations || [];
  if (installationsList.length === 0 && data?.installations) {
    installationsList.push({
      id: '1',
      details: data.installations
    });
  }

  const currentAddress = algemeen.woning?.adres || 'default_address';

  const [images, setImages] = useState<Record<string, string>>({});
  const [interiorPhotos, setInteriorPhotos] = useState<Record<string, string[]>>({});

  useEffect(() => {
    try {
      const storedImages = localStorage.getItem(`invoersheet_images_${currentAddress}`);
      if (storedImages) setImages(JSON.parse(storedImages));
    } catch {}
    
    try {
      const stored = localStorage.getItem('massEPA_photos_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.interior) {
           const aggregated: Record<string, string[]> = {};
           for (const categories of Object.values(parsed.interior)) {
             for (const [category, urls] of Object.entries(categories as Record<string, string[]>)) {
               if (!aggregated[category]) aggregated[category] = [];
               aggregated[category].push(...(urls as string[]));
             }
           }
           setInteriorPhotos(aggregated);
        }
      }
    } catch {}
  }, [currentAddress]);

  const getInstPhotos = (inst: any, categoryName: string) => {
    const instId = inst.id || '1';
    const targetDetails = inst.details || data?.installations || {};

    let baseKey = '';
    if (categoryName === 'Verwarming') baseKey = 'ketel';
    else if (categoryName === 'Ventilatie') baseKey = 'vent';
    else if (categoryName === 'Tapwater') baseKey = 'tapwater';
    else if (categoryName === 'Koeling') baseKey = 'koeling';
    else if (categoryName === 'Zonne-panelen') baseKey = 'solar';

    const slots = [baseKey, `${baseKey}_extra`, `${baseKey}_3`, `${baseKey}_4`];
    const maxPhotos = 4;
    const activePhotos: string[] = [];

    const dbPhotos = (data?.photos || [])
      .filter((p: any) => p.scope === 'installation' && p.category === categoryName && String(p.room_id) === String(instId))
      .map((p: any) => p.dataUrl || getPhotoDisplayUrl(p.file_url || p.fileUrl));
      
    const filesKey = `files_${categoryName.replace(/[^a-zA-Z0-9_]/g, '')}`;
    const localFiles = targetDetails[filesKey] || [];
    
    const categoryFiles = [...dbPhotos];
    localFiles.forEach((lf: any) => {
      const url = lf.dataUrl || getPhotoDisplayUrl(lf.file_url || lf.fileUrl);
      if (url && !categoryFiles.includes(url)) {
        categoryFiles.push(url);
      }
    });

    for (let i = 0; i < maxPhotos; i++) {
      const slotKey = slots[i];
      let selectedIndexVal = targetDetails[`selectedPhotoIndex_${slotKey}`];
      if (instId && targetDetails[`inst_${instId}_selectedPhotoIndex_${slotKey}`] !== undefined) {
        selectedIndexVal = targetDetails[`inst_${instId}_selectedPhotoIndex_${slotKey}`];
      }
      
      const index = selectedIndexVal !== undefined ? parseInt(selectedIndexVal, 10) : (i < 2 ? i : -1);
      
      let url = undefined;
      if (index !== -1) {
        url = categoryFiles[index] || images[slotKey];
        if (!url) {
           if (categoryName === 'Verwarming') {
             url = (interiorPhotos['Heating system - merk & type'] || interiorPhotos['Heating system'] || [])[index];
           } else if (categoryName === 'Ventilatie') {
             url = (interiorPhotos['Ventilation panel'] || interiorPhotos['Ventilation grill'] || [])[index];
           } else if (categoryName === 'Tapwater') {
             url = (interiorPhotos['Tapwater system - brand & type'] || [])[index];
           } else if (categoryName === 'Zonne-panelen') {
             url = (interiorPhotos['PV system - merk & type'] || interiorPhotos['PV system'] || [])[index];
           }
        }
      }

      if (url && url !== '-' && url !== '') {
        activePhotos.push(url);
      }
    }

    return activePhotos;
  };

  const constructies = data?.constructies || [];
  const kozijnen = data?.kozijnen || [];

  // Parse field flags for dynamic borders - checking localStorage first to get live UI state
  const [fieldFlags, setFieldFlags] = useState<Record<string, 'red' | 'yellow' | 'green' | null>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`inspector_flags_${data?.clientId || 'default'}`);
      if (saved) {
        setFieldFlags(JSON.parse(saved));
      } else if (algemeen.field_flags) {
        setFieldFlags(JSON.parse(algemeen.field_flags));
      }
    } catch {
      // Fallback
    }
  }, [data?.clientId, algemeen.field_flags]);

  const getBorder = (fieldKey: string, defaultBorder = 'border-gray-200 bg-white') => {
    const status = fieldFlags[fieldKey];
    if (status === 'green') return 'border-green-500 bg-green-50/20 text-green-900';
    if (status === 'yellow') return 'border-amber-500 bg-amber-50/20 text-amber-900';
    if (status === 'red') return 'border-red-500 bg-red-50/20 text-red-900';
    return defaultBorder;
  };

  const renderRole = (role: 'BWO' | 'INS' | 'SYS') => {
    if (role === 'BWO') return <span className="text-[#004e8a] bg-[#c3e6ff] px-1.5 py-0.5 rounded-sm ml-1 text-[8px] font-black tracking-wider leading-none">BWO</span>;
    if (role === 'INS') return <span className="text-[#005a04] bg-[#c3ffc4] px-1.5 py-0.5 rounded-sm ml-1 text-[8px] font-black tracking-wider leading-none">INS</span>;
    return <span className="text-neutral-500 bg-gray-200 px-1.5 py-0.5 rounded-sm ml-1 text-[8px] font-black tracking-wider leading-none">SYS</span>;
  };

  return (
    <div className="w-full bg-white text-gray-800 font-sans text-sm pb-10 print:m-0 print:p-0">
      <table className="w-full border-collapse border-0 border-spacing-0">
        <thead className="table-header-group">
          <tr>
            <th className="p-0 text-left font-normal border-0 align-top">
              {/* HEADER (Repeats on each printed page) */}
              <div className="flex items-center justify-between border-b-[2px] border-[#004b87] pb-4 mb-8 pt-0 print:pt-0">
                <div className="flex items-center gap-4">
                  <img src="/logo.png" alt="MassEPA Logo" className="h-14 w-auto object-contain block m-0 p-0" />
                  <div>
                    <h1 className="text-[#004b87] text-[18px] font-black tracking-tight uppercase m-0 leading-tight mt-0 pt-0">MassEPA Invoersheet</h1>
                    <p className="text-neutral-700 text-[11px] font-bold mt-0.5 uppercase tracking-widest m-0 leading-tight">Energy Audit Report</p>
                  </div>
                </div>
                <div className="bg-[#f0f7ff] p-3 rounded-lg border border-[#cce3fc] text-right print:border-none print:bg-transparent print:p-0">
                  <h2 className="text-[#004b87] text-[10px] font-black uppercase tracking-wider mb-1 m-0 leading-tight">Projectreferentie</h2>
                  <h1 className="text-[#004b87] text-[14px] font-black tracking-tight m-0 leading-tight">Project 202605</h1>
                  <p className="text-gray-600 text-[10px] font-medium mt-0.5 m-0 leading-tight">
                    {woning.adres || 'Jaagmeent 1'}, {woning.plaats || 'Almere'}
                  </p>
                </div>
              </div>
            </th>
          </tr>
        </thead>
        <tbody className="table-row-group">
          <tr>
            <td className="p-0 align-top border-0">
              
              {/* 1. IDENTIFICATIE */}
              <div className="mb-10 print:break-inside-avoid">
                <h2 className="text-[#004b87] text-[15px] font-black uppercase mb-4 flex items-center gap-2 tracking-wide print:break-after-avoid">
                  <div className="w-1.5 h-5 bg-[#004b87] mr-1"></div>
                  IDENTIFICATIE
                </h2>
        
        <div className="space-y-6">
          <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
            <h3 className="text-[#004b87] font-bold text-xs mb-3 border-b border-gray-100 pb-2 uppercase tracking-wide">
              Bewoner
            </h3>
            <div className="grid grid-cols-3 gap-y-4 gap-x-4 text-[10px]">
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Name {renderRole('BWO')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_persoon')}`}>{bewoner.persoon || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Contact {renderRole('BWO')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_telefoon')}`}>{bewoner.telefoon || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Email {renderRole('BWO')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_email')}`}>{bewoner.email || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Adress {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_adres')}`}>{bewoner.adres || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Postcode {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_postcode')}`}>{bewoner.postcode || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Plaats {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('bewoner_plaats')}`}>{bewoner.plaats || '-'}</span>
              </div>
            </div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
            <h3 className="text-[#004b87] font-bold text-xs mb-3 border-b border-gray-100 pb-2 uppercase tracking-wide">
              Inspecteur
            </h3>
            <div className="grid grid-cols-3 gap-y-4 gap-x-4 text-[10px]">
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Inspecteur Name {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('adviseur')}`}>{inspector.adviseur || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Certificaatnummer {renderRole('SYS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('certificaathouder', 'border-gray-200 bg-gray-50/50 text-gray-900')}`}>{inspector.certificaathouder || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Certificaathouder {renderRole('SYS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('gebruiker', 'border-gray-200 bg-gray-50/50 text-gray-900')}`}>{inspector.gebruiker || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Adress {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('adres')}`}>{inspector.adres || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Postcode {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('postcode')}`}>{inspector.postcode || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Plaats {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('plaats')}`}>{inspector.plaats || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Telephone {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('telefoon')}`}>{inspector.telefoon || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Email {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('email')}`}>{inspector.email || '-'}</span>
              </div>
              <div className="hidden"></div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Opnamedatum {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('opnamedatum')}`}>{inspector.opnamedatum || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase flex items-center justify-between mb-0.5">Invoerdatum {renderRole('INS')}</span>
                <span className={`font-bold border px-2 py-1 rounded block ${getBorder('invoerdatum')}`}>{inspector.invoerdatum || '-'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ALGEMEEN */}
      <div className="mb-10 print:break-before-page">
        <h2 className="text-[#004b87] text-[15px] font-black uppercase mb-4 flex items-center gap-2 tracking-wide print:break-after-avoid">
          <div className="w-1.5 h-5 bg-[#004b87] mr-1"></div>
          ALGEMEEN
        </h2>
        
        <div className="space-y-6">
          <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
            <h3 className="text-[#004b87] font-bold text-xs mb-3 border-b border-gray-100 pb-2 uppercase tracking-wide">
              General Details
            </h3>
            <div className="grid grid-cols-4 gap-y-4 gap-x-2 text-[10px]">
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Complex <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-green-500/50 bg-green-50/20 px-2 py-1 rounded block">{woning.technischComplex || '1690'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Financieel Complex <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-green-500/50 bg-green-50/20 px-2 py-1 rounded block">{woning.financieelComplex || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Gemeente <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.gemeent || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Adress <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.adres || '-'}</span>
              </div>
              
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Bouwfase <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.bouwfase || 'Existing building'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Opnametype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.opname || 'Basic recording'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Postcode <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.postcode || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Plaats <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.plaats || '-'}</span>
              </div>

              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Pand ID <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.pandId || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">VBO ID <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.vboId || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Wijk <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.wijk || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">SVB-Status <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.svbStatus || '-'}</span>
              </div>

              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Bron <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.bron || '-'}</span>
              </div>
            </div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
            <h3 className="text-[#004b87] font-bold text-xs mb-3 border-b border-gray-100 pb-2 uppercase tracking-wide">
              Technical Details
            </h3>
            <div className="grid grid-cols-4 gap-y-4 gap-x-2 text-[10px]">
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Gebouwtype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.gebouwtype || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Subtype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.subtype || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Daktype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.daktype || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Ligging <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.ligging || '-'}</span>
              </div>

              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Gebouwhoogte <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{woning.gebouwhoogte || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Vloer constructietype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.floorConstructieType || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Wand constructietype <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{woning.wallConstructieType || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Leidingdoorvoeren <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-white">{technical.leidingdoorvoeren || '-'}</span>
              </div>
              
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Aantal <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{technical.aantal || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">Aantal AVR <span className="text-[8px] bg-gray-200 text-gray-600 px-1 rounded ml-1">SYS</span></span>
                <span className="font-bold text-gray-900 border border-gray-200 px-2 py-1 rounded block bg-gray-50/50">{technical.avr || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">GBO-T_1 <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-green-500/50 bg-green-50/20 px-2 py-1 rounded block">{technical.gboTs?.[0] || '-'}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">GBO-T_2 <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-green-500/50 bg-green-50/20 px-2 py-1 rounded block">{technical.gboTs?.[1] || '-'}</span>
              </div>

              <div>
                <span className="text-gray-500 font-bold uppercase block mb-0.5">GBO-T_3 <span className="text-[8px] bg-green-100 text-green-700 px-1 rounded ml-1">INS</span></span>
                <span className="font-bold text-gray-900 border border-green-500/50 bg-green-50/20 px-2 py-1 rounded block">{technical.gboTs?.[2] || '-'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. INSTALLATIES */}
      <div className="mb-10 print:break-before-page">
        <h2 className="text-[#004b87] text-[15px] font-black uppercase mb-4 flex items-center gap-2 tracking-wide print:break-after-avoid">
          <div className="w-1.5 h-5 bg-[#004b87] mr-1"></div>
          INSTALLATIES
        </h2>
        
        <table className="w-full text-[11px] text-left border-collapse border border-gray-200 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#f8f9fa] border-b border-gray-200 text-gray-600 uppercase tracking-wider">
              <th className="py-3 px-4 font-black">Systeem</th>
              <th className="py-3 px-4 font-black">Type / Model</th>
              <th className="py-3 px-4 font-black">Bouwjaar</th>
              <th className="py-3 px-4 font-black">Capaciteit</th>
              <th className="py-3 px-4 font-black">Eigenschappen & Regeling</th>
            </tr>
          </thead>
          <tbody>
            {installationsList.map((inst: any, idx: number) => {
              const details = inst.details || {};
              const activeCategories = inst.activeCategories || ['Verwarming', 'Ventilatie', 'Tapwater'];
              return (
                <React.Fragment key={idx}>
                  {activeCategories.includes('Ventilatie') && (() => {
                    const ventFiles = getInstPhotos(inst, 'Ventilatie');
                    return (
                      <>
                        <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                          <td className="py-3 px-4 font-bold text-[#004b87] align-top">Ventilatie <span className="bg-orange-100 text-orange-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">INS</span></td>
                          <td className="py-3 px-4 font-medium text-gray-800 align-top">{details.ventMerkType || details.ventTypeToestel || '-'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.ventSpecsBcrg || '2020'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.ventNomPower ? `${details.ventNomPower} W` : '35 W'}</td>
                          <td className="py-3 px-4 text-gray-600 leading-relaxed align-top">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                              <div><span className="font-semibold text-gray-500">Sys:</span> {details.ventTypeToestel}</div>
                              <div><span className="font-semibold text-gray-500">Aantal:</span> {details.ventIdentiekeSystemen || '1'}</div>
                              <div><span className="font-semibold text-gray-500">Regeling:</span> {details.ventDemandControl || 'B1 Standaard'}</div>
                              <div><span className="font-semibold text-gray-500">Klasse:</span> {details.ventLuchtdichtheid || 'Klasse 2'}</div>
                            </div>
                          </td>
                        </tr>
                        {ventFiles.length > 0 && (
                          <tr className="print:break-inside-avoid">
                            <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                              <div className="flex flex-wrap gap-3">
                                {ventFiles.map((fileUrl: any, i: number) => (
                                  <img key={i} src={fileUrl} className="w-24 h-24 object-cover rounded border border-gray-200" />
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                  {activeCategories.includes('Verwarming') && (() => {
                    const verwarmFiles = getInstPhotos(inst, 'Verwarming');
                    return (
                      <>
                        <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                          <td className="py-3 px-4 font-bold text-[#004b87] align-top">Verwarming <span className="bg-orange-100 text-orange-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">INS</span></td>
                          <td className="py-3 px-4 font-medium text-gray-800 align-top">{details.verwarmMerkType || details.verwarmTypeopwekker || '-'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.verwarmSpecsBcrg || '2021'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.verwarmPower ? `${details.verwarmPower} kW` : '123 kW'}</td>
                          <td className="py-3 px-4 text-gray-600 leading-relaxed align-top">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                              <div><span className="font-semibold text-gray-500">Sys:</span> {details.verwarmTypeToestel}</div>
                              <div><span className="font-semibold text-gray-500">Aantal:</span> {details.verwarmIdentiekeSystemen || '11'}</div>
                              <div><span className="font-semibold text-gray-500">Opwekker:</span> {details.verwarmTypeopwekker || 'Elektrische Verwarming'}</div>
                              <div><span className="font-semibold text-gray-500">HR Klasse:</span> {details.verwarmHrKlasse || 'HR-107'}</div>
                              <div><span className="font-semibold text-gray-500">Locatie:</span> {details.verwarmOpstelling || 'CV'}</div>
                              <div><span className="font-semibold text-gray-500">Afgifte:</span> {details.verwarmAfgiftesysteem || 'Radiatoren'}</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Regeling:</span> {details.verwarmRegeling || 'Centrale regeling met per ruimte'}</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Waterzijdig:</span> {details.verwarmWaterzijdig || 'Nee'}</div>
                            </div>
                          </td>
                        </tr>
                        {verwarmFiles.length > 0 && (
                          <tr className="print:break-inside-avoid">
                            <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                              <div className="flex flex-wrap gap-3">
                                {verwarmFiles.map((fileUrl: any, i: number) => (
                                  <img key={i} src={fileUrl} className="w-24 h-24 object-cover rounded border border-gray-200" />
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                  {activeCategories.includes('Tapwater') && (() => {
                    const tapFiles = getInstPhotos(inst, 'Tapwater');
                    return (
                      <>
                        <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                          <td className="py-3 px-4 font-bold text-[#004b87] align-top">Tapwater <span className="bg-orange-100 text-orange-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">INS</span></td>
                          <td className="py-3 px-4 font-medium text-gray-800 align-top">{details.tapMerkType || details.tapTypeToestel || '-'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.tapSpecsBcrg || '2020'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">-</td>
                          <td className="py-3 px-4 text-gray-600 leading-relaxed align-top">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                              <div><span className="font-semibold text-gray-500">Sys:</span> {details.tapTypeInstallatie}</div>
                              <div><span className="font-semibold text-gray-500">Aantal:</span> {details.tapIdentiekeSystemen || '1'}</div>
                              <div><span className="font-semibold text-gray-500">Opwekker:</span> {details.tapTypeOpwekker || 'Compleet toestel'}</div>
                              <div><span className="font-semibold text-gray-500">Toestel:</span> {details.tapTypeToestel || 'Keukengeiser'}</div>
                              <div><span className="font-semibold text-gray-500">Afgifte Keuken:</span> {details.tapAfgifteKeuken || '< 2 m'}</div>
                              <div><span className="font-semibold text-gray-500">Afgifte Badk:</span> {details.tapAfgifteBadkamer || '< 2 m'}</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Circulatie:</span> {details.tapCirculatieleiding || 'Nee'}</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Douche-WTW:</span> {details.tapDwtw || 'Nee'}</div>
                            </div>
                          </td>
                        </tr>
                        {tapFiles.length > 0 && (
                          <tr className="print:break-inside-avoid">
                            <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                              <div className="flex flex-wrap gap-3">
                                {tapFiles.map((fileUrl: any, i: number) => (
                                  <img key={i} src={fileUrl} className="w-24 h-24 object-cover rounded border border-gray-200" />
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                  {activeCategories.includes('Koeling') && (() => {
                    const koelFiles = getInstPhotos(inst, 'Koeling');
                    return (
                      <>
                        <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                          <td className="py-3 px-4 font-bold text-[#004b87] align-top">Koeling <span className="bg-orange-100 text-orange-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">INS</span></td>
                          <td className="py-3 px-4 font-medium text-gray-800 align-top">{details.koelMerkType || details.koelTypeInstallatie || '-'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">-</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.koelGeneratorsCount ? `${details.koelGeneratorsCount} Gen` : '1 Gen'}</td>
                          <td className="py-3 px-4 text-gray-600 leading-relaxed align-top">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                              <div><span className="font-semibold text-gray-500">Sys:</span> {details.koelTypeToestel}</div>
                              <div><span className="font-semibold text-gray-500">Aantal:</span> {details.koelIdentiekeSystemen || '1'}</div>
                              <div><span className="font-semibold text-gray-500">Opwekker:</span> {details.koelTypeInstallatie || 'Compressiekoeling'}</div>
                              <div><span className="font-semibold text-gray-500">Expansie:</span> {details.koelExpansie || 'Directe koeling'}</div>
                              <div><span className="font-semibold text-gray-500">Medium:</span> {details.koelDistributiemedium || 'Water'}</div>
                              <div><span className="font-semibold text-gray-500">Aanvoer:</span> {details.koelWatertemprater || '6/12 °C'}</div>
                              <div><span className="font-semibold text-gray-500">Pomp:</span> {details.koelMainCirculationPump || 'Werkelijk vermogen'}</div>
                              <div><span className="font-semibold text-gray-500">Afgifte:</span> {details.koelAfgiftesysteem || 'Vloerkoeling'}</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Regeling:</span> {details.koelRegeling || 'Standalone'}</div>
                            </div>
                          </td>
                        </tr>
                        {koelFiles.length > 0 && (
                          <tr className="print:break-inside-avoid">
                            <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                              <div className="flex flex-wrap gap-3">
                                {koelFiles.map((fileUrl: any, i: number) => (
                                  <img key={i} src={fileUrl} className="w-24 h-24 object-cover rounded border border-gray-200" />
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                  {activeCategories.includes('Zonne-panelen') && (() => {
                    const zonFiles = getInstPhotos(inst, 'Zonne-panelen');
                    return (
                      <>
                        <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                          <td className="py-3 px-4 font-bold text-[#004b87] align-top">Zonnepanelen <span className="bg-orange-100 text-orange-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">INS</span></td>
                          <td className="py-3 px-4 font-medium text-gray-800 align-top">{details.zonMerkType || details.zonSysteem || '-'}</td>
                          <td className="py-3 px-4 text-gray-600 align-top">-</td>
                          <td className="py-3 px-4 text-gray-600 align-top">{details.zonWattpiekvermogen ? `${details.zonWattpiekvermogen} Wp` : '-'}</td>
                          <td className="py-3 px-4 text-gray-600 leading-relaxed align-top">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                              <div><span className="font-semibold text-gray-500">Sys:</span> {details.zonTypeToestel}</div>
                              <div><span className="font-semibold text-gray-500">Identieke:</span> {details.zonIdentiekeSystemen || '1'}</div>
                              <div><span className="font-semibold text-gray-500">Systeem:</span> {details.zonSysteem || 'PV-panelen'}</div>
                              <div><span className="font-semibold text-gray-500">Aantal:</span> {details.zonAantal || '-'} panelen</div>
                              <div><span className="font-semibold text-gray-500">Oriëntatie:</span> {details.zonOrientatie || 'Zuid'}</div>
                              <div><span className="font-semibold text-gray-500">Helling:</span> {details.zonHellingshook || '-'} °</div>
                              <div className="col-span-2"><span className="font-semibold text-gray-500">Integratie:</span> {details.zonBouwintegratie || 'Onbekend'}</div>
                            </div>
                          </td>
                        </tr>
                        {zonFiles.length > 0 && (
                          <tr className="print:break-inside-avoid">
                            <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                              <div className="flex flex-wrap gap-3">
                                {zonFiles.map((fileUrl: any, i: number) => (
                                  <img key={i} src={fileUrl} className="w-24 h-24 object-cover rounded border border-gray-200" />
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 4. CONSTRUCTIES */}
      <div className="mb-10 print:break-before-page">
        <h2 className="text-[#004b87] text-[15px] font-black uppercase mb-4 flex items-center gap-2 tracking-wide print:break-after-avoid">
          <div className="w-1.5 h-5 bg-[#004b87] mr-1"></div>
          CONSTRUCTIES
        </h2>
        
        <table className="w-full text-[11px] text-left border-collapse border border-gray-200 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#f8f9fa] border-b border-gray-200 text-gray-600 uppercase tracking-wider">
              <th className="py-3 px-4 font-black">Bouwdeel</th>
              <th className="py-3 px-4 font-black">Invoertype / Merk</th>
              <th className="py-3 px-4 font-black">Materiaal / Type</th>
              <th className="py-3 px-4 font-black">Isolatie & Dikte</th>
              <th className="py-3 px-4 font-black">Bouwjaar</th>
              <th className="py-3 px-4 font-black text-right">Thermische Prestatie</th>
            </tr>
          </thead>
          <tbody>
            {constructies.map((c: any, i: number) => {
              const cPhotos = [...(c.photos || []), ...(c.photoUrl ? [c.photoUrl] : [])];
              return (
                <React.Fragment key={`c-${i}`}>
                  <tr className="border-b border-gray-100 hover:bg-gray-50 print:break-inside-avoid">
                    <td className="py-3 px-4 font-bold text-gray-900">{c.naam || c.type}</td>
                    <td className="py-3 px-4 text-gray-600">{c.invoer || 'Beslisschema'}</td>
                    <td className="py-3 px-4 text-gray-600">{c.gevel || c.grenstAan || 'Spouwmuur / Buitenlucht'}</td>
                    <td className="py-3 px-4 text-gray-600">{c.gevelIsolatie || 'Ja • 60 mm'}</td>
                    <td className="py-3 px-4 text-gray-600">2026</td>
                    <td className="py-3 px-4 font-bold text-[#004b87] text-right">Rc = {c.rc || '1.56'} m²K/W</td>
                  </tr>
                  {cPhotos.length > 0 && (
                    <tr className="print:break-inside-avoid">
                      <td colSpan={6} className="p-4 bg-gray-50/50 border-b border-gray-100">
                        <div className="flex flex-wrap gap-3">
                          {cPhotos.map((fileUrl: any, idx2: number) => (
                            <img key={idx2} src={fileUrl?.dataUrl || getPhotoDisplayUrl(fileUrl?.file_url || fileUrl)} className="w-24 h-24 object-cover rounded border border-gray-200" />
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {/* If empty, show defaults as per the PDF to ensure it looks like the template */}
            {constructies.length === 0 && (
              <>
                <tr className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-bold text-gray-900">Gevel 1 (H2Foam Lite)</td>
                  <td className="py-3 px-4 text-gray-600">Kwaliteitsverklaring • Merk</td>
                  <td className="py-3 px-4 text-gray-600">Spouwmuur / Buitenlucht</td>
                  <td className="py-3 px-4 text-gray-600">Ja • 60 mm</td>
                  <td className="py-3 px-4 text-gray-600">2026</td>
                  <td className="py-3 px-4 font-bold text-[#004b87] text-right">Rc = 1.56 m²K/W</td>
                </tr>
                <tr className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-bold text-gray-900">Vloer 1 (Vloerisolatie)</td>
                  <td className="py-3 px-4 text-gray-600">Beslisschema</td>
                  <td className="py-3 px-4 text-gray-600">Kruipruimte vloer</td>
                  <td className="py-3 px-4 text-gray-600">Ja • 90 mm</td>
                  <td className="py-3 px-4 text-gray-600">2026</td>
                  <td className="py-3 px-4 font-bold text-[#004b87] text-right">Rc = 2.18 m²K/W</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* 5. BOUWKUNDIG (KOZIJNEN & DAKEN) */}
      {kozijnen.length > 0 && (
        <div className="mb-10 print:break-before-page">
          <h2 className="text-[#004b87] text-[15px] font-black uppercase mb-4 flex items-center gap-2 tracking-wide print:break-after-avoid">
            <div className="w-1.5 h-5 bg-[#004b87] mr-1"></div>
            BOUWKUNDIG (KOZIJNEN & DAKEN)
          </h2>
          
          <table className="w-full text-[11px] text-left border-collapse border border-gray-200 rounded-lg overflow-hidden mb-4">
            <thead>
              <tr className="bg-[#f8f9fa] border-b border-gray-200 text-gray-600 uppercase tracking-wider">
                <th className="py-3 px-4 font-black">Naam</th>
                <th className="py-3 px-4 font-black">Locatie</th>
                <th className="py-3 px-4 font-black">Afmetingen (B x H)</th>
                <th className="py-3 px-4 font-black">Oppervlakte</th>
                <th className="py-3 px-4 font-black">Constructie</th>
              </tr>
            </thead>
            <tbody>
              {kozijnen.map((k: any, idx: number) => {
                const allKPhotos = [...(k.photos || []), ...(k.photoUrl ? [k.photoUrl] : [])].filter((p: string, i: number, arr: string[]) => arr.indexOf(p) === i);
                return (
                  <React.Fragment key={idx}>
                    <tr className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-bold text-[#004b87]">{k.id || k.naam || `Kozijn ${idx+1}`} <span className="bg-gray-200 text-gray-800 text-[8px] px-1 py-0.5 rounded ml-1 tracking-wider">SYS</span></td>
                      <td className="py-3 px-4 text-gray-600">{k.gevel || k.locatie || '-'}</td>
                      <td className="py-3 px-4 text-gray-600">{k.width || '-'} m x {k.height || '-'} m</td>
                      <td className="py-3 px-4 text-gray-600">{k.area || '-'} m²</td>
                      <td className="py-3 px-4 text-gray-600">{k.constructie || 'Buiten'}</td>
                    </tr>
                    {allKPhotos.length > 0 && (
                      <tr className="print:break-inside-avoid">
                        <td colSpan={5} className="p-4 bg-gray-50/50 border-b border-gray-100">
                          <div className="flex flex-wrap gap-3">
                            {allKPhotos.map((photoUrl: string, i: number) => (
                              <img key={i} src={getPhotoDisplayUrl(photoUrl)} className="w-24 h-24 object-cover rounded border border-gray-200" />
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default ExamplePdfTemplate;
