// ============================================================
// 1. CARDÁPIO: os itens agora vêm do servidor (banco de dados)
// ============================================================
const listaCardapio = document.getElementById("listaCardapio");
const botoes = document.querySelectorAll(".filtro");

let itensCardapio = [];        // guarda os itens que vieram do servidor
let categoriaAtual = "todos";  // guarda o filtro escolhido

// fetch = "peça esta URL ao servidor". await = "espere a resposta chegar"
async function carregarCardapio() {
  try {
    const resposta = await fetch("/api/cardapio");
    itensCardapio = await resposta.json(); // transforma o JSON em lista de objetos
    mostrarCardapio();
  } catch (erro) {
    listaCardapio.textContent = "Não foi possível carregar o cardápio.";
  }
}

// cria um elemento HTML com um texto dentro
// (textContent mostra como TEXTO puro, então não dá para injetar HTML)
function criar(tagHtml, texto) {
  const elemento = document.createElement(tagHtml);
  elemento.textContent = texto;
  return elemento;
}

// desenha na tela só os itens da categoria escolhida
function mostrarCardapio() {
  listaCardapio.innerHTML = ""; // limpa a grade antes de desenhar

  for (const item of itensCardapio) {
    // pula o item se não é da categoria escolhida
    if (categoriaAtual !== "todos" && item.categoria !== categoriaAtual) {
      continue;
    }

    const artigo = document.createElement("article");
    artigo.className = "item";

    const tag = criar("span", item.tag);
    tag.className = "tag";

    // toLocaleString formata o número como dinheiro brasileiro (R$ 8,00)
    const preco = criar("strong",
      item.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

    artigo.appendChild(tag);
    artigo.appendChild(criar("h3", item.nome));
    artigo.appendChild(criar("p", item.descricao));
    artigo.appendChild(preco);
    listaCardapio.appendChild(artigo);
  }
}

// quando clica num botão de filtro: guarda a categoria e desenha de novo
botoes.forEach(function (botao) {
  botao.addEventListener("click", function () {
    categoriaAtual = botao.dataset.filtro;

    botoes.forEach(function (b) { b.classList.remove("ativo"); });
    botao.classList.add("ativo");

    mostrarCardapio();
  });
});

carregarCardapio(); // ao abrir a página, busca o cardápio no servidor

// ============================================================
// 2. FORMULÁRIO DE CONTATO
// A validação aqui no navegador melhora a experiência.
// A validação que vale de verdade é a do SERVIDOR.
// ============================================================
const form = document.getElementById("formContato");
const sucesso = document.getElementById("sucesso");
const erroServidor = document.getElementById("erroServidor");

// escreve (ou limpa) a mensagem de erro de um campo
// devolve true se está tudo certo e false se tem erro
function mostrarErro(campo, idErro, mensagem) {
  document.getElementById(idErro).textContent = mensagem;
  campo.classList.toggle("invalido", mensagem !== "");
  return mensagem === "";
}

form.addEventListener("submit", async function (evento) {
  evento.preventDefault(); // impede a página de recarregar
  sucesso.textContent = "";
  erroServidor.textContent = "";

  const nome = document.getElementById("nome");
  const email = document.getElementById("email");
  const unidade = document.getElementById("unidade");
  const mensagem = document.getElementById("mensagem");

  const nomeOk = mostrarErro(nome, "erroNome",
    nome.value.trim().length < 3 ? "Digite seu nome (mínimo 3 letras)." : "");

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
  const emailOk = mostrarErro(email, "erroEmail",
    emailValido ? "" : "Digite um e-mail válido, como nome@email.com.");

  const mensagemOk = mostrarErro(mensagem, "erroMensagem",
    mensagem.value.trim().length < 10 ? "Escreva pelo menos 10 letras." : "");

  // se algum campo está errado, nem envia para o servidor
  if (!(nomeOk && emailOk && mensagemOk)) {
    return;
  }

  try {
    // envia os dados em JSON para o servidor (POST /api/contatos)
    const resposta = await fetch("/api/contatos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: nome.value,
        email: email.value,
        unidade: unidade.value,
        mensagem: mensagem.value
      })
    });
    const corpo = await resposta.json();

    // resposta.ok é true para status 2xx (como 201) e false para 400, 404...
    if (!resposta.ok) {
      erroServidor.textContent = corpo.erros.join(" ");
      return;
    }

    sucesso.textContent = "Mensagem enviada! Obrigado, " + nome.value.trim().split(" ")[0] + ".";
    form.reset();
  } catch (erro) {
    erroServidor.textContent = "Não foi possível falar com o servidor.";
  }
});
