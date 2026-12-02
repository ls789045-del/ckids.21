const SUPABASE_URL = "https://zihpzbdfremxrhdkdjrn.supabase.co";
const SUPABASE_KEY = "sb_publishable_rccY6RI6Vn6OtJ7VUpHuMw_-_toygpt";
const WHATSAPP = "85)98723-4576";

const banco = SUPABASE_KEY !== "SUA_CHAVE_PUBLICA"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

const $ = id => document.getElementById(id);

const modelos = [
    ["Mabel Azul Marinho", "feminino"],
    ["Cerejas Azul", "feminino"],
    ["Mabel Rosa Bebê", "feminino"],
    ["Hugo Azul Marinho", "masculino"],
    ["Bella Hello Rosa", "feminino"],
    ["Hugo Bege", "masculino"],
    ["Mabel Lilás", "feminino"],
    ["Cerejas Amarelo", "feminino"],
    ["Hugo Branco", "masculino"],
    ["Mabel Pink", "feminino"],
    ["Mabel Vermelho", "feminino"],
    ["Breno Azul", "masculino"],
    ["Breno Vermelho", "masculino"],
    ["Hugo Vermelho", "masculino"]
];

const demonstracao = modelos.map(([nome, categoria], i) => ({
    id: `local-${i + 1}`,
    nome: `Conjunto ${nome}`,
    categoria,
    descricao: "Conjunto infantil",
    tamanhos: "A consultar",
    atacado: null,
    varejo: null,
    imagem_url: `imagens/produto-${String(i + 1).padStart(2, "0")}.webp`
}));

let produtos = [...demonstracao];
let categoriaAtual = "todos";
let sacola = [];
let conectado = false;

const moeda = valor => valor == null
    ? "A consultar"
    : Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function imagemSegura(url) {
    const valor = String(url || "");

    if (/^imagens\/[\w.-]+$/.test(valor)) return valor;

    try {
        const endereco = new URL(valor);
        if (endereco.protocol === "https:") return endereco.href;
    } catch {}

    return "imagens/produto-01.webp";
}

async function carregarProdutos() {
    if (banco) {
        const { data, error } = await banco
            .from("conjuntos")
            .select("*")
            .order("nome");

        if (error) {
            conectado = false;
            $("mensagem").textContent = error.message;
            produtos = [...demonstracao];
        } else {
            conectado = true;
            produtos = data;
        }
    }

    renderizarProdutos();
    renderizarAdmin();
}

function renderizarProdutos() {
    const pesquisa = $("pesquisa").value.toLowerCase().trim();

    const filtrados = produtos.filter(p =>
        (categoriaAtual === "todos" ||
            p.categoria === categoriaAtual) &&
        p.nome.toLowerCase().includes(pesquisa)
    );

    $("produtos").innerHTML = filtrados.length
        ? filtrados.map(p => `
            <article class="produto">
                <div class="foto-produto">
                    <span class="selo">
                        ${escapar(p.categoria)}
                    </span>
                    <img src="${escapar(imagemSegura(p.imagem_url))}"
                         alt="${escapar(p.nome)}"
                         loading="lazy">
                </div>
                <div class="informacoes">
                    <h3>${escapar(p.nome)}</h3>
                    <p>${escapar(p.descricao)}</p>
                    <p>Tamanhos: ${escapar(p.tamanhos || "A consultar")}</p>
                    <div class="preco">
                        ${moeda(p.atacado)}
                    </div>
                    <p>Atacado</p>
                    <p>Varejo: ${moeda(p.varejo)}</p>
                    <button data-comprar="${escapar(p.id)}">
                        Adicionar à sacola
                    </button>
                </div>
            </article>
        `).join("")
        : "<p>Nenhum conjunto encontrado.</p>";
}

function filtrar(categoria) {
    categoriaAtual = categoria;

    $("titulo-catalogo").textContent = {
        todos: "Todos os conjuntos",
        feminino: "Coleção feminina",
        masculino: "Coleção masculina"
    }[categoria];

    document.querySelectorAll("[data-categoria]").forEach(botao => {
        botao.classList.toggle(
            "ativo",
            botao.dataset.categoria === categoria
        );
    });

    renderizarProdutos();

    $("catalogo").scrollIntoView({ behavior: "smooth" });
}

$("pesquisa").addEventListener("input", renderizarProdutos);

$("produtos").addEventListener("click", evento => {
    const botao = evento.target.closest("[data-comprar]");
    if (botao) adicionarCarrinho(botao.dataset.comprar);
});

function adicionarCarrinho(id) {
    const produto = produtos.find(p => String(p.id) === String(id));
    if (!produto) return;

    const existente = sacola.find(p => String(p.id) === String(id));

    if (existente) {
        existente.quantidade++;
    } else {
        sacola.push({ ...produto, quantidade: 1 });
    }

    atualizarCarrinho();
}

function atualizarCarrinho() {
    $("contador").textContent = sacola.reduce(
        (total, p) => total + p.quantidade, 0
    );

    $("itens-carrinho").innerHTML = sacola.length
        ? sacola.map((p, i) => `
            <div class="item-sacola">
                <strong>${escapar(p.nome)}</strong>
                <p>Quantidade: ${p.quantidade}</p>
                <p>Varejo: ${moeda(p.varejo)}</p>
                <button onclick="alterarQuantidade(${i}, -1)">−</button>
                <button onclick="alterarQuantidade(${i}, 1)">+</button>
                <button onclick="removerItem(${i})">Remover</button>
            </div>
        `).join("")
        : "<p>Sua sacola está vazia.</p>";

    const total = sacola.reduce(
        (soma, p) => soma + Number(p.varejo || 0) * p.quantidade, 0
    );

    $("total").textContent = sacola.some(p => p.varejo == null)
        ? "Total: a consultar"
        : `Total no varejo: ${moeda(total)}`;
}

function alterarQuantidade(i, valor) {
    sacola[i].quantidade += valor;
    if (sacola[i].quantidade <= 0) sacola.splice(i, 1);
    atualizarCarrinho();
}

function removerItem(i) {
    sacola.splice(i, 1);
    atualizarCarrinho();
}

function abrirCarrinho() {
    atualizarCarrinho();
    $("carrinho").showModal();
}

function finalizarPedido() {
    if (!sacola.length) {
        alert("Sua sacola está vazia.");
        return;
    }

    if (!/^\d{12,15}$/.test(WHATSAPP)) {
        alert("Configure o número do WhatsApp no script.js.");
        return;
    }

    const itens = sacola.map(p =>
        `${p.nome} - Quantidade: ${p.quantidade}`
    ).join("\n");

    const mensagem =
        `Olá, CKIDS21! Gostaria de consultar este pedido:\n\n${itens}\n\nPodem confirmar tamanhos e valores?`;

    window.open(
        `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`,
        "_blank",
        "noopener"
    );
}

async function abrirPainel() {
    $("painel").showModal();

    if (!banco) {
        $("mensagem").textContent = "Configure o Supabase primeiro.";
        return;
    }

    const { data } = await banco.auth.getSession();
    mostrarAdmin(Boolean(data.session));
}

function mostrarAdmin(logado) {
    $("login").hidden = logado;
    $("area-admin").hidden = !logado;
    renderizarAdmin();
}

$("login").addEventListener("submit", async evento => {
    evento.preventDefault();

    if (!banco) return;

    const { error } = await banco.auth.signInWithPassword({
        email: $("email").value,
        password: $("senha").value
    });

    if (error) {
        $("mensagem").textContent = "Erro: " + error.message;
        return;
    }

    $("mensagem").textContent = "";
    mostrarAdmin(true);
});

async function sair() {
    if (banco) await banco.auth.signOut();
    mostrarAdmin(false);
}

function renderizarAdmin() {
    $("lista-admin").innerHTML = conectado
        ? produtos.map(p => `
            <div class="linha-admin">
                <strong>${escapar(p.nome)}</strong>
                <div>
                    <button data-editar="${escapar(p.id)}">Editar</button>
                    <button data-excluir="${escapar(p.id)}">Excluir</button>
                </div>
            </div>
        `).join("")
        : "<p>Banco de dados não conectado.</p>";
}

$("lista-admin").addEventListener("click", evento => {
    const editar = evento.target.closest("[data-editar]");
    const excluir = evento.target.closest("[data-excluir]");

    if (editar) editarProduto(editar.dataset.editar);
    if (excluir) excluirProduto(excluir.dataset.excluir);
});

function editarProduto(id) {
    const p = produtos.find(p => String(p.id) === String(id));
    if (!p) return;

    $("produto-id").value = p.id;
    $("nome").value = p.nome;
    $("descricao").value = p.descricao || "";
    $("categoria").value = p.categoria;
    $("tamanhos").value = p.tamanhos || "";
    $("atacado").value = p.atacado ?? "";
    $("varejo").value = p.varejo ?? "";
    $("imagem").value = p.imagem_url;
    $("form-produto").scrollIntoView();
}

function limparFormulario() {
    $("form-produto").reset();
    $("produto-id").value = "";
}

$("form-produto").addEventListener("submit", async evento => {
    evento.preventDefault();

    if (!banco || !conectado) {
        $("mensagem").textContent = "Conecte o banco de dados.";
        return;
    }

    const id = $("produto-id").value;

    const produto = {
        nome: $("nome").value.trim(),
        descricao: $("descricao").value.trim(),
        categoria: $("categoria").value,
        tamanhos: $("tamanhos").value.trim(),
        atacado: $("atacado").value === ""
            ? null : Number($("atacado").value),
        varejo: $("varejo").value === ""
            ? null : Number($("varejo").value),
        imagem_url: $("imagem").value.trim()
    };

    if (!produto.nome) {
        $("mensagem").textContent = "Informe o nome.";
        return;
    }

    const { error } = id
        ? await banco.from("conjuntos").update(produto).eq("id", id)
        : await banco.from("conjuntos").insert(produto);

    if (error) {
        $("mensagem").textContent = error.message;
        return;
    }

    limparFormulario();
    await carregarProdutos();
    $("mensagem").textContent = "Produto salvo com sucesso!";
});

async function excluirProduto(id) {
    if (!banco || !conectado) return;

    if (!confirm("Deseja excluir este conjunto?")) return;

    const { error } = await banco
        .from("conjuntos")
        .delete()
        .eq("id", id);

    if (error) {
        $("mensagem").textContent = error.message;
        return;
    }

    await carregarProdutos();
    $("mensagem").textContent = "Produto excluído!";
}

carregarProdutos();
atualizarCarrinho();
