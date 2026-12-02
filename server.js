// ============================================================
// Projeto Final - Programação Web (Back-end)
// Lumière Café
//
// Navegador (public/) <-- HTTP --> Express (este arquivo) <--> SQLite (cafe.db)
//
// Entidade principal (CRUD completo): itens do CARDÁPIO
// Entidade extra: MENSAGENS do formulário de contato
// ============================================================
import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { itensIniciais } from './dados-iniciais.js';

const app = express();

// Lê o corpo das requisições enviadas em JSON (vai para req.body)
app.use(express.json());
// Entrega o site (HTML, CSS, JS, imagens) que está na pasta "public"
app.use(express.static('public'));

// ---------- BANCO DE DADOS ----------
const db = new DatabaseSync('cafe.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS cardapio (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    tag TEXT NOT NULL,
    descricao TEXT NOT NULL,
    preco REAL NOT NULL
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS contatos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL,
    unidade TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Primeira execução: se o cardápio está vazio, grava os itens que já estavam no site
const totalCardapio = db.prepare('SELECT COUNT(*) AS total FROM cardapio').get().total;
if (totalCardapio === 0) {
  const inserir = db.prepare(
    'INSERT INTO cardapio (nome, categoria, tag, descricao, preco) VALUES (?, ?, ?, ?, ?)'
  );
  for (const item of itensIniciais) {
    inserir.run(item.nome, item.categoria, item.tag, item.descricao, item.preco);
  }
}

// Valores aceitos (o servidor só aceita o que está nestas listas)
const categorias = ['cafe', 'chocolate', 'gelado', 'comida'];
const tags = ['Quente', 'Gelado', 'Fresco'];
const unidades = ['Unidade Centro', 'Unidade Jardins'];

// ---------- VALIDAÇÃO (o servidor nunca confia no navegador) ----------

// Devolve { erros, item }: a lista de erros e o item já "limpo"
function validarItem(corpo) {
  const dados = corpo || {};
  const erros = [];

  const nome = String(dados.nome ?? '').trim();
  const categoria = String(dados.categoria ?? '').trim();
  const tag = String(dados.tag ?? '').trim();
  const descricao = String(dados.descricao ?? '').trim();
  const preco = Number(dados.preco);

  if (nome.length < 3) {
    erros.push('O nome precisa ter pelo menos 3 letras.');
  }
  if (!categorias.includes(categoria)) {
    erros.push('Escolha uma categoria válida.');
  }
  if (!tags.includes(tag)) {
    erros.push('Escolha uma etiqueta válida (Quente, Gelado ou Fresco).');
  }
  if (descricao.length < 5) {
    erros.push('A descrição precisa ter pelo menos 5 letras.');
  }
  if (!Number.isFinite(preco) || preco <= 0) {
    erros.push('O preço precisa ser um número maior que zero.');
  }

  return { erros, item: { nome, categoria, tag, descricao, preco } };
}

// Devolve { erros, contato }
function validarContato(corpo) {
  const dados = corpo || {};
  const erros = [];

  const nome = String(dados.nome ?? '').trim();
  const email = String(dados.email ?? '').trim();
  const unidade = String(dados.unidade ?? '').trim();
  const mensagem = String(dados.mensagem ?? '').trim();

  if (nome.length < 3) {
    erros.push('O nome precisa ter pelo menos 3 letras.');
  }
  // Confere o formato algo@algo.algo
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    erros.push('Informe um e-mail válido.');
  }
  if (!unidades.includes(unidade)) {
    erros.push('Escolha uma unidade válida.');
  }
  if (mensagem.length < 10) {
    erros.push('A mensagem precisa ter pelo menos 10 letras.');
  }

  return { erros, contato: { nome, email, unidade, mensagem } };
}

// ============================================================
// API DO CARDÁPIO (CRUD completo)
// ============================================================

// LISTAR -> 200
app.get('/api/cardapio', function (req, res) {
  const itens = db.prepare('SELECT * FROM cardapio ORDER BY id').all();
  res.json(itens);
});

// BUSCAR UM -> 200 ou 404
app.get('/api/cardapio/:id', function (req, res) {
  const item = db.prepare('SELECT * FROM cardapio WHERE id = ?').get(req.params.id);
  if (item === undefined) {
    res.status(404).json({ erros: ['Item não encontrado.'] });
    return;
  }
  res.json(item);
});

// CADASTRAR -> 201 (criado) ou 400 (dados inválidos)
app.post('/api/cardapio', function (req, res) {
  const { erros, item } = validarItem(req.body);
  if (erros.length > 0) {
    res.status(400).json({ erros });
    return;
  }
  const resultado = db
    .prepare('INSERT INTO cardapio (nome, categoria, tag, descricao, preco) VALUES (?, ?, ?, ?, ?)')
    .run(item.nome, item.categoria, item.tag, item.descricao, item.preco);

  res.status(201).json({ id: Number(resultado.lastInsertRowid), ...item });
});

// EDITAR -> 200, 400 (dados inválidos) ou 404 (não existe)
app.put('/api/cardapio/:id', function (req, res) {
  const { erros, item } = validarItem(req.body);
  if (erros.length > 0) {
    res.status(400).json({ erros });
    return;
  }
  const resultado = db
    .prepare('UPDATE cardapio SET nome = ?, categoria = ?, tag = ?, descricao = ?, preco = ? WHERE id = ?')
    .run(item.nome, item.categoria, item.tag, item.descricao, item.preco, req.params.id);

  if (resultado.changes === 0) {
    res.status(404).json({ erros: ['Item não encontrado.'] });
    return;
  }
  res.json({ id: Number(req.params.id), ...item });
});

// EXCLUIR -> 200 ou 404
app.delete('/api/cardapio/:id', function (req, res) {
  const resultado = db.prepare('DELETE FROM cardapio WHERE id = ?').run(req.params.id);
  if (resultado.changes === 0) {
    res.status(404).json({ erros: ['Item não encontrado.'] });
    return;
  }
  res.json({ mensagem: 'Item excluído.' });
});

// ============================================================
// API DOS CONTATOS (formulário "Fale com a gente")
// ============================================================

// RECEBER MENSAGEM -> 201 ou 400
app.post('/api/contatos', function (req, res) {
  const { erros, contato } = validarContato(req.body);
  if (erros.length > 0) {
    res.status(400).json({ erros });
    return;
  }
  const resultado = db
    .prepare('INSERT INTO contatos (nome, email, unidade, mensagem) VALUES (?, ?, ?, ?)')
    .run(contato.nome, contato.email, contato.unidade, contato.mensagem);

  res.status(201).json({ id: Number(resultado.lastInsertRowid), ...contato });
});

// LISTAR MENSAGENS (mais novas primeiro) -> 200
app.get('/api/contatos', function (req, res) {
  const contatos = db.prepare('SELECT * FROM contatos ORDER BY id DESC').all();
  res.json(contatos);
});

// EXCLUIR MENSAGEM -> 200 ou 404
app.delete('/api/contatos/:id', function (req, res) {
  const resultado = db.prepare('DELETE FROM contatos WHERE id = ?').run(req.params.id);
  if (resultado.changes === 0) {
    res.status(404).json({ erros: ['Mensagem não encontrada.'] });
    return;
  }
  res.json({ mensagem: 'Mensagem excluída.' });
});

// ============================================================
// ERROS (sempre depois de todas as rotas)
// ============================================================

// /api/... que não existe -> 404 em JSON
app.use('/api', function (req, res) {
  res.status(404).json({ erros: ['Rota da API não encontrada.'] });
});

// Tratador de erros (tem 4 parâmetros): JSON quebrado -> 400, outros -> 500
app.use(function (erro, req, res, next) {
  if (erro.type === 'entity.parse.failed') {
    res.status(400).json({ erros: ['O JSON enviado é inválido.'] });
    return;
  }
  console.error(erro);
  res.status(500).json({ erros: ['Erro interno no servidor.'] });
});

// Qualquer outra página que não existe -> 404
app.use(function (req, res) {
  res.status(404).send('<h1>404 - Página não encontrada</h1><a href="/">Voltar ao início</a>');
});

app.listen(3000, function () {
  console.log('Servidor rodando em http://localhost:3000');
});
