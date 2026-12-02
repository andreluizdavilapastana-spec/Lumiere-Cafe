// ============================================================
// Página de administração: CRUD do cardápio + mensagens recebidas
// Tudo conversa com a API do servidor usando fetch
// ============================================================
const form = document.getElementById("formItem");
const campoId = document.getElementById("itemId");
const campoNome = document.getElementById("itemNome");
const campoPreco = document.getElementById("itemPreco");
const campoCategoria = document.getElementById("itemCategoria");
const campoTag = document.getElementById("itemTag");
const campoDescricao = document.getElementById("itemDescricao");
const tituloForm = document.getElementById("tituloForm");
const btnSalvar = document.getElementById("btnSalvar");
const btnCancelar = document.getElementById("btnCancelar");
const erroItem = document.getElementById("erroItem");
const okItem = document.getElementById("okItem");
const listaItens = document.getElementById("listaItens");
const listaMensagens = document.getElementById("listaMensagens");

// nomes bonitos para as categorias (o banco guarda "cafe", "gelado"...)
const nomesCategoria = {
  cafe: "Cafés",
  chocolate: "Chocolates",
  gelado: "Gelados",
  comida: "Comidas & Doces"
};

// cria uma célula <td> com texto (textContent não interpreta HTML)
function celula(texto) {
  const td = document.createElement("td");
  td.textContent = texto;
  return td;
}

// cria um botãozinho de ação
function botaoMini(texto, classeExtra, aoClicar) {
  const botao = document.createElement("button");
  botao.textContent = texto;
  botao.className = "mini " + classeExtra;
  botao.type = "button";
  botao.addEventListener("click", aoClicar);
  return botao;
}

// ---------- CARDÁPIO: LISTAR (GET) ----------
async function carregarItens() {
  const resposta = await fetch("/api/cardapio");
  const itens = await resposta.json();

  listaItens.innerHTML = "";
  for (const item of itens) {
    const tr = document.createElement("tr");
    tr.appendChild(celula(item.nome));
    tr.appendChild(celula(nomesCategoria[item.categoria] || item.categoria));
    tr.appendChild(celula(item.tag));
    tr.appendChild(celula(item.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })));
    tr.appendChild(celula(item.descricao));

    const tdAcoes = document.createElement("td");
    tdAcoes.className = "acoes";
    tdAcoes.appendChild(botaoMini("Editar", "", function () { iniciarEdicao(item); }));
    tdAcoes.appendChild(botaoMini("Excluir", "perigo", function () { excluirItem(item); }));
    tr.appendChild(tdAcoes);

    listaItens.appendChild(tr);
  }
}

// ---------- CARDÁPIO: CADASTRAR (POST) E EDITAR (PUT) ----------
form.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  erroItem.textContent = "";
  okItem.textContent = "";

  const dados = {
    nome: campoNome.value,
    categoria: campoCategoria.value,
    tag: campoTag.value,
    descricao: campoDescricao.value,
    preco: campoPreco.value
  };

  // se o campo escondido "id" tem valor, estamos editando
  const editando = campoId.value !== "";
  const url = editando ? "/api/cardapio/" + campoId.value : "/api/cardapio";
  const metodo = editando ? "PUT" : "POST";

  try {
    const resposta = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados)
    });
    const corpo = await resposta.json();

    if (!resposta.ok) {
      // 400 ou 404: o servidor mandou a lista de erros
      erroItem.textContent = corpo.erros.join(" ");
      return;
    }

    okItem.textContent = editando ? "Item atualizado!" : "Item cadastrado!";
    limparFormulario();
    carregarItens();
  } catch (erro) {
    erroItem.textContent = "Não foi possível falar com o servidor.";
  }
});

function iniciarEdicao(item) {
  campoId.value = item.id;
  campoNome.value = item.nome;
  campoPreco.value = item.preco;
  campoCategoria.value = item.categoria;
  campoTag.value = item.tag;
  campoDescricao.value = item.descricao;

  tituloForm.textContent = "Editar item do cardápio";
  btnSalvar.textContent = "Salvar alterações";
  btnCancelar.hidden = false;
  erroItem.textContent = "";
  okItem.textContent = "";
  document.getElementById("admin-cardapio").scrollIntoView();
}

function limparFormulario() {
  form.reset();
  campoId.value = "";
  tituloForm.textContent = "Novo item do cardápio";
  btnSalvar.textContent = "Cadastrar";
  btnCancelar.hidden = true;
}

btnCancelar.addEventListener("click", function () {
  limparFormulario();
  erroItem.textContent = "";
  okItem.textContent = "";
});

// ---------- CARDÁPIO: EXCLUIR (DELETE) ----------
async function excluirItem(item) {
  if (!confirm('Excluir "' + item.nome + '"?')) {
    return;
  }
  const resposta = await fetch("/api/cardapio/" + item.id, { method: "DELETE" });
  const corpo = await resposta.json();

  if (!resposta.ok) {
    erroItem.textContent = corpo.erros.join(" ");
    return;
  }
  okItem.textContent = corpo.mensagem;
  carregarItens();
}

// ---------- MENSAGENS DO CONTATO ----------
async function carregarMensagens() {
  const resposta = await fetch("/api/contatos");
  const mensagens = await resposta.json();

  listaMensagens.innerHTML = "";

  if (mensagens.length === 0) {
    const tr = document.createElement("tr");
    const td = celula("Nenhuma mensagem recebida ainda.");
    td.colSpan = 6;
    tr.appendChild(td);
    listaMensagens.appendChild(tr);
    return;
  }

  for (const m of mensagens) {
    const tr = document.createElement("tr");
    tr.appendChild(celula(m.criado_em));
    tr.appendChild(celula(m.nome));
    tr.appendChild(celula(m.email));
    tr.appendChild(celula(m.unidade));
    tr.appendChild(celula(m.mensagem));

    const tdAcoes = document.createElement("td");
    tdAcoes.className = "acoes";
    tdAcoes.appendChild(botaoMini("Excluir", "perigo", function () { excluirMensagem(m); }));
    tr.appendChild(tdAcoes);

    listaMensagens.appendChild(tr);
  }
}

async function excluirMensagem(m) {
  if (!confirm("Excluir a mensagem de " + m.nome + "?")) {
    return;
  }
  await fetch("/api/contatos/" + m.id, { method: "DELETE" });
  carregarMensagens();
}

// ao abrir a página, carrega as duas listas
carregarItens();
carregarMensagens();
