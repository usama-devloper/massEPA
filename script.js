const fs = require('fs');
const file = 'm:/mEPA/massEPA_live/src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// Add import if not exists
if (!content.includes('parseProfileAddress')) {
  content = content.replace(
    /import \{ UserProfilePage \} from '\.\/pages\/UserProfilePage';/,
    "import { UserProfilePage } from './pages/UserProfilePage';\nimport { parseProfileAddress } from './utils/profileAddress';"
  );
}

// Add the parsing logic right after profileData is updated from bd.adres
if (!content.includes('parseProfileAddress(profileData.address)')) {
  content = content.replace(
    /if \(bd\.adres\) \{\s*profileData\.address = bd\.adres;\s*\}/,
    if (bd.adres) {
                    profileData.address = bd.adres;
                  }
                  
                  // Auto-parse address parts if they are missing but we have a full address string
                  if (profileData.address && !profileData.houseNumber) {
                     const parsedAddr = parseProfileAddress(profileData.address);
                     if (parsedAddr.houseNumber) {
                        profileData.straatnaam = parsedAddr.straatnaam;
                        profileData.houseNumber = parsedAddr.houseNumber;
                        profileData.toev = parsedAddr.toev;
                        profileData.postcode = parsedAddr.postcode;
                        profileData.woonplaats = parsedAddr.woonplaats;
                     }
                  }
  );
}

fs.writeFileSync(file, content, 'utf8');
