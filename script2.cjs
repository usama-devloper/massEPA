const fs = require('fs');
const path = require('path');

const modals = [
  'BouwkundigEditModal.tsx',
  'ConstructieEditModal.tsx',
  'KozijnEditModal.tsx'
];

modals.forEach(modal => {
  const filePath = path.join(__dirname, 'src', 'components', 'common', modal);
  let content = fs.readFileSync(filePath, 'utf8');

  // Add import if missing
  if (!content.includes('import { RoleBadge }')) {
    content = content.replace(
      "import { AppFlagPicker } from './AppFlagPicker';",
      "import { AppFlagPicker } from './AppFlagPicker';\nimport { RoleBadge } from './RoleBadge';"
    );
  }

  // Replace hardcoded SYS spans
  const spanRegex = /<span className="text-\[9px\] font-black text-neutral-500 tracking-wider leading-none">\s*SYS\s*<\/span>/g;
  content = content.replace(spanRegex, '<RoleBadge fieldKey={flagKey || \'\'} clientId={data?.clientId} defaultRole="SYS" />');

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`${modal} updated successfully`);
});
