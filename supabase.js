
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// CONEXÃO COM O SUPABASE
// =====================================

const SUPABASE_URL = "https://irmecoplsizzyudbbdfi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_RbA3H0KPEU9JMHbg-MF0ZQ_e7xiOOW5";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =====================================
// MENSAGENS DOS FORMULÁRIOS
// =====================================

function mostrarMensagem(formulario, mensagem, sucesso = false) {
    let aviso = formulario.querySelector(".form-aviso");

    if (!aviso) {
        aviso = document.createElement("p");
        aviso.className = "form-aviso";
        formulario.appendChild(aviso);
    }

    aviso.textContent = mensagem;
    aviso.style.color = sucesso ? "#15803D" : "#DC2626";
}


// =====================================
// CADASTRO DE USUÁRIO
// =====================================

const formularioCadastro = document.getElementById("form-cadastro");

if (formularioCadastro) {
    formularioCadastro.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nome = document.getElementById("nome-completo").value.trim();
        const email = document.getElementById("email").value.trim();
        const clinica = document.getElementById("clinica").value.trim();
        const funcao = document.getElementById("funcao").value;
        const senha = document.getElementById("senha").value;
        const confirmarSenha = document.getElementById("confirmar-senha").value;
        const termos = document.getElementById("termos");

        if (senha !== confirmarSenha) {
            mostrarMensagem(formularioCadastro, "As senhas não são iguais.");
            return;
        }

        if (senha.length < 6) {
            mostrarMensagem(formularioCadastro, "A senha precisa ter pelo menos 6 caracteres.");
            return;
        }

        if (termos && !termos.checked) {
            mostrarMensagem(formularioCadastro, "Aceite os termos para continuar.");
            return;
        }

        const botao = formularioCadastro.querySelector('button[type="submit"]');
        botao.disabled = true;
        botao.textContent = "Criando conta...";

        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: senha,
            options: {
                data: {
                    nome_completo: nome,
                    clinica: clinica,
                    funcao: funcao
                }
            }
        });

        botao.disabled = false;
        botao.textContent = "Criar conta";

        if (error) {
            mostrarMensagem(formularioCadastro, error.message);
            return;
        }

        if (data.user && !data.session) {
            mostrarMensagem(
                formularioCadastro,
                "Cadastro realizado! Verifique seu e-mail para confirmar a conta.",
                true
            );
        } else {
            mostrarMensagem(
                formularioCadastro,
                "Conta criada com sucesso! Você já pode fazer login.",
                true
            );
        }

        formularioCadastro.reset();

        if (data.session) {
            window.location.href = "inicio.html";
        }
    });
}

// =====================================
// LOGIN DE USUÁRIO
// =====================================

const formularioLogin = document.getElementById("form-login");

if (formularioLogin) {
    formularioLogin.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value;

        const botao = formularioLogin.querySelector('button[type="submit"]');
        botao.disabled = true;
        botao.textContent = "Entrando...";

        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: senha
        });

        botao.disabled = false;
        botao.textContent = "Entrar";

        if (error) {
            mostrarMensagem(formularioLogin, "E-mail ou senha incorretos. Confira os dados e tente novamente.");
            return;
        }

        mostrarMensagem(formularioLogin, "Login realizado com sucesso!", true);

        // Após autenticar, direciona para a tela inicial do sistema.
        window.location.href = "inicio.html";
    });
}

// =====================================
// PROTEÇÃO E DADOS DA TELA INICIAL
// =====================================

const nomeUsuario = document.getElementById("nome-usuario");

if (nomeUsuario) {
    const { data: sessao } = await supabase.auth.getSession();

    if (!sessao.session) {
        window.location.href = "login.html";
    } else {
        const usuario = sessao.session.user;
        const perfil = usuario.user_metadata || {};

        nomeUsuario.textContent = perfil.nome_completo || usuario.email || "Usuário";

        const nomeCabecalho = document.getElementById("nome-usuario-cabecalho");
        if (nomeCabecalho) {
            nomeCabecalho.textContent = (perfil.nome_completo || usuario.email || "Meu perfil").trim().split(/\\s+/)[0];
        }

        const emailUsuario = document.getElementById("email-usuario");
        const clinicaUsuario = document.getElementById("clinica-usuario");
        const funcaoUsuario = document.getElementById("funcao-usuario");

        if (emailUsuario) emailUsuario.textContent = usuario.email || "Não informado";
        if (clinicaUsuario) clinicaUsuario.textContent = perfil.clinica || "Não informada";
        if (funcaoUsuario) funcaoUsuario.textContent = perfil.funcao || "Não informada";
    }
}

// =====================================
// SAIR DA CONTA
// =====================================

const botaoSair = document.getElementById("btn-sair");

if (botaoSair) {
    botaoSair.addEventListener("click", async function () {
        const { error } = await supabase.auth.signOut();

        if (error) {
            alert("Não foi possível sair da conta. Tente novamente.");
            return;
        }

        window.location.href = "login.html";
    });
}






