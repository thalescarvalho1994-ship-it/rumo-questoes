# RUMO Questões — instruções para o Claude

App estático (PWA) publicado no GitHub Pages a partir do `main`. O usuário só usa iPhone e tablet, nunca computador, e não roda comandos. Responda sempre em português do Brasil simples, sem jargão técnico.

## Quando o usuário mandar arquivos JSON de questões
1. Salve como `questoes/<sessao>.json` (nome = campo `sessao` + `.json`).
   - **Se a sessão já existe, NUNCA substitua o arquivo.** O que o usuário respondeu fica guardado pelo `id` da questão e pela posição da opção escolhida; trocar o arquivo bagunça ou apaga esse histórico. Rode `node ferramentas/juntar.js questoes/<sessao>.json <arquivo-novo>`: mantém as questões antigas intactas e só acrescenta as novas no fim, com ids novos. Nunca reaproveite um id que já existiu, nem mude opções ou ordem de questões já publicadas. Só apague questões antigas se o usuário pedir.
2. Valide todos os arquivos de `questoes/` (menos `lista.json`): ids únicos, exatamente 5 `opcoes`, `correta` de 0 a 4, `materia` entre MAN, NAR, AN, MET, LEG, COM, CG, ING. Informe quantas questões por arquivo e por `bloco`. Se algum comentário parecer cortado ou estranho, avise de leve (não altere o conteúdo).
3. Regrave `questoes/lista.json` com a lista ordenada dos nomes de arquivo.
4. Commit "Questões: <sessões>" e push no `main` (isso publica). Se não der para enviar ao `main`, diga ao usuário de forma simples.
5. Responda: quantas questões entraram, de qual matéria, problemas encontrados, e lembre que a sessão só aparece no app depois do check dela no RUMO (fechar e abrir o app para atualizar).

Formato: `{materia, sessao, titulo, fonte_geral, questoes:[{id, bloco, tipo, enunciado, afirmativas, opcoes(5), correta, comentario, fonte}]}`.

## Flashcards
Ficam em `flashcards/<sessao>.json` + `flashcards/lista.json`; formato em `PROMPT-flashcards.md`. Mesma validação (ids únicos).

## Não fazer sem pedido explícito
Não mexer no código do app (`app.js`, `sw.js`, `app.css`, `index.html`) nem nas tabelas do Supabase.
