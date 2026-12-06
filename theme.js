/* Alternância global de tema do Animal Planet.
   A preferência fica no navegador e é compartilhada entre todas as páginas do mesmo site. */
(() => {
    const STORAGE_KEY = "animalPlanetTheme";
    const root = document.documentElement;

    let temaSalvo = "light";
    try {
        temaSalvo = localStorage.getItem(STORAGE_KEY) || "light";
    } catch (erro) {
        temaSalvo = "light";
    }

    function aplicarTema(tema) {
        const escuro = tema === "dark";
        root.setAttribute("data-theme", escuro ? "dark" : "light");
        document.querySelectorAll(".theme-toggle").forEach((botao) => {
            const icone = botao.querySelector(".material-symbols-outlined");
            if (icone) icone.textContent = escuro ? "light_mode" : "dark_mode";
            botao.setAttribute("aria-label", escuro ? "Ativar modo claro" : "Ativar modo escuro");
            botao.setAttribute("title", escuro ? "Ativar modo claro" : "Ativar modo escuro");
            botao.setAttribute("aria-pressed", String(escuro));
        });
    }

    function criarBotao() {
        if (document.querySelector(".theme-toggle")) return;

        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "theme-toggle";
        botao.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">dark_mode</span><span class="theme-toggle-text">Tema</span>';
        botao.addEventListener("click", () => {
            const proximo = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            aplicarTema(proximo);
            try { localStorage.setItem(STORAGE_KEY, proximo); } catch (erro) {}
        });

        const acoesPainel = document.querySelector(".inicio-header-acoes");
        const acoesInicio = document.querySelector(".header-inner .actions");
        if (acoesPainel) {
            acoesPainel.insertBefore(botao, acoesPainel.firstChild);
        } else if (acoesInicio) {
            const cabecalhoInicio = document.querySelector(".header-inner");
            const botaoMenu = document.getElementById("btn-menu");
            if (cabecalhoInicio && botaoMenu) {
                cabecalhoInicio.insertBefore(botao, botaoMenu);
            } else {
                acoesInicio.insertBefore(botao, acoesInicio.firstChild);
            }
        } else {
            botao.classList.add("theme-toggle-float");
            document.body.appendChild(botao);
        }
    }

    // Aplica o tema antes da criação do botão para evitar mudança visual tardia.
    aplicarTema(temaSalvo);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            criarBotao();
            aplicarTema(root.getAttribute("data-theme"));
        }, { once: true });
    } else {
        criarBotao();
        aplicarTema(root.getAttribute("data-theme"));
    }
})();
