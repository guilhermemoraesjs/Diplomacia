#!/usr/bin/env node
/* Conferência INDEPENDENTE da transcrição contra o PDF oficial do edital (precisa de `pdftotext`, do pacote poppler-utils).
     node scripts/conferir-edital.js <edital.pdf>
   Extrai o Anexo III do PDF por um método diferente do usado na transcrição (pdftotext -raw), ignora espaços e quebras de
   linha e exige igualdade com data/programa/fonte/anexo-iii-cacd-2026.txt. Também confere o SHA-256 do PDF registrado no JSON. */
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const pdf = process.argv[2]; if (!pdf) { console.error('uso: node scripts/conferir-edital.js <edital.pdf>'); process.exit(2); }
const raiz = path.join(__dirname, '..'), json = JSON.parse(fs.readFileSync(path.join(raiz, 'data/programa/cacd-2026.json'), 'utf8'));
const fonte = fs.readFileSync(path.join(raiz, json.fonte.transcricao), 'utf8');
const sha = crypto.createHash('sha256').update(fs.readFileSync(pdf)).digest('hex');
if (sha !== json.fonte.pdfSha256) { console.error('✗ este PDF não é o registrado no JSON (SHA-256 diferente):\n  ' + sha + '\n  ' + json.fonte.pdfSha256); process.exit(1); }
const txt = execFileSync('pdftotext', ['-raw', pdf, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).replace(/\f/g, '');
const i = txt.indexOf('ANEXO III\nDOS OBJETOS'), j = txt.indexOf('ANEXO IV', i);
if (i < 0 || j < 0) { console.error('✗ Anexo III não localizado no PDF'); process.exit(1); }
const n = s => s.replace(/\s+/g, '');
const a = n(txt.slice(i, j)), b = n(fonte);
if (a !== b) { let k = 0; while (a[k] === b[k]) k++; console.error('✗ divergência na posição ' + k + ':\n  PDF:        …' + a.slice(Math.max(0, k - 50), k + 50) + '\n  transcrição: …' + b.slice(Math.max(0, k - 50), k + 50)); process.exit(1); }
console.log('✓ a transcrição do Anexo III é idêntica ao texto do PDF (' + a.length + ' caracteres sem espaços); SHA-256 do PDF confere');
