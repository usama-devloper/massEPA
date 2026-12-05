const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'pages', 'backoffice', 'GeometryView.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Add import
if (!content.includes('import { RoleBadge }')) {
  content = content.replace(
    "import { AppFlagPicker } from '../../components/common/AppFlagPicker';",
    "import { AppFlagPicker } from '../../components/common/AppFlagPicker';\nimport { RoleBadge } from '../../components/common/RoleBadge';"
  );
}

// Replace the SYS spans next to AppFlagPickers
const regex = /<span className="text-\[9px\] font-black text-neutral-500 tracking-wider leading-none">SYS<\/span>\s*<AppFlagPicker\s*value=\{flags\[`([^`]+)`\]\}/g;
content = content.replace(regex, (match, p1) => {
  return `<RoleBadge fieldKey={\`${p1}\`} clientId={data.clientId} defaultRole="SYS" />\n                                  <AppFlagPicker\n                                    value={flags[\`${p1}\`]}`;
});

fs.writeFileSync(filePath, content, 'utf8');
console.log('GeometryView.tsx updated successfully');
