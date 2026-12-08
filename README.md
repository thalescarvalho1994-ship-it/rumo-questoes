# RUMO Questões — PSCPP 2027

App irmão do RUMO, só para praticar: banco de questões (e, em breve, flashcards).
Mesmo login e mesmo Supabase do RUMO. Só lê os checks do RUMO; as respostas ficam nas tabelas próprias `rq_*`.

- `index.html`, `app.js`, `app.css` — o app
- `questoes/` — um arquivo JSON por sessão (ex.: `MAN-02.1.json`). Pôr um arquivo novo aqui faz a sessão aparecer no menu.
- `supabase.sql` — cria as tabelas do app (uma vez, no SQL Editor do Supabase)
- `PROMPT-cores.md` — texto para o chat que gera os bancos de questões
