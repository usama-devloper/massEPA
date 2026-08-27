export type ProfileAddressParts = {
  straatnaam: string;
  houseNumber: string;
  toev: string;
  postcode: string;
  woonplaats: string;
};

export const DEFAULT_BEOWNER_PROFILE = {
  fullName: 'Jan de Vries',
  phoneNumber: '06 12345678',
  addressParts: {
    straatnaam: 'Jaagmeent',
    houseNumber: '175',
    toev: '',
    postcode: '1356 AR',
    woonplaats: 'Almere',
  } satisfies ProfileAddressParts,
};

export function formatProfileAddress(parts: ProfileAddressParts): string {
  const streetLine = [parts.straatnaam, parts.houseNumber, parts.toev].filter(Boolean).join(' ').trim();
  const pc = parts.postcode.trim();
  if (pc && parts.woonplaats) return `${streetLine} ${pc} ${parts.woonplaats}`.trim();
  if (pc) return `${streetLine} ${pc}`.trim();
  return streetLine;
}

export function parseProfileAddress(address: string): ProfileAddressParts {
  const cleaned = address.trim().replace(/,/g, '');
  if (!cleaned) return { straatnaam: '', houseNumber: '', toev: '', postcode: '', woonplaats: '' };

  const pcMatchs = cleaned.match(/\b(\d{4})\s*([A-Za-z]{2})\b/g);
  let pcIndex = -1;
  let pcStr = "";
  if (pcMatchs && pcMatchs.length > 0) {
      const lastMatch = pcMatchs[pcMatchs.length - 1];
      pcIndex = cleaned.lastIndexOf(lastMatch);
      pcStr = lastMatch;
  }

  if (pcIndex === -1) {
    const streetMatch = cleaned.match(/^(.+?)\s+(\d+)([a-zA-Z])?$/);
    if (streetMatch) {
      return {
        straatnaam: streetMatch[1].trim(),
        houseNumber: streetMatch[2],
        toev: streetMatch[3] || '',
        postcode: '',
        woonplaats: '',
      };
    }
    return { straatnaam: cleaned, houseNumber: '', toev: '', postcode: '', woonplaats: '' };
  }

  const pcMatchArr = pcStr.match(/^(\d{4})\s*([A-Za-z]{2})$/);
  const postcode = pcMatchArr ? `${pcMatchArr[1]} ${pcMatchArr[2].toUpperCase()}` : pcStr.toUpperCase();

  let beforePc = cleaned.slice(0, pcIndex).trim();
  let afterPc = cleaned.slice(pcIndex + pcStr.length).trim();

  let streetPart = beforePc;
  let woonplaatsPart = afterPc;

  if (!beforePc && afterPc) {
      streetPart = afterPc;
      woonplaatsPart = ''; 
  }

  const streetMatch = streetPart.match(/^(.+?)\s+(\d+)(?:\s+([^\d\s]+))?$/);
  if (streetMatch) {
    // If the "toev" captured is actually a city name (like Almere), this happens when postcode was at start and city is at the end of the street part
    let toev = streetMatch[3]?.trim() || '';
    if (toev.length > 2 && !woonplaatsPart) {
       woonplaatsPart = toev;
       toev = '';
    }
    return {
      straatnaam: streetMatch[1].trim(),
      houseNumber: streetMatch[2],
      toev: toev,
      postcode,
      woonplaats: woonplaatsPart,
    };
  }

  return {
    straatnaam: streetPart,
    houseNumber: '',
    toev: '',
    postcode,
    woonplaats: woonplaatsPart,
  };
}
