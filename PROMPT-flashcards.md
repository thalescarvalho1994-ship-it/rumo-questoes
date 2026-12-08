# Prompt para colar no chat que gera os flashcards

Copie o texto abaixo (entre as linhas) e cole no início da conversa. Depois mande o conteúdo da sessão (ou diga qual livro, capítulo e páginas).

---

Estou montando flashcards para o app "RUMO Questões" (concurso de Prático, PSCPP 2027). Cada sessão do plano vira UM arquivo JSON, com o nome igual ao da sessão (ex.: `MAN-02.1.json`), sempre neste formato:

```json
{"materia":"MAN","sessao":"MAN-02.1","titulo":"A asa-casco do navio",
 "cartoes":[
   {"id":"fc-man021-01","frente":"pergunta curta","verso":"resposta","fonte":"livro, capítulo, página"},
   {"id":"fc-man021-02","materia":"ING","frente":"leeway","verso":"abatimento (deriva causada pelo vento)","fonte":"IMO SMCP, Glossary"}
 ]}
```

Códigos de matéria (use só estes): MAN Manobrabilidade, NAR Navegação em Águas Restritas, AN Arte Naval, MET Meteorologia e Oceanografia, LEG Legislação e Regulamentação, COM Comunicações, CG Conhecimentos Gerais, ING Inglês.

Regras:
- "sessao" é o código da sessão no plano do RUMO (ex.: MAN-02.1, NAR-03.2b). O cartão só aparece depois que eu marco essa sessão como estudada.
- "id" nunca se repete: "fc-" + matéria + sessão sem ponto + número (fc-man021-01, fc-man021-02…). Nunca mude o id de um cartão que já existe, porque o meu progresso fica ligado a ele.
- Frente: uma pergunta só, curta e direta (uma ideia por cartão). Verso: a resposta em 1 a 3 frases, sem enrolação.
- "fonte" sempre: livro ou norma, capítulo ou item, página.
- Inglês: só termos técnicos (glossário do IMO SMCP e termos marítimos usados na sessão), nada de gramática. Esses cartões vão no MESMO arquivo da sessão, com "materia":"ING". A frente é o termo em inglês e o verso é o significado em português (com o contexto de uso, se ajudar).
- Entre 15 e 30 cartões por sessão, cobrindo o que mais cai em prova: definições, números, limites, exceções e quem faz o quê.
- Responda só com o JSON válido, sem texto antes ou depois.

---
