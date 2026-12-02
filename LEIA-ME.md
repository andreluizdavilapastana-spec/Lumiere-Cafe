# Lumière Café – Projeto Final de Programação Web

## Como rodar (no laboratório)
1. Extraia o zip e abra a pasta no VS Code (terminal **Command Prompt**).
2. `npm install`  (precisa de internet; baixa o Express)
3. `npm start`
4. Site: http://localhost:3000
   Administração (CRUD): http://localhost:3000/admin.html

Node precisa ser 22.5 ou mais novo (`node -v`), por causa do `node:sqlite`.
Se o banco der erro estranho, pare o servidor (Ctrl+C), apague o `cafe.db` e rode de novo.

## O que mudou no seu site
- O **cardápio** deixou de ser escrito à mão no HTML: agora fica na tabela `cardapio` do SQLite e o `script.js` busca com `fetch`. Os 30 itens originais são gravados sozinhos na primeira vez.
- O **formulário de contato** agora envia para o servidor (`POST /api/contatos`), que valida e grava na tabela `contatos`.
- Página nova `admin.html`: cadastrar, editar e excluir itens do cardápio, e ver/excluir as mensagens recebidas.
- O filtro por categoria e a validação do formulário continuam funcionando.

## Estrutura
```
lumiere-cafe/
├── server.js           <- servidor Express + SQLite + validação
├── dados-iniciais.js   <- os 30 itens que já estavam no site
├── package.json
├── cafe.db             <- criado sozinho na 1ª execução
└── public/
    ├── index.html, admin.html
    ├── css/style.css, css/admin.css
    ├── js/script.js (site), js/admin.js (administração)
    └── img/
```

## Requisitos do professor × onde estão
| Requisito | Onde |
|---|---|
| Express entregando o front-end | `app.use(express.static('public'))` |
| CRUD completo da entidade no SQLite | `/api/cardapio` (GET, POST, PUT, DELETE) |
| Validação no servidor + status certo | `validarItem` e `validarContato`; 400, 404, 201 |
| SQL com `?` | todos os `db.prepare(...)` |
| Ponto extra: API JSON + fetch | `res.json(...)` no servidor; `fetch` em `script.js` e `admin.js` |

## Rotas
| Ação | Método e rota | Respostas |
|---|---|---|
| Listar cardápio | GET /api/cardapio | 200 |
| Buscar um item | GET /api/cardapio/:id | 200 ou 404 |
| Cadastrar item | POST /api/cardapio | 201 ou 400 |
| Editar item | PUT /api/cardapio/:id | 200, 400 ou 404 |
| Excluir item | DELETE /api/cardapio/:id | 200 ou 404 |
| Enviar mensagem | POST /api/contatos | 201 ou 400 |
| Listar mensagens | GET /api/contatos | 200 |
| Excluir mensagem | DELETE /api/contatos/:id | 200 ou 404 |

## Testando a validação (bom para mostrar na apresentação)
1. No site, envie o formulário de contato com dados certos (o servidor responde 201) e veja a mensagem aparecer em `/admin.html`. Mesmo que alguém pule a validação do navegador, o servidor valida de novo.
2. Na aba Rede (F12), veja o POST do contato com status 201, e um com dados ruins com status 400.
3. Abra `/api/cardapio/9999` → 404 em JSON.
4. Abra `/api/cardapio` → o JSON do cardápio.

## Treino para a arguição
**Por que validar no servidor se o JS do navegador já valida?**
O navegador está na mão do usuário: ele pode burlar a validação ou mandar o pedido direto. O servidor nunca confia no que chega.

**O que é o `?` no SQL?**
Um espaço reservado. SQL e valor viajam separados, então o valor é sempre valor, nunca comando. Evita SQL injection.

**Significado de 201, 400, 404?**
201 = criado. 400 = pedido inválido (erro de quem pediu). 404 = não existe.

**Como o servidor sabe que não achou o item no PUT/DELETE?**
`resultado.changes` mostra quantas linhas mudaram. Se for 0, nenhum `id` combinou: 404.

**Para que serve `express.json()`?** Para o Express ler o corpo em JSON e colocar em `req.body`.

**Para que serve `express.static('public')`?** Entrega os arquivos da pasta `public` sem uma rota para cada um.

**`run`, `all`, `get`?** `run`: INSERT/UPDATE/DELETE. `all`: SELECT de várias linhas (lista). `get`: SELECT de uma linha (objeto ou `undefined`).

**Por que `textContent` e não `innerHTML` nos scripts?** `textContent` mostra como texto puro. Com `innerHTML`, alguém poderia cadastrar um nome com `<script>` e ele rodaria.

**Por que o `app.use` do 404 fica por último?** O Express testa as rotas em ordem; se ficasse antes, pegaria tudo.

**Por que o cardápio agora precisa de `fetch`?** Porque os itens ficam no banco, no servidor. O navegador pede o JSON e o JavaScript monta os cartões na tela.

## Limitação (diga se perguntarem)
A página `admin.html` não tem login: qualquer pessoa que souber o endereço consegue editar o cardápio. Num sistema real, seria protegida por autenticação.
