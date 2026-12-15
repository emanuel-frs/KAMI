/**
 * Tela de bloqueio do PIN (SEG-02).
 *
 * O PIN é opcional (configurações › segurança). Ligado, o backend nasce
 * bloqueado e responde 423 a tudo menos o desbloqueio (app/pin.py) — esta
 * tela é só a frente disso:
 *
 * - `garantirDesbloqueio()`: chamada no boot antes de carregar qualquer
 *   dado; se o PIN está ligado e o app bloqueado, mostra a tela e só
 *   resolve depois do PIN certo. Sem backend (status 0), resolve na hora
 *   e o vigia (CONF-02) cuida do resto.
 * - `wireLockScreen()`: qualquer 423 no meio do uso (o vigia reiniciou o
 *   backend, que nasce bloqueado — P-19) mostra a tela; ao desbloquear, o
 *   app recarrega inteiro, porque as telas abertas falharam no meio.
 * - SEG-08: banco cifrado e a chave sumiu do cofre (sistema reinstalado) —
 *   antes do PIN, a mesma tela pede o código de recuperação do banco;
 *   aceito, o app recarrega (e aí o PIN, se houver, é pedido normalmente).
 * - LOJA-03: no Kami Desktop (Store), antes de tudo, a cópia dos dados do
 *   Kami do .exe que não aconteceu (Kami antigo aberto, falha): "feche o
 *   kami antigo e tente de novo" ou "começar do zero"; copiado, recarrega.
 * - `startInactivityLock()`: bloqueio por inatividade (P-06), opcional e
 *   desligado por padrão; quem conta o tempo é a tela, o backend só
 *   recebe o "bloquear". Ao desbloquear daí, nada recarrega.
 *
 * Fica abaixo da barra de título (minimizar/fechar continuam valendo) e o
 * resto da página fica `inert` enquanto ela está aberta.
 */
import {
  desbloquearPin,
  bloquearPin,
  getCifra,
  getPin,
  recuperarCifra,
  recuperarPin,
} from "../api/seguranca.js";
import { ApiError } from "../api/client.js";
import { getMigracaoExe, recusarMigracaoExe, tentarMigracaoExe } from "../api/sistema.js";
import { copyText } from "./clipboard.js";
import { escapeHtml } from "./format.js";
import { icon } from "./icons.js";
import { t } from "../i18n.js";

const PIN_MIN = 4;
const PIN_MAX = 8;
const ATIVIDADE = ["pointerdown", "keydown", "wheel", "touchstart"];

let aberta = null; // { el, resolve, recarregar }
let inatividadeMin = null;
let ultimaAtividade = Date.now();
let inatividadeTimer = null;

// ── código de recuperação (usado aqui e em configurações › segurança) ──

// `tipo` "cifra" (SEG-08): o código do banco cifrado, com o próprio aviso e arquivo
export function codigoRecuperacaoHtml(codigo, tipo = "pin") {
  const aviso = tipo === "cifra" ? t("cifra.aviso_codigo") : t("lock_screen.aviso_codigo");
  return `
    <div class="lock-codigo" data-codigo="${escapeHtml(codigo)}" data-tipo="${tipo}">
      <p class="lock-codigo-titulo">${t("lock_screen.codigo_de_recuperacao")}</p>
      <p class="lock-codigo-valor">${escapeHtml(codigo)}</p>
      <p class="lock-codigo-aviso">${aviso}</p>
      <div class="lock-codigo-acoes">
        <button type="button" class="btn sm" data-codigo-acao="copiar">${t("lock_screen.copiar")}</button>
        <button type="button" class="btn sm" data-codigo-acao="baixar">${t("lock_screen.baixar_txt")}</button>
      </div>
      <p class="lock-codigo-status" aria-live="polite"></p>
    </div>`;
}

export function wireCodigoRecuperacao(root) {
  const box = root.querySelector(".lock-codigo");
  if (!box) return;
  const codigo = box.dataset.codigo;
  const status = box.querySelector(".lock-codigo-status");
  box.querySelector('[data-codigo-acao="copiar"]').addEventListener("click", async () => {
    status.textContent = (await copyText(codigo)) ? t("geral.copiado") : t("lock_screen.nao_deu_pra_copiar_anote");
  });
  box.querySelector('[data-codigo-acao="baixar"]').addEventListener("click", () => {
    const texto = `${t(box.dataset.tipo === "cifra" ? "cifra.arquivo_codigo" : "lock_screen.arquivo_codigo", { codigo })}\n`;
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = box.dataset.tipo === "cifra" ? "kami-codigo-do-banco.txt" : "kami-codigo-de-recuperacao.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    status.textContent = t("lock_screen.salvo_na_pasta_de_downloads");
  });
}

// ── tela ───────────────────────────────────────────────────────────────

function pinPadHtml() {
  const teclas = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "apagar", "0", "ok"];
  return `<div class="lock-pad">${teclas
    .map((k) => {
      if (k === "apagar") return `<button type="button" class="lock-key" data-key="apagar" aria-label="${t("geral.apagar")}">⌫</button>`;
      if (k === "ok") return `<button type="button" class="lock-key lock-key--ok" data-key="ok">${t("lock_screen.ok")}</button>`;
      return `<button type="button" class="lock-key" data-key="${k}">${k}</button>`;
    })
    .join("")}</div>`;
}

function viewPin() {
  return `
    <div class="lock-view" data-view="pin">
      <p class="lock-prompt" id="lock-title">&gt; ${t("lock_screen.digite_o_pin")}<span class="lock-cursor">_</span></p>
      <input class="lock-input" id="lock-pin" type="password" inputmode="numeric" autocomplete="off"
             maxlength="${PIN_MAX}" aria-labelledby="lock-title" spellcheck="false">
      ${pinPadHtml()}
      <p class="lock-msg" aria-live="polite"></p>
      <button type="button" class="lock-link" data-ir="recuperar">${t("lock_screen.esqueci_o_pin")}</button>
    </div>`;
}

// "não tenho o código" (PIN e banco cifrado)
const semCodigoHtml = (corpo) =>
  `<details class="lock-sem-codigo"><summary>${t("lock_screen.nao_tenho_o_codigo")}</summary>${corpo}</details>`;

function viewRecuperar(pasta) {
  return `
    <div class="lock-view" data-view="recuperar" hidden>
      <p class="lock-prompt">&gt; ${t("lock_screen.codigo_de_recuperacao")}<span class="lock-cursor">_</span></p>
      <p class="lock-desc">${t("lock_screen.e_o_codigo")}</p>
      <div class="field"><label for="lock-codigo">${t("lock_screen.codigo")}</label>
        <input type="text" id="lock-codigo" autocomplete="off" spellcheck="false" maxlength="40" placeholder="KAMI-XXXX-XXXX-XXXX"></div>
      <div class="field"><label for="lock-novo">${t("lock_screen.pin_novo", { min: PIN_MIN, max: PIN_MAX })}</label>
        <input type="password" id="lock-novo" inputmode="numeric" autocomplete="off" maxlength="${PIN_MAX}"></div>
      <div class="field"><label for="lock-novo2">${t("lock_screen.repita_o_pin_novo")}</label>
        <input type="password" id="lock-novo2" inputmode="numeric" autocomplete="off" maxlength="${PIN_MAX}"></div>
      <div class="form-actions">
        <button type="button" class="btn sm" data-acao="recuperar">${t("lock_screen.trocar_o_pin")}</button>
        <button type="button" class="btn sm" data-ir="pin">${t("lock_screen.voltar")}</button>
      </div>
      <p class="lock-msg" aria-live="polite"></p>
      ${semCodigoHtml(`
        <p>${t("lock_screen.feche_e_apague")}</p>
        <p><code class="lock-pasta">${escapeHtml(pasta || "")}</code></p>
        <p>${t("lock_screen.na_proxima_abertura_o_kami")}</p>`)}
    </div>
    <div class="lock-view" data-view="novo-codigo" hidden>
      <p class="lock-prompt">&gt; ${t("lock_screen.pin_trocado")}<span class="lock-cursor">_</span></p>
      <div class="lock-novo-codigo"></div>
      <div class="form-actions"><button type="button" class="btn sm" data-acao="guardei">${t("lock_screen.guardei_o_codigo_continuar")}</button></div>
    </div>`;
}

function setMsg(view, texto, erro = true) {
  const el = view.querySelector(".lock-msg");
  el.textContent = texto;
  el.classList.toggle("lock-msg--erro", erro);
}

function mostrarView(root, nome) {
  root.querySelectorAll(".lock-view").forEach((v) => {
    v.hidden = v.dataset.view !== nome;
  });
  const foco = { pin: "#lock-pin", recuperar: "#lock-codigo", "novo-codigo": '[data-acao="guardei"]' }[nome];
  root.querySelector(foco)?.focus();
}

function travarResto(sim) {
  document.querySelectorAll("body > *").forEach((el) => {
    if (el.classList.contains("lock-screen") || el.classList.contains("titlebar")) return;
    if (sim) {
      if (!el.inert) {
        el.inert = true;
        el.dataset.lockInert = "1";
      }
    } else if (el.dataset.lockInert) {
      el.inert = false;
      delete el.dataset.lockInert;
    }
  });
}

let esperaTimer = null;

function aplicarEspera(view, segundos, campos) {
  clearInterval(esperaTimer);
  let resta = segundos;
  const tick = () => {
    if (resta <= 0) {
      clearInterval(esperaTimer);
      campos.forEach((c) => (c.disabled = false));
      setMsg(view, t("lock_screen.pode_tentar_de_novo"), false);
      campos[0]?.focus();
      return;
    }
    campos.forEach((c) => (c.disabled = true));
    setMsg(view, `muitas tentativas erradas — espere ${resta} s`);
    resta -= 1;
  };
  tick();
  esperaTimer = setInterval(tick, 1000);
}

function erroEhEspera(err) {
  return err instanceof ApiError && err.status === 429;
}

function segundosDaEspera(err) {
  const m = /(\d+)\s*s/.exec(err.message || "");
  return m ? Number(m[1]) : 30;
}

function fechar() {
  if (!aberta) return;
  clearInterval(esperaTimer);
  const { el, resolve, recarregar } = aberta;
  aberta = null;
  travarResto(false);
  el.remove();
  ultimaAtividade = Date.now();
  if (recarregar) {
    window.location.reload();
    return;
  }
  resolve();
}

function abrir({ estado, recarregar = false }) {
  if (aberta) {
    aberta.recarregar = aberta.recarregar || recarregar;
    return aberta.promise;
  }
  const el = document.createElement("div");
  el.className = "lock-screen";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "lock-title");
  el.innerHTML = `
    <div class="lock-box">
      <p class="lock-brand">kami <span class="lock-brand-tag">${icon("shield", { size: 12 })} ${t("lock_screen.bloqueado")}</span></p>
      ${viewPin()}
      ${viewRecuperar(estado?.pasta)}
      <p class="lock-nota">${t("lock_screen.o_pin_protege_a_abertura")}</p>
    </div>`;
  document.body.appendChild(el);

  let resolve;
  const promise = new Promise((r) => (resolve = r));
  aberta = { el, resolve, recarregar, promise };
  travarResto(true);
  wireTela(el);
  mostrarView(el, "pin");
  if (estado?.espera_s) {
    const view = el.querySelector('[data-view="pin"]');
    aplicarEspera(view, estado.espera_s, [view.querySelector("#lock-pin"), ...view.querySelectorAll(".lock-key")]);
  }
  return promise;
}

function wireTela(root) {
  const viewP = root.querySelector('[data-view="pin"]');
  const input = viewP.querySelector("#lock-pin");
  const camposPin = () => [input, ...viewP.querySelectorAll(".lock-key")];

  const enviar = async () => {
    const valor = input.value;
    if (valor.length < PIN_MIN) {
      setMsg(viewP, t("lock_screen.pin_tamanho", { min: PIN_MIN, max: PIN_MAX }));
      input.focus();
      return;
    }
    camposPin().forEach((c) => (c.disabled = true));
    setMsg(viewP, "conferindo…", false);
    try {
      await desbloquearPin(valor);
      fechar();
    } catch (err) {
      input.value = "";
      camposPin().forEach((c) => (c.disabled = false));
      if (erroEhEspera(err)) aplicarEspera(viewP, segundosDaEspera(err), camposPin());
      else setMsg(viewP, err instanceof ApiError && err.status === 422 ? t("lock_screen.pin_errado") : t("seguranca.erro_verificar", { erro: err.message }));
      if (!input.disabled) input.focus();
    }
  };

  input.addEventListener("input", () => {
    input.value = input.value.replace(/[^0-9]/g, "").slice(0, PIN_MAX);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      enviar();
    }
  });
  viewP.querySelector(".lock-pad").addEventListener("click", (e) => {
    const key = e.target.closest(".lock-key")?.dataset.key;
    if (!key) return;
    if (key === "ok") enviar();
    else if (key === "apagar") input.value = input.value.slice(0, -1);
    else if (input.value.length < PIN_MAX) input.value += key;
    if (key !== "ok") input.focus();
  });

  root.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => mostrarView(root, b.dataset.ir)));

  const viewR = root.querySelector('[data-view="recuperar"]');
  viewR.querySelector('[data-acao="recuperar"]').addEventListener("click", async () => {
    const codigo = viewR.querySelector("#lock-codigo").value.trim();
    const novo = viewR.querySelector("#lock-novo").value;
    const novo2 = viewR.querySelector("#lock-novo2").value;
    if (!codigo) return setMsg(viewR, t("lock_screen.digite_o_codigo_de_recuperacao"));
    if (!/^[0-9]{4,8}$/.test(novo)) return setMsg(viewR, t("lock_screen.pin_novo_tamanho", { min: PIN_MIN, max: PIN_MAX }));
    if (novo !== novo2) return setMsg(viewR, t("lock_screen.os_dois_pins_nao_sao"));
    const campos = [...viewR.querySelectorAll("input, button")];
    campos.forEach((c) => (c.disabled = true));
    setMsg(viewR, "conferindo…", false);
    try {
      const res = await recuperarPin(codigo, novo);
      const box = root.querySelector(".lock-novo-codigo");
      box.innerHTML = codigoRecuperacaoHtml(res.codigo_recuperacao);
      wireCodigoRecuperacao(box);
      mostrarView(root, "novo-codigo");
    } catch (err) {
      campos.forEach((c) => (c.disabled = false));
      if (erroEhEspera(err)) aplicarEspera(viewR, segundosDaEspera(err), campos);
      else setMsg(viewR, err.message);
    }
  });
  root.querySelector('[data-acao="guardei"]').addEventListener("click", fechar);
}

// ── banco cifrado sem a chave (SEG-08) ─────────────────────────────────

function abrirCifra() {
  if (aberta) return aberta.promise;
  const el = document.createElement("div");
  el.className = "lock-screen";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "lock-title");
  el.innerHTML = `
    <div class="lock-box">
      <p class="lock-brand">kami <span class="lock-brand-tag">${icon("shield", { size: 12 })} ${t("cifra.banco_cifrado")}</span></p>
      <div class="lock-view" data-view="cifra">
        <p class="lock-prompt" id="lock-title">&gt; ${t("cifra.digite_o_codigo")}<span class="lock-cursor">_</span></p>
        <p class="lock-desc">${t("cifra.sem_chave_desc")}</p>
        <div class="field"><label for="lock-cifra-codigo">${t("lock_screen.codigo")}</label>
          <input type="text" id="lock-cifra-codigo" autocomplete="off" spellcheck="false" maxlength="80" placeholder="XXXX-XXXX-XXXX-…"></div>
        <div class="form-actions"><button type="button" class="btn sm" data-acao="abrir-cifra">${t("cifra.abrir_o_banco")}</button></div>
        <p class="lock-msg" aria-live="polite"></p>
        ${semCodigoHtml(`<p>${t("cifra.sem_codigo")}</p>`)}
      </div>
    </div>`;
  document.body.appendChild(el);
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  aberta = { el, resolve, recarregar: true, promise };
  travarResto(true);

  const view = el.querySelector('[data-view="cifra"]');
  const input = view.querySelector("#lock-cifra-codigo");
  const botao = view.querySelector('[data-acao="abrir-cifra"]');
  const enviar = async () => {
    if (!input.value.trim()) return setMsg(view, t("lock_screen.digite_o_codigo_de_recuperacao"));
    input.disabled = botao.disabled = true;
    setMsg(view, t("cifra.conferindo"), false);
    try {
      await recuperarCifra(input.value.trim());
      fechar(); // recarrega: o backend acabou de abrir o banco
    } catch (err) {
      input.disabled = botao.disabled = false;
      setMsg(view, err.message);
      input.focus();
    }
  };
  botao.addEventListener("click", enviar);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      enviar();
    }
  });
  input.focus();
  return promise;
}

async function cifraSemChave() {
  try {
    return (await getCifra()).sem_chave === true;
  } catch {
    return false;
  }
}

// ── cópia dos dados do Kami do .exe pendente (LOJA-03) ────────────────

function textoMigracao(estado) {
  if (estado?.motivo === "falhou") return t("migracao.falhou", { erro: estado.erro || "?" });
  return t("migracao.antigo_aberto");
}

function abrirMigracao(estado) {
  if (aberta) return aberta.promise;
  const el = document.createElement("div");
  el.className = "lock-screen";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "lock-title");
  el.innerHTML = `
    <div class="lock-box">
      <p class="lock-brand">kami desktop</p>
      <div class="lock-view" data-view="migracao">
        <p class="lock-prompt" id="lock-title">&gt; ${t("migracao.titulo")}<span class="lock-cursor">_</span></p>
        <p class="lock-desc" id="lock-migracao-desc"></p>
        <div class="form-actions">
          <button type="button" class="btn sm" data-acao="zero">${t("migracao.comecar_do_zero")}</button>
          <button type="button" class="btn sm primary" data-acao="tentar">${t("migracao.tentar")}</button>
        </div>
        <p class="lock-msg" aria-live="polite"></p>
      </div>
    </div>`;
  document.body.appendChild(el);
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  aberta = { el, resolve, recarregar: true, promise };
  travarResto(true);

  const view = el.querySelector('[data-view="migracao"]');
  const desc = view.querySelector("#lock-migracao-desc");
  const tentar = view.querySelector('[data-acao="tentar"]');
  const zero = view.querySelector('[data-acao="zero"]');
  desc.textContent = textoMigracao(estado);
  let confirmandoZero = false;
  const ocupado = (sim) => (tentar.disabled = zero.disabled = sim);

  tentar.addEventListener("click", async () => {
    ocupado(true);
    setMsg(view, t("migracao.copiando"), false);
    try {
      const r = await tentarMigracaoExe();
      if (!r.pendente) return fechar(); // copiado: recarrega com os dados
      desc.textContent = textoMigracao(r);
      setMsg(view, r.motivo === "antigo_aberto" ? t("migracao.ainda_aberto") : "");
    } catch (err) {
      setMsg(view, err.message);
    }
    ocupado(false);
    tentar.focus();
  });
  zero.addEventListener("click", async () => {
    // duas vezes: a pergunta não volta, e os dados do antigo não vêm
    if (!confirmandoZero) {
      confirmandoZero = true;
      zero.textContent = t("migracao.confirmar_zero");
      zero.classList.add("danger");
      setMsg(view, t("migracao.zero_aviso"));
      return;
    }
    ocupado(true);
    try {
      await recusarMigracaoExe();
      fechar();
    } catch (err) {
      setMsg(view, err.message);
      ocupado(false);
    }
  });
  tentar.focus();
  return promise;
}

async function migracaoPendente() {
  try {
    const estado = await getMigracaoExe();
    return estado?.pendente ? estado : null;
  } catch {
    return null; // backend de antes do LOJA-03, ou sem backend: segue
  }
}

// ── API pública ────────────────────────────────────────────────────────

/**
 * `antes` (2.1.0): promessa que segura a tela até a abertura do boot
 * acabar — a pessoa vê a abertura primeiro e digita o PIN depois, em vez
 * de digitar com a abertura tocando por baixo. As consultas ao backend
 * já saem na hora; só o mostrar a tela espera.
 */
export async function garantirDesbloqueio({ antes } = {}) {
  const migracao = await migracaoPendente();
  if (migracao) {
    await antes;
    await abrirMigracao(migracao);
  }
  if (await cifraSemChave()) {
    await antes;
    await abrirCifra();
  }
  let estado;
  try {
    estado = await getPin();
  } catch {
    return; // sem backend: o vigia mostra a faixa; um 423 depois reabre esta tela
  }
  inatividadeMin = estado.inatividade_min ?? null;
  if (estado.ativo && estado.bloqueado) {
    await antes;
    await abrir({ estado });
  }
}

/** "bloquear agora" (configurações › segurança): ao desbloquear, a tela fica como estava. */
export async function bloquearAgora() {
  const estado = await bloquearPin();
  if (estado.bloqueado) await abrir({ estado });
}

export function wireLockScreen() {
  window.addEventListener("kami:bloqueado", async () => {
    if (aberta) return;
    const migracao = await migracaoPendente();
    if (migracao) return abrirMigracao(migracao);
    if (await cifraSemChave()) return abrirCifra();
    let estado = null;
    try {
      estado = await getPin();
    } catch {
      // segue com a tela mesmo sem o estado (sem a pasta no "não tenho o código")
    }
    abrir({ estado, recarregar: true });
  });
}

function marcarAtividade() {
  if (!aberta) ultimaAtividade = Date.now();
}

async function conferirInatividade() {
  if (aberta || !inatividadeMin) return;
  if (Date.now() - ultimaAtividade < inatividadeMin * 60_000) return;
  try {
    const estado = await bloquearPin();
    if (estado.bloqueado) abrir({ estado });
  } catch {
    // sem backend agora: tenta de novo no próximo tick
  }
}

export function startInactivityLock() {
  ATIVIDADE.forEach((ev) => window.addEventListener(ev, marcarAtividade, { passive: true, capture: true }));
  clearInterval(inatividadeTimer);
  inatividadeTimer = setInterval(conferirInatividade, 15_000);
  // configurações › segurança avisa quando o tempo muda (ou o PIN liga/desliga)
  window.addEventListener("kami:pin-config", (e) => {
    inatividadeMin = e.detail?.ativo ? (e.detail.inatividade_min ?? null) : null;
    ultimaAtividade = Date.now();
  });
}

export function _resetLockScreenForTests() {
  if (aberta && typeof document !== "undefined") {
    aberta.el.remove();
    travarResto(false);
  }
  aberta = null;
  inatividadeMin = null;
  clearInterval(esperaTimer);
  clearInterval(inatividadeTimer);
}

export const _conferirInatividadeForTests = conferirInatividade;
export const _setUltimaAtividadeForTests = (t) => (ultimaAtividade = t);
