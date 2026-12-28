// Gera main/js/scripts/config.js durante o build da Vercel.
// A chave fica na variável de ambiente GOOGLE_DRIVE_API_KEY (Project Settings → Environment Variables).
// Sem a variável, o site continua funcionando com o fallback de biblioteca-dados.js.

const fs = require('fs');
const path = require('path');

const apiKey = (process.env.GOOGLE_DRIVE_API_KEY || '').trim();
const parentFolderId = (
    process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID || '1N5kTne7aYPXn-N57nHIgYAUfW1V-5Uzx'
).trim();

if (!apiKey) {
    console.warn(
        '[config] GOOGLE_DRIVE_API_KEY não definida. Sem um config.js existente, ele será gerado sem chave (a biblioteca usará o fallback).'
    );
}

const config = {
    drive: {
        apiKey,
        parentFolderId
    }
};

const content = `// Arquivo gerado automaticamente no build da Vercel — não editar manualmente.\n` +
    `// A chave vem da variável de ambiente GOOGLE_DRIVE_API_KEY.\n\n` +
    `window.CONEXAO_CONFIG = ${JSON.stringify(config, null, 4)};\n`;

// Mesma pasta deste script: é o arquivo que biblioteca.html carrega.
const outputPath = path.join(__dirname, 'config.js');

// Sem a variável, não sobrescreve um config.js que ja existe (evita apagar a chave).
if (!apiKey && fs.existsSync(outputPath)) {
    console.warn('[config] config.js existente foi mantido.');
    process.exit(0);
}
fs.writeFileSync(outputPath, content, 'utf8');
console.log(`[config] Gerado ${path.relative(process.cwd(), outputPath)}`);
