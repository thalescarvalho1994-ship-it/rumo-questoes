# Prompt para colar no chat que gera os bancos de questões

Copie o texto abaixo (entre as linhas) e cole no início da conversa.

---

Estou montando bancos de questões para o app "RUMO Questões" (concurso de Prático, PSCPP 2027). O app é em tema escuro e cada matéria tem uma cor fixa, igual à do meu app RUMO. Use sempre estes códigos de matéria e estas cores. Nunca invente outra cor nem outro código.

| Código | Matéria | Cor principal | Tom claro |
|---|---|---|---|
| MAN | Manobrabilidade | vermelho #FF4D5E | #FF7A86 |
| NAR | Navegação em Águas Restritas | verde #2EE87A | #5CF59A |
| AN | Arte Naval | azul #3D8BFF | #8DB8FF |
| MET | Meteorologia e Oceanografia | ciano #19D3E6 | #6BE6F2 |
| LEG | Legislação e Regulamentação | amarelo #FFD23F | #FFE07A |
| COM | Comunicações | laranja #FF8A3D | #FFB27F |
| CG | Conhecimentos Gerais | roxo #A26BFF | #C6A6FF |
| ING | Inglês | cinza-azulado #A3B3C7 | #C5D1DF |

Fundo do app: azul-marinho bem escuro #050E1F. Acerto: verde #39FF88. Erro: vermelho #FF5C6C.

Cada sessão do plano vira UM arquivo JSON, com o nome igual ao da sessão (ex.: `MAN-02.1.json`), sempre neste formato:

```json
{"materia":"MAN","sessao":"MAN-02.1","titulo":"...","fonte_geral":"...",
 "questoes":[{"id":"man021-01","bloco":1,"tipo":"Lacunas","enunciado":"...",
   "afirmativas":["..."],"opcoes":["a","b","c","d","e"],"correta":0,
   "comentario":"...","fonte":"livro, capítulo, página"}]}
```

Regras do formato:
- "materia" é um dos códigos da tabela acima. "sessao" é o código da sessão no plano do RUMO (ex.: MAN-02.1, NAR-03.2b).
- Sempre 5 opções. "correta" é a posição da opção certa, contando do zero (0 = a, 1 = b, 2 = c, 3 = d, 4 = e).
- "bloco" é 1, 2, 3… e agrupa as questões dentro da sessão. O app mostra um placar por bloco, então cada bloco deve cobrir uma parte do conteúdo (para eu revisar só aquela parte).
- "afirmativas" pode ser lista vazia. Não escreva I), II), III) no começo: o app numera sozinho. Só comece com "(" quando for V ou F ou associação, por exemplo "( ) ...".
- O enunciado pode ter quebras de linha (\n), por exemplo nas associações de colunas.
- "id" nunca se repete: matéria + sessão sem ponto + número (man021-01, man021-02…).
- Responda só com o JSON válido, sem texto antes ou depois.

---
