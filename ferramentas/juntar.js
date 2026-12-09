// Junta uma versão nova de uma sessão com a que já está publicada, SEM mexer nas questões antigas.
// Uso: node ferramentas/juntar.js questoes/MAN-02.1.json caminho/do/arquivo-novo.json
// - Questões antigas ficam iguais (mesmo id, mesmas opções, mesma ordem), para não bagunçar o que o usuário já respondeu.
// - Questões do arquivo novo que já existiam (mesmo texto, mesmo conjunto de itens) são ignoradas.
// - As realmente novas entram no fim, com ids novos (número maior que o maior já usado).
// - Título, fonte e demais campos de cima passam a ser os do arquivo novo.
const fs = require('fs');
const [, , atualF, novoF] = process.argv;
if (!atualF || !novoF) { console.log('uso: node ferramentas/juntar.js questoes/X.json novo.json'); process.exit(1); }
const a = JSON.parse(fs.readFileSync(atualF, 'utf8')), b = JSON.parse(fs.readFileSync(novoF, 'utf8'));
if (a.sessao !== b.sessao) { console.log('ATENÇÃO: sessões diferentes', a.sessao, b.sessao); process.exit(1); }
const chave = q => (q.enunciado + '\n' + (q.afirmativas || []).join('\n')).toLowerCase().split('\n')
  .map(l => l.replace(/^\(\s*\d*\s*\)\s*/, '').replace(/\s+/g, ' ').trim()).filter(Boolean).sort().join('|');
const velhas = new Set(a.questoes.map(chave));
const pref = a.questoes[0].id.replace(/-\d+$/, '');
let n = Math.max(...a.questoes.map(q => +q.id.split('-').pop()));
const add = [];
for (const q of b.questoes) { if (velhas.has(chave(q))) continue; n++; add.push({ ...q, id: pref + '-' + String(n).padStart(2, '0') }); }
const out = { ...b, questoes: [...a.questoes, ...add] };
fs.writeFileSync(atualF, JSON.stringify(out, null, 1) + '\n');
console.log(b.sessao, '| mantidas', a.questoes.length, '| acrescentadas', add.length, '| repetidas ignoradas', b.questoes.length - add.length, '| total', out.questoes.length);
