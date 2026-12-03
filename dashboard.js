import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Cliente independente do painel. O arquivo supabase.js original permanece intacto.
const SUPABASE_URL = "https://irmecoplsizzyudbbdfi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_RbA3H0KPEU9JMHbg-MF0ZQ_e7xiOOW5";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);
const hoje = new Date();
let usuarioId = null;
let animais = [];
let agendamentos = [];
let atendimentos = [];
let mesExibido = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
let dataSelecionada = hoje.toISOString().slice(0, 10);

function mensagem(id, texto, sucesso = false) {
    const elemento = $(id);
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.style.color = sucesso ? "#15803d" : "#dc2626";
}

function dataBR(data) {
    if (!data) return "—";
    const [ano, mes, dia] = data.slice(0, 10).split("-");
    return `${dia}/${mes}/${ano}`;
}

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[caractere]));
}

async function verificarSessao() {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
        window.location.href = "login.html";
        return false;
    }
    usuarioId = data.session.user.id;
    return true;
}

async function carregarAnimais() {
    const { data, error } = await supabase.from("animais").select("*").eq("user_id", usuarioId).order("created_at", { ascending: false });
    if (error) throw error;
    animais = data || [];
    renderizarAnimais();
    preencherSeletoresAnimais();
}

function renderizarAnimais() {
    const corpo = $("lista-animais");
    if (!animais.length) {
        corpo.innerHTML = '<tr><td colspan="5">Nenhum animal cadastrado ainda.</td></tr>';
        return;
    }
    corpo.innerHTML = animais.map((animal) => `<tr>
        <td><strong>${escapar(animal.nome)}</strong>${animal.raca ? `<br><small>${escapar(animal.raca)}</small>` : ""}</td>
        <td>${escapar(animal.especie)}</td><td>${escapar(animal.tutor)}</td><td>${escapar(animal.telefone || "—")}</td>
        <td><button type="button" data-historico="${animal.id}">Histórico</button><button type="button" class="acao-excluir" data-excluir-animal="${animal.id}">Excluir</button></td>
    </tr>`).join("");
}

function preencherSeletoresAnimais() {
    const opcoes = animais.map((animal) => `<option value="${animal.id}">${escapar(animal.nome)} — ${escapar(animal.tutor)}</option>`).join("");
    ["agendamento-animal", "atendimento-animal"].forEach((id) => {
        const seletor = $(id);
        const texto = id === "agendamento-animal" ? "Selecione um animal" : "Selecione um animal";
        const valorAtual = seletor.value;
        seletor.innerHTML = `<option value="">${texto}</option>${opcoes}`;
        if (animais.some((animal) => animal.id === valorAtual)) seletor.value = valorAtual;
    });
    const filtro = $("historico-animal");
    const valorFiltro = filtro.value;
    filtro.innerHTML = `<option value="">Todos os animais</option>${opcoes}`;
    if (animais.some((animal) => animal.id === valorFiltro)) filtro.value = valorFiltro;
}

$("form-animal").addEventListener("submit", async (event) => {
    event.preventDefault();
    const botao = event.currentTarget.querySelector('button[type="submit"]');
    botao.disabled = true;
    const registro = {
        user_id: usuarioId,
        nome: $("animal-nome").value.trim(),
        especie: $("animal-especie").value,
        raca: $("animal-raca").value.trim() || null,
        data_nascimento: $("animal-nascimento").value || null,
        tutor: $("animal-tutor").value.trim(),
        telefone: $("animal-telefone").value.trim() || null,
        observacoes: $("animal-observacoes").value.trim() || null
    };
    const { error } = await supabase.from("animais").insert(registro);
    botao.disabled = false;
    if (error) { mensagem("mensagem-animal", `Não foi possível salvar: ${error.message}`); return; }
    event.currentTarget.reset();
    mensagem("mensagem-animal", "Animal cadastrado com sucesso!", true);
    try { await carregarAnimais(); } catch (erro) { mensagem("mensagem-animal", erro.message); }
});

$("lista-animais").addEventListener("click", async (event) => {
    const historicoId = event.target.dataset.historico;
    if (historicoId) {
        $("historico-animal").value = historicoId;
        renderizarHistorico();
        $("painel-historico").scrollIntoView({ behavior: "smooth" });
    }
    const excluirId = event.target.dataset.excluirAnimal;
    if (excluirId && confirm("Deseja realmente excluir este animal? Os registros relacionados também serão removidos.")) {
        const { error } = await supabase.from("animais").delete().eq("id", excluirId).eq("user_id", usuarioId);
        if (error) { alert(`Não foi possível excluir: ${error.message}`); return; }
        await atualizarDados();
    }
});

async function carregarAgendamentos() {
    const { data, error } = await supabase.from("agendamentos").select("*, animais(nome)").eq("user_id", usuarioId).order("data", { ascending: true }).order("horario", { ascending: true });
    if (error) throw error;
    agendamentos = data || [];
    renderizarAgendamentos();
    renderizarCalendario();
}

function renderizarAgendamentos() {
    const corpo = $("lista-agendamentos");
    if (!agendamentos.length) { corpo.innerHTML = '<tr><td colspan="6">Nenhum agendamento cadastrado.</td></tr>'; return; }
    corpo.innerHTML = agendamentos.map((item) => `<tr>
        <td>${dataBR(item.data)}</td><td>${escapar(String(item.horario).slice(0,5))}</td><td>${escapar(item.animais?.nome || "Animal")}</td>
        <td>${escapar(item.motivo)}</td><td>${escapar(item.status || "Agendado")}</td>
        <td><button type="button" data-concluir-agendamento="${item.id}">Concluir</button><button type="button" class="acao-excluir" data-excluir-agendamento="${item.id}">Excluir</button></td>
    </tr>`).join("");
}

$("form-agendamento").addEventListener("submit", async (event) => {
    event.preventDefault();
    const botao = event.currentTarget.querySelector('button[type="submit"]');
    botao.disabled = true;
    const registro = {
        user_id: usuarioId,
        animal_id: $("agendamento-animal").value,
        data: $("agendamento-data").value,
        horario: $("agendamento-hora").value,
        motivo: $("agendamento-motivo").value.trim(),
        status: "Agendado"
    };
    const { error } = await supabase.from("agendamentos").insert(registro);
    botao.disabled = false;
    if (error) { mensagem("mensagem-agendamento", `Não foi possível agendar: ${error.message}`); return; }
    event.currentTarget.reset();
    mensagem("mensagem-agendamento", "Agendamento salvo com sucesso!", true);
    await carregarAgendamentos();
});

$("lista-agendamentos").addEventListener("click", async (event) => {
    const concluirId = event.target.dataset.concluirAgendamento;
    const excluirId = event.target.dataset.excluirAgendamento;
    if (concluirId) {
        const { error } = await supabase.from("agendamentos").update({ status: "Concluído" }).eq("id", concluirId).eq("user_id", usuarioId);
        if (error) { alert(error.message); return; }
        await carregarAgendamentos();
    }
    if (excluirId && confirm("Excluir este agendamento?")) {
        const { error } = await supabase.from("agendamentos").delete().eq("id", excluirId).eq("user_id", usuarioId);
        if (error) { alert(error.message); return; }
        await carregarAgendamentos();
    }
});

function renderizarCalendario() {
    const ano = mesExibido.getFullYear();
    const mes = mesExibido.getMonth();
    $("mes-atual").textContent = mesExibido.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const primeiroDia = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();
    const diasSemana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const datasComEvento = new Set(agendamentos.map((item) => item.data));
    let conteudo = diasSemana.map((dia) => `<div class="calendario-dia-semana">${dia}</div>`).join("");
    for (let i = 0; i < primeiroDia; i++) conteudo += '<div class="calendario-dia vazio"></div>';
    for (let dia = 1; dia <= totalDias; dia++) {
        const data = `${ano}-${String(mes + 1).padStart(2,"0")}-${String(dia).padStart(2,"0")}`;
        const classes = ["calendario-dia", data === hoje.toISOString().slice(0,10) ? "hoje" : "", datasComEvento.has(data) ? "com-evento" : "", data === dataSelecionada ? "selecionado" : ""].filter(Boolean).join(" ");
        conteudo += `<button type="button" class="${classes}" data-data-calendario="${data}">${dia}</button>`;
    }
    $("calendario-grade").innerHTML = conteudo;
}

$("calendario-grade").addEventListener("click", (event) => {
    const data = event.target.dataset.dataCalendario;
    if (!data) return;
    dataSelecionada = data;
    $("agendamento-data").value = data;
    renderizarCalendario();
    $("agendamento-animal").focus();
});
$("mes-anterior").addEventListener("click", () => { mesExibido.setMonth(mesExibido.getMonth() - 1); renderizarCalendario(); });
$("proximo-mes").addEventListener("click", () => { mesExibido.setMonth(mesExibido.getMonth() + 1); renderizarCalendario(); });

async function carregarAtendimentos() {
    const { data, error } = await supabase.from("atendimentos").select("*, animais(nome)").eq("user_id", usuarioId).order("data", { ascending: false });
    if (error) throw error;
    atendimentos = data || [];
    const corpo = $("lista-atendimentos");
    if (!atendimentos.length) { corpo.innerHTML = '<tr><td colspan="5">Nenhum atendimento registrado.</td></tr>'; return; }
    corpo.innerHTML = atendimentos.map((item) => `<tr><td>${dataBR(item.data)}</td><td>${escapar(item.animais?.nome || "Animal")}</td><td>${escapar(item.descricao)}</td><td>${escapar(item.diagnostico || "—")}</td><td>${escapar(item.tratamento || "—")}</td></tr>`).join("");
}

$("form-atendimento").addEventListener("submit", async (event) => {
    event.preventDefault();
    const botao = event.currentTarget.querySelector('button[type="submit"]');
    botao.disabled = true;
    const registro = {
        user_id: usuarioId,
        animal_id: $("atendimento-animal").value,
        data: $("atendimento-data").value,
        descricao: $("atendimento-descricao").value.trim(),
        diagnostico: $("atendimento-diagnostico").value.trim() || null,
        tratamento: $("atendimento-tratamento").value.trim() || null
    };
    const { error } = await supabase.from("atendimentos").insert(registro);
    botao.disabled = false;
    if (error) { mensagem("mensagem-atendimento", `Não foi possível salvar: ${error.message}`); return; }
    event.currentTarget.reset();
    mensagem("mensagem-atendimento", "Atendimento registrado com sucesso!", true);
    await atualizarDados();
});

function renderizarHistorico() {
    const filtro = $("historico-animal").value;
    const registros = [
        ...agendamentos.filter((item) => !filtro || item.animal_id === filtro).map((item) => ({ tipo: "Agendamento", data: item.data, animal: item.animais?.nome, texto: `${item.motivo} · ${item.horario} · ${item.status || "Agendado"}` })),
        ...atendimentos.filter((item) => !filtro || item.animal_id === filtro).map((item) => ({ tipo: "Atendimento", data: item.data, animal: item.animais?.nome, texto: `${item.descricao}${item.diagnostico ? ` · Diagnóstico: ${item.diagnostico}` : ""}${item.tratamento ? ` · Tratamento: ${item.tratamento}` : ""}` }))
    ].sort((a, b) => b.data.localeCompare(a.data));
    $("lista-historico").innerHTML = registros.length ? registros.map((item) => `<article class="historico-item"><strong>${escapar(item.tipo)} — ${escapar(item.animal || "Animal")}</strong><span>${dataBR(item.data)}</span><p>${escapar(item.texto)}</p></article>`).join("") : "<p>Nenhum registro encontrado para este filtro.</p>";
}
$("historico-animal").addEventListener("change", renderizarHistorico);

async function atualizarDados() {
    await carregarAnimais();
    await Promise.all([carregarAgendamentos(), carregarAtendimentos()]);
    renderizarHistorico();
}

async function iniciarPainel() {
    try {
        if (!(await verificarSessao())) return;
        await atualizarDados();
        $("agendamento-data").value = hoje.toISOString().slice(0,10);
        $("atendimento-data").value = hoje.toISOString().slice(0,10);
    } catch (error) {
        console.error("Erro ao carregar os módulos do painel:", error);
        alert(`Não foi possível carregar os dados do painel. Confira se o SQL de configuração foi executado no Supabase. Detalhe: ${error.message}`);
    }
}

iniciarPainel();
