import {
  listGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  contributeGoal,
  listContributions,
} from "../api/metas.js";
import { listBanks } from "../api/carteira.js";
import { listTracks } from "../api/aprendizado.js";
import { listCareerEducations } from "../api/carreira.js";
import { escapeHtml, fmtData, fmtMoney, simboloMoeda } from "../components/format.js";
import { icon } from "../components/icons.js";
import { enhanceSelect, refreshCustomSelect } from "../components/custom-select.js";
import { showErrorModal } from "../modals/err-modal.js";
import { showConfirmModal } from "../modals/confirm-modal.js";
import { consumePendingFocus, focusRow } from "../components/pending-focus.js";
import { renderProgressChart } from "../charts/metas-grafico-progresso.js";
import { store } from "../state/store.js";
import { maybeStartMetasTips, replayMetasTips } from "./metas-tips.js";
import { cancelActiveTipSequence } from "../components/tip-sequence.js";
import { registerScreenTipsReplay, clearScreenTipsReplay } from "../components/screen-tips-registry.js";
import { registerScreenShortcuts, clearScreenShortcuts } from "../components/shortcuts.js";
import { contarNotas, linkNotasHtml } from "../components/notas-vinculadas.js";
import { t } from "../i18n.js";

// ─── constantes (espelham GOAL_TYPES/GOAL_WEIGHTS de app/routers/metas.py) ──
const GOAL_TYPES_MANUAL = ["financeira", "livre", "saude", "leitura", "habito"];
// (até a 1.16 "financeira", "livre", "leitura" e "aprendizado" saíam em
// português em todos os idiomas — achado na Sprint 9)
const goalTypeLabels = () =>
  Object.fromEntries(["financeira", "livre", "saude", "leitura", "habito", "aprendizado", "academica"].map((k) => [k, t(`metas.${k}`)]));
// placeholder do campo "unidade" no modal — só cosmético, ajuda a lembrar o
// tipo de valor esperado sem travar o usuário num vocabulário fixo
const unitLabelPlaceholder = () => ({
  livre: t("metas.ex_vezes_unidades"),
  saude: t("metas.ex_kg_cm"),
  leitura: t("metas.ex_paginas_livros"),
  habito: t("metas.ex_vezes_dias"),
});
const GOAL_WEIGHT_XP_MULT = { baixo: 0.5, medio: 1.0, alto: 1.75, epico: 3.0 };
const XP_GOAL_COMPLETED_BONUS = 30;

function xpBonusFor(weight) {
  return Math.round(XP_GOAL_COMPLETED_BONUS * (GOAL_WEIGHT_XP_MULT[weight] ?? 1));
}

// ─── estado ────────────────────────────────────────────────────────────────
let containerEl = null;
// sobe a cada mount/unmount: o que estava carregando quando a tela saiu (ou
// foi remontada, ex.: troca de idioma) vê o número mudado e não desenha
let montagem = 0;
let shortcutsToken = null;
let goals = [];
// ids de metas com o painel de gráfico de progresso aberto — precisa
// sobreviver a re-renders (ex: depois de uma contribuição), senão o
// painel fecharia sozinho toda vez que a lista é atualizada
let openProgressGoalIds = new Set();
// dicas contextuais (etapa 5) — mesmo padrão de núcleo/perfil/finanças:
// unsubscribeProfile cobre a corrida do primeiro boot (tela pode montar
// antes do onboarding geral terminar), currentReplayFn é o que fica
// registrado pro botão de ajuda global chamar via "rever dicas desta tela".
let unsubscribeProfile = null;
let currentReplayFn = null;

// ─── helpers de formatação ─────────────────────────────────────────────────
function fmtDeadline(iso) {
  return iso ? fmtData(iso.slice(0, 10)) : "";
}

function fmtCount(v) {
  const n = Number(v ?? 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function goalValuesText(goal) {
  const cur = goal.unit === "money" ? fmtMoney(goal.current_value) : fmtCount(goal.current_value);
  const target = goal.unit === "money" ? fmtMoney(goal.target_value) : fmtCount(goal.target_value);
  if (goal.type === "aprendizado") return t("metas.modulos", { atual: cur, alvo: target });
  if (goal.type === "academica") return goal.status === "concluida" ? t("metas.concluida") : t("metas.em_andamento");
  const suffix = goal.unit === "count" && goal.unit_label ? ` ${goal.unit_label}` : "";
  return `${cur} / ${target}${suffix}`;
}

function getGoal(id) {
  return goals.find((g) => g.id === id);
}

async function navigateToAprendizado() {
  document.querySelector('.nav-link[data-page="aprendizado"]')?.click();
}

async function navigateToCarreira() {
  document.querySelector('.nav-link[data-page="carreira"]')?.click();
}

// ─── modal: criar/editar meta (decisão 18 — criação/edição sempre em modal) ─
let goalModalEl = null;
let goalModalEditingId = null; // null = criando

function buildGoalModal() {
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.id = "goal-modal";
  wrap.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <span id="goal-modal-title">${t("metas.nova_meta")}</span>
        <button type="button" class="close" data-action="close" aria-label="${t("geral.fechar")}">${icon("x")}</button>
      </div>
      <div class="modal-body">
        <div class="field">
          <label for="goal-title-input">${t("metas.titulo")}</label>
          <input type="text" id="goal-title-input" placeholder="${t("metas.ex_fundo_de_emergencia")}">
        </div>
        <div class="field-row">
          <div class="field">
            <label for="goal-type-input">${t("metas.tipo")}</label>
            <select id="goal-type-input">
              ${GOAL_TYPES_MANUAL.map((t) => `<option value="${t}">${goalTypeLabels()[t]}</option>`).join("")}
              <option value="aprendizado">${t("metas.aprendizado_trilha")}</option>
              <option value="academica">${t("metas.academica_formacao")}</option>
            </select>
          </div>
          <div class="field">
            <label for="goal-weight-input">${t("metas.peso_xp")}</label>
            <select id="goal-weight-input">
              <option value="baixo">${t("metas.baixo")}</option>
              <option value="medio">${t("metas.medio")}</option>
              <option value="alto">${t("metas.alto")}</option>
              <option value="epico">${t("metas.epico")}</option>
            </select>
          </div>
        </div>

        <div class="field" id="goal-track-field">
          <label for="goal-track-input">${t("metas.trilha")}</label>
          <select id="goal-track-input"></select>
        </div>

        <div class="field" id="goal-education-field">
          <label for="goal-education-input">${t("metas.formacao")}</label>
          <select id="goal-education-input"></select>
        </div>

        <div class="field-row">
          <div class="field">
            <label id="goal-target-label" for="goal-target-input">${t("metas.alvo")}</label>
            <input type="number" id="goal-target-input" placeholder="5000" min="0.01" step="0.01">
          </div>
          <div class="field">
            <label for="goal-deadline-input">${t("metas.prazo_opcional")}</label>
            <input type="date" id="goal-deadline-input">
          </div>
        </div>

        <div class="field" id="goal-unit-label-field">
          <label for="goal-unit-label-input">${t("metas.unidade_opcional")}</label>
          <input type="text" id="goal-unit-label-input" placeholder="${t("metas.ex_kg_paginas")}">
        </div>

        <div class="field" id="goal-conta-field">
          <label for="goal-conta-input">${t("metas.conta_padrao_opcional")}</label>
          <select id="goal-conta-input"></select>
        </div>

        <div class="goal-modal-error" style="display:none; color:var(--red); font-size:10.5px; margin-bottom:8px;"></div>
        <button type="button" class="btn primary" id="goal-modal-save" style="width:100%;">${t("metas.criar_meta")}</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  wrap.querySelector('[data-action="close"]').addEventListener("click", closeGoalModal);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) closeGoalModal(); });
  wrap.querySelector("#goal-modal-save").addEventListener("click", saveGoalModal);
  wrap.querySelector("#goal-type-input").addEventListener("change", () => updateGoalModalVisibility(wrap));
  wrap.querySelector("#goal-track-input").addEventListener("change", () => applyTrackDefaultTarget(wrap));
  wrap.querySelector("#goal-education-input").addEventListener("change", () => applyEducationDefaultTarget(wrap));
  enhanceSelect(wrap.querySelector("#goal-type-input"));
  enhanceSelect(wrap.querySelector("#goal-weight-input"));
  return wrap;
}

function updateGoalModalVisibility(wrap) {
  const type = wrap.querySelector("#goal-type-input").value;
  const isAprendizado = type === "aprendizado";
  const isAcademica = type === "academica";
  const isFinanceira = type === "financeira";

  wrap.querySelector("#goal-track-field").style.display = isAprendizado ? "block" : "none";
  wrap.querySelector("#goal-education-field").style.display = isAcademica ? "block" : "none";
  wrap.querySelector("#goal-conta-field").style.display = isFinanceira ? "block" : "none";
  wrap.querySelector("#goal-unit-label-field").style.display =
    !isAprendizado && !isAcademica && !isFinanceira ? "block" : "none";

  wrap.querySelector("#goal-target-label").textContent = isAprendizado
    ? t("metas.quantos_modulos")
    : isAcademica
      ? t("metas.alvo_livre_a_formacao_conclui")
      : "alvo";
  wrap.querySelector("#goal-unit-label-input").placeholder = unitLabelPlaceholder()[type] || t("metas.ex_unidades");
}

// pré-preenche o alvo com o total de módulos da trilha escolhida — só um
// ponto de partida cômodo ("terminar a trilha inteira"), o usuário pode
// editar pra um número menor ("só os 3 primeiros módulos")
function applyTrackDefaultTarget(wrap) {
  const trackId = wrap.querySelector("#goal-track-input").value;
  const track = wrap.__tracks?.find((t) => t.id === trackId);
  if (track) {
    wrap.querySelector("#goal-target-input").value = track.total_milestones || 1;
  }
}

// meta 'academica' é binária (0% ou 100%, ver sync_academic_goals no
// backend) — não há "total de módulos" pra puxar como em aprendizado,
// então só preenche 1 como ponto de partida cômodo se o campo ainda
// estiver vazio (não sobrescreve um valor que o usuário já digitou)
function applyEducationDefaultTarget(wrap) {
  const targetInput = wrap.querySelector("#goal-target-input");
  if (!targetInput.value) targetInput.value = 1;
}

async function populateGoalModalSelects(wrap, { selectedContaId = "", selectedTrackId = "", selectedEducationId = "" } = {}) {
  const contaSelect = wrap.querySelector("#goal-conta-input");
  const trackSelect = wrap.querySelector("#goal-track-input");
  const educationSelect = wrap.querySelector("#goal-education-input");
  contaSelect.innerHTML = `<option value="">${t("metas.nenhuma")}</option>`;
  trackSelect.innerHTML = `<option value="">${t("geral.carregando")}</option>`;
  educationSelect.innerHTML = `<option value="">${t("geral.carregando")}</option>`;
  refreshCustomSelect(contaSelect);
  refreshCustomSelect(trackSelect);
  refreshCustomSelect(educationSelect);

  try {
    const [banks, tracks, educations] = await Promise.all([listBanks(), listTracks(), listCareerEducations()]);
    const accountsFlat = banks.flatMap((b) => b.accounts.map((a) => ({ ...a, bankNome: b.nome })));
    wrap.__tracks = tracks;

    contaSelect.innerHTML =
      `<option value="">${t("metas.nenhuma")}</option>` +
      accountsFlat.map((a) => `<option value="${a.id}">${escapeHtml(a.bankNome)} — ${escapeHtml(a.nome)}</option>`).join("");
    contaSelect.value = selectedContaId || "";
    refreshCustomSelect(contaSelect);

    trackSelect.innerHTML = tracks.length
      ? tracks.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join("")
      : `<option value="">${t("metas.nenhuma_trilha_cadastrada")}</option>`;
    trackSelect.value = selectedTrackId || (tracks[0]?.id ?? "");
    refreshCustomSelect(trackSelect);

    educationSelect.innerHTML = educations.length
      ? educations.map((e) => `<option value="${e.id}">${escapeHtml(e.curso)} — ${escapeHtml(e.instituicao)}</option>`).join("")
      : `<option value="">${t("metas.nenhuma_formacao_cadastrada")}</option>`;
    educationSelect.value = selectedEducationId || (educations[0]?.id ?? "");
    refreshCustomSelect(educationSelect);
  } catch (err) {
    trackSelect.innerHTML = `<option value="">${t("metas.erro_ao_carregar_trilhas")}</option>`;
    refreshCustomSelect(trackSelect);
    educationSelect.innerHTML = `<option value="">${t("metas.erro_ao_carregar_formacoes")}</option>`;
    refreshCustomSelect(educationSelect);
  }
}

async function openCreateGoalModal() {
  if (!goalModalEl) goalModalEl = buildGoalModal();
  goalModalEditingId = null;
  const wrap = goalModalEl;
  wrap.querySelector("#goal-modal-title").textContent = t("metas.nova_meta");
  wrap.querySelector("#goal-modal-save").textContent = t("metas.criar_meta");
  wrap.querySelector("#goal-title-input").value = "";
  wrap.querySelector("#goal-type-input").value = "financeira";
  refreshCustomSelect(wrap.querySelector("#goal-type-input"));
  wrap.querySelector("#goal-weight-input").value = "medio";
  refreshCustomSelect(wrap.querySelector("#goal-weight-input"));
  wrap.querySelector("#goal-target-input").value = "";
  wrap.querySelector("#goal-deadline-input").value = "";
  wrap.querySelector("#goal-unit-label-input").value = "";
  wrap.querySelector(".goal-modal-error").style.display = "none";
  updateGoalModalVisibility(wrap);
  wrap.classList.add("open");
  await populateGoalModalSelects(wrap);
}

async function openEditGoalModal(goalId) {
  const goal = getGoal(goalId);
  if (!goal) return;
  if (!goalModalEl) goalModalEl = buildGoalModal();
  goalModalEditingId = goalId;
  const wrap = goalModalEl;
  wrap.querySelector("#goal-modal-title").textContent = `editar "${goal.title}"`;
  wrap.querySelector("#goal-modal-save").textContent = t("geral.salvar");
  wrap.querySelector("#goal-title-input").value = goal.title;
  wrap.querySelector("#goal-type-input").value = goal.type;
  refreshCustomSelect(wrap.querySelector("#goal-type-input"));
  wrap.querySelector("#goal-weight-input").value = goal.weight;
  refreshCustomSelect(wrap.querySelector("#goal-weight-input"));
  wrap.querySelector("#goal-target-input").value = goal.target_value;
  wrap.querySelector("#goal-deadline-input").value = goal.deadline ? goal.deadline.slice(0, 10) : "";
  wrap.querySelector("#goal-unit-label-input").value = goal.unit_label || "";
  wrap.querySelector(".goal-modal-error").style.display = "none";
  updateGoalModalVisibility(wrap);
  wrap.classList.add("open");
  await populateGoalModalSelects(wrap, {
    selectedContaId: goal.linked_conta_id || "",
    selectedTrackId: goal.linked_track_id || "",
    selectedEducationId: goal.linked_education_id || "",
  });
}

function closeGoalModal() {
  if (goalModalEl) goalModalEl.classList.remove("open");
  goalModalEditingId = null;
}

async function saveGoalModal() {
  const wrap = goalModalEl;
  const errorEl = wrap.querySelector(".goal-modal-error");
  errorEl.style.display = "none";

  const title = wrap.querySelector("#goal-title-input").value.trim();
  const type = wrap.querySelector("#goal-type-input").value;
  const weight = wrap.querySelector("#goal-weight-input").value;
  const target = parseFloat(wrap.querySelector("#goal-target-input").value);
  const deadline = wrap.querySelector("#goal-deadline-input").value || null;
  const unitLabel = wrap.querySelector("#goal-unit-label-input").value.trim() || null;
  const contaId = wrap.querySelector("#goal-conta-input").value || null;
  const trackId = wrap.querySelector("#goal-track-input").value || null;
  const educationId = wrap.querySelector("#goal-education-input").value || null;

  if (!title) {
    errorEl.textContent = t("metas.digite_um_titulo_para_a");
    errorEl.style.display = "block";
    return;
  }
  if (!target || target <= 0) {
    errorEl.textContent = type === "aprendizado"
      ? t("metas.informe_quantos_modulos_essa_meta")
      : t("metas.o_alvo_precisa_ser_um");
    errorEl.style.display = "block";
    return;
  }
  if (type === "aprendizado" && !trackId) {
    errorEl.textContent = t("metas.escolha_a_trilha_vinculada_a");
    errorEl.style.display = "block";
    return;
  }
  if (type === "academica" && !educationId) {
    errorEl.textContent = t("metas.escolha_a_formacao_vinculada_a");
    errorEl.style.display = "block";
    return;
  }

  const payload = {
    title,
    type,
    target_value: target,
    deadline,
    weight,
    unit_label: type === "financeira" || type === "aprendizado" || type === "academica" ? null : unitLabel,
    linked_conta_id: type === "financeira" ? contaId : null,
    linked_track_id: type === "aprendizado" ? trackId : null,
    linked_education_id: type === "academica" ? educationId : null,
  };

  try {
    if (goalModalEditingId) {
      await updateGoal(goalModalEditingId, {
        ...payload,
        clear_deadline: !deadline,
        clear_unit_label: !payload.unit_label,
        clear_linked_conta_id: !payload.linked_conta_id,
      });
    } else {
      await createGoal(payload);
    }
  } catch (err) {
    errorEl.textContent = t("metas.erro_salvar", { erro: err.message });
    errorEl.style.display = "block";
    return;
  }
  closeGoalModal();
  await refreshGoals();
}

// ─── modal: contribuir (valor livre, decisão explícita — não é passo fixo) ──
let contributeModalEl = null;
let contributingGoalId = null;

function buildContributeModal() {
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.id = "goal-contribute-modal";
  wrap.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <span id="goal-contribute-title">${t("metas.contribuir")}</span>
        <button type="button" class="close" data-action="close" aria-label="${t("geral.fechar")}">${icon("x")}</button>
      </div>
      <div class="modal-body">
        <div class="field" id="goal-contribute-origem-field">
          <label for="goal-contribute-origem-input">${t("metas.de_onde_vem_esse_valor")}</label>
          <select id="goal-contribute-origem-input">
            <option value="conta">${t("metas.de_uma_conta_sai_o")}</option>
            <option value="externo">${t("metas.externo_presente_ajuda_de_terceiro")}</option>
          </select>
        </div>
        <div class="field" id="goal-contribute-conta-field">
          <label for="goal-contribute-conta-input">${t("metas.conta")}</label>
          <select id="goal-contribute-conta-input"></select>
        </div>
        <div class="field">
          <label id="goal-contribute-amount-label" for="goal-contribute-amount">${t("metas.valor")}</label>
          <input type="number" id="goal-contribute-amount" min="0.01" step="0.01">
        </div>
        <div class="field">
          <label for="goal-contribute-note">${t("metas.nota_opcional")}</label>
          <input type="text" id="goal-contribute-note" placeholder="${t("metas.ex_sobrou_do_salario_desse")}">
        </div>
        <div class="goal-contribute-error" style="display:none; color:var(--red); font-size:10.5px; margin-bottom:8px;"></div>
        <button type="button" class="btn primary" id="goal-contribute-save" style="width:100%;">${t("metas.contribuir_2")}</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  wrap.querySelector('[data-action="close"]').addEventListener("click", closeContributeModal);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) closeContributeModal(); });
  wrap.querySelector("#goal-contribute-save").addEventListener("click", saveContribution);
  wrap.querySelector("#goal-contribute-origem-input").addEventListener("change", () => updateContributeModalVisibility(wrap));
  enhanceSelect(wrap.querySelector("#goal-contribute-origem-input"));
  return wrap;
}

function updateContributeModalVisibility(wrap) {
  const goal = getGoal(contributingGoalId);
  const isFinanceira = goal?.type === "financeira";
  wrap.querySelector("#goal-contribute-origem-field").style.display = isFinanceira ? "block" : "none";
  const origem = wrap.querySelector("#goal-contribute-origem-input").value;
  wrap.querySelector("#goal-contribute-conta-field").style.display =
    isFinanceira && origem === "conta" ? "block" : "none";
}

async function openContributeModal(goalId) {
  const goal = getGoal(goalId);
  if (!goal) return;
  if (!contributeModalEl) contributeModalEl = buildContributeModal();
  contributingGoalId = goalId;
  const wrap = contributeModalEl;
  wrap.querySelector("#goal-contribute-title").textContent = t("metas.contribuir_para", { meta: goal.title });
  wrap.querySelector("#goal-contribute-amount-label").textContent =
    goal.unit === "money" ? t("metas.valor_rs", { moeda: simboloMoeda() }) : goal.unit_label ? t("metas.quantidade_unidade", { unidade: goal.unit_label }) : t("metas.quantidade");
  wrap.querySelector("#goal-contribute-amount").value = "";
  wrap.querySelector("#goal-contribute-note").value = "";
  wrap.querySelector("#goal-contribute-origem-input").value = "conta";
  refreshCustomSelect(wrap.querySelector("#goal-contribute-origem-input"));
  wrap.querySelector(".goal-contribute-error").style.display = "none";
  updateContributeModalVisibility(wrap);
  wrap.classList.add("open");
  wrap.querySelector("#goal-contribute-amount").focus();

  if (goal.type === "financeira") {
    const contaSelect = wrap.querySelector("#goal-contribute-conta-input");
    contaSelect.innerHTML = `<option value="">${t("geral.carregando")}</option>`;
    refreshCustomSelect(contaSelect);
    try {
      const banks = await listBanks();
      const accountsFlat = banks.flatMap((b) => b.accounts.map((a) => ({ ...a, bankNome: b.nome })));
      contaSelect.innerHTML = accountsFlat.length
        ? accountsFlat.map((a) => `<option value="${a.id}">${escapeHtml(a.bankNome)} — ${escapeHtml(a.nome)}</option>`).join("")
        : `<option value="">${t("metas.nenhuma_conta_cadastrada")}</option>`;
      contaSelect.value = goal.linked_conta_id || accountsFlat[0]?.id || "";
      refreshCustomSelect(contaSelect);
    } catch (err) {
      contaSelect.innerHTML = `<option value="">${t("metas.erro_ao_carregar_contas")}</option>`;
      refreshCustomSelect(contaSelect);
    }
  }
}

function closeContributeModal() {
  if (contributeModalEl) contributeModalEl.classList.remove("open");
  contributingGoalId = null;
}

async function saveContribution() {
  const wrap = contributeModalEl;
  const errorEl = wrap.querySelector(".goal-contribute-error");
  errorEl.style.display = "none";

  const goal = getGoal(contributingGoalId);
  const amount = parseFloat(wrap.querySelector("#goal-contribute-amount").value);
  const note = wrap.querySelector("#goal-contribute-note").value.trim() || null;

  if (!amount || amount <= 0) {
    errorEl.textContent = t("metas.informe_um_valor_maior_que");
    errorEl.style.display = "block";
    return;
  }

  const payload = { amount, note };
  if (goal?.type === "financeira") {
    payload.origem = wrap.querySelector("#goal-contribute-origem-input").value;
    if (payload.origem === "conta") {
      payload.conta_id = wrap.querySelector("#goal-contribute-conta-input").value || null;
      if (!payload.conta_id) {
        errorEl.textContent = t("metas.escolha_uma_conta_pra_contribuir");
        errorEl.style.display = "block";
        return;
      }
    }
  }

  try {
    await contributeGoal(contributingGoalId, payload);
  } catch (err) {
    errorEl.textContent = t("metas.erro_contribuir", { erro: err.message });
    errorEl.style.display = "block";
    return;
  }
  closeContributeModal();
  window.dispatchEvent(new CustomEvent("kami:wallet-changed"));
  await refreshGoals();
}

// ─── renderização ───────────────────────────────────────────────────────────

// ORG-01: {id da meta: notas vinculadas} — "notas (N)" no card
let notasPorMeta = {};

function goalCardHtml(goal) {
  const isDone = goal.status === "concluida";
  const isLearning = goal.type === "aprendizado";
  const isAcademic = goal.type === "academica";
  const isAutoSynced = isLearning || isAcademic;
  const pct = Math.min(100, goal.progress_pct ?? 0);

  return `
    <div class="card goal-card${isDone ? " done" : ""}" data-goal-id="${goal.id}">
      <div class="card-head">
        <span class="goal-title" data-tooltip="${escapeHtml(goal.title)}">${escapeHtml(goal.title)}</span>
        <span class="push goal-card-icons">
          ${isAutoSynced ? "" : `<span class="icon-btn" data-action="toggle-progress" data-tooltip="${t("metas.ver_progresso")}">${icon("trending_up", { size: 13 })}</span>`}
          ${isDone ? "" : `<span class="icon-btn" data-action="lembrar-goal" data-tooltip="${t("metas.lembrar")}">${icon("bell-ring", { size: 13 })}</span>`}
          <span class="icon-btn" data-action="edit-goal" data-tooltip="${t("geral.editar")}">${icon("pencil", { size: 15 })}</span>
          <span class="icon-btn danger" data-action="delete-goal" data-tooltip="${t("metas.excluir")}">${icon("trash-2", { size: 15 })}</span>
        </span>
      </div>
      <div class="card-body">
        <div class="goal-tags">
          <span class="goal-type-tag">${goalTypeLabels()[goal.type] || goal.type}</span>
          <span class="goal-weight-tag goal-weight-${goal.weight}">${GOAL_WEIGHT_XP_MULT[goal.weight] ? t(`metas.${goal.weight}`) : escapeHtml(goal.weight)}</span>
        </div>
        <div class="bar-track"><div class="bar-fill${isDone ? " alt" : ""}" style="width:${pct}%;"></div></div>
        <div class="goal-values">
          <span>${goalValuesText(goal)}</span>
          <span>${pct}%</span>
        </div>
        ${goal.deadline ? `<div class="goal-meta">${t("metas.prazo_em", { data: fmtDeadline(goal.deadline) })}</div>` : ""}
        <div class="goal-meta">${linkNotasHtml("meta", goal.id, goal.title, notasPorMeta[goal.id] || 0)}</div>
        ${isLearning && goal.linked_track_name
          ? `<div class="goal-meta">${t("metas.sincronizado_trilha", { nome: escapeHtml(goal.linked_track_name) })}</div>`
          : ""
        }
        ${isAcademic && goal.linked_education_name
          ? `<div class="goal-meta">${t("metas.sincronizado_formacao", { nome: escapeHtml(goal.linked_education_name) })}</div>`
          : ""
        }
        ${isDone
          ? `<div class="goal-meta">${goal.completed_at ? t("metas.concluida_em", { data: fmtDeadline(goal.completed_at) }) : t("metas.concluida")} · ${t("metas.xp_bonus", { xp: xpBonusFor(goal.weight) })}</div>
             <button type="button" class="btn sm" disabled>${t("metas.meta_concluida")} ${icon("check", { size: 12 })}</button>`
          : isLearning
            ? `<button type="button" class="btn sm" data-action="ver-trilha">${t("metas.ver_trilha")} ${icon("arrow-right", { size: 11 })}</button>`
            : isAcademic
              ? `<button type="button" class="btn sm" data-action="ver-formacao">${t("metas.ver_formacao")} ${icon("arrow-right", { size: 11 })}</button>`
              : `<button type="button" class="btn sm primary" data-action="contribute-goal">${t("metas.contribuir_2")}</button>`
        }
        ${isAutoSynced ? "" : `
        <div class="goal-progress-panel${openProgressGoalIds.has(goal.id) ? " open" : ""}" data-progress-panel="${goal.id}">
          <div class="empty-state">${t("geral.carregando")}</div>
        </div>`}
      </div>
    </div>
  `;
}

function render() {
  const active = goals.filter((g) => g.status !== "concluida");
  const done = goals.filter((g) => g.status === "concluida");

  const activeEl = containerEl.querySelector("#goals-grid-active");
  const doneEl = containerEl.querySelector("#goals-grid-done");

  activeEl.innerHTML = active.length
    ? active.map(goalCardHtml).join("")
    : `<div class="empty-state">${t("metas.nenhuma_meta_ativa_no_momento")}</div>`;

  doneEl.innerHTML = done.length
    ? done.map(goalCardHtml).join("")
    : `<div class="empty-state">${t("metas.nenhuma_meta_concluida_ainda")}</div>`;

  wireCardActions(activeEl);
  wireCardActions(doneEl);

  // painéis de progresso abertos somem no innerHTML acima (marcação já sai
  // com a classe "open", mas o conteúdo interno precisa ser recarregado) —
  // recarrega os que ainda existem e esquece os de metas que sumiram
  [...openProgressGoalIds].forEach((goalId) => {
    if (getGoal(goalId)) {
      loadProgressPanel(goalId);
    } else {
      openProgressGoalIds.delete(goalId);
    }
  });

  const focusId = consumePendingFocus("meta");
  if (focusId) focusRow(containerEl.querySelector(`.goal-card[data-goal-id="${focusId}"]`), "meta");
}

async function loadProgressPanel(goalId) {
  const panel = containerEl?.querySelector(`[data-progress-panel="${goalId}"]`);
  const goal = getGoal(goalId);
  if (!panel || !goal) return;
  panel.innerHTML = `<div class="empty-state">${t("geral.carregando")}</div>`;
  try {
    const contributions = await listContributions(goalId);
    renderProgressChart(panel, goal, contributions);
  } catch (err) {
    panel.innerHTML = `<div class="empty-state">${escapeHtml(t("erro.erro_ao_carregar_grafico", { erro: err.message }))}</div>`;
  }
}

function toggleProgressPanel(goalId) {
  const panel = containerEl.querySelector(`[data-progress-panel="${goalId}"]`);
  if (!panel) return;
  if (openProgressGoalIds.has(goalId)) {
    openProgressGoalIds.delete(goalId);
    panel.classList.remove("open");
    return;
  }
  openProgressGoalIds.add(goalId);
  panel.classList.add("open");
  loadProgressPanel(goalId);
}

function wireCardActions(scopeEl) {
  scopeEl.querySelectorAll(".goal-card").forEach((card) => {
    const goalId = card.dataset.goalId;
    const goal = getGoal(goalId);
    if (!goal) return;

    card.querySelector('[data-action="toggle-progress"]')?.addEventListener("click", () => {
      toggleProgressPanel(goalId);
    });

    // ORG-05: lembrete ligado a esta meta
    card.querySelector('[data-action="lembrar-goal"]')?.addEventListener("click", async () => {
      const { openLembreteModal } = await import("../modals/lembrete-modal.js");
      openLembreteModal({ vinculo: { tipo: "meta", id: goalId, nome: goal.title } });
    });

    card.querySelector('[data-action="edit-goal"]').addEventListener("click", () => {
      openEditGoalModal(goalId);
    });

    card.querySelector('[data-action="delete-goal"]').addEventListener("click", async () => {
      const ok = await showConfirmModal(
        t("metas.excluir_confirma", { meta: goal.title }),
        { title: t("metas.excluir_meta"), confirmText: t("metas.excluir"), danger: true }
      );
      if (!ok) return;
      try {
        await deleteGoal(goalId);
        await refreshGoals();
      } catch (err) {
        showErrorModal(err.message, t("metas.erro_ao_excluir"));
      }
    });

    const contributeBtn = card.querySelector('[data-action="contribute-goal"]');
    if (contributeBtn) {
      contributeBtn.addEventListener("click", () => openContributeModal(goalId));
    }

    const verTrilhaBtn = card.querySelector('[data-action="ver-trilha"]');
    if (verTrilhaBtn) {
      verTrilhaBtn.addEventListener("click", navigateToAprendizado);
    }

    const verFormacaoBtn = card.querySelector('[data-action="ver-formacao"]');
    if (verFormacaoBtn) {
      verFormacaoBtn.addEventListener("click", navigateToCarreira);
    }
  });
}

async function refreshGoals() {
  if (!containerEl) return;
  const minha = montagem;
  const activeEl = containerEl.querySelector("#goals-grid-active");
  const doneEl = containerEl.querySelector("#goals-grid-done");
  let dados;
  try {
    dados = await Promise.all([listGoals(), contarNotas("meta")]);
  } catch (err) {
    if (montagem !== minha) return;
    activeEl.innerHTML = `<div class="empty-state">${escapeHtml(t("erro.erro_ao_carregar_metas", { erro: err.message }))}</div>`;
    doneEl.innerHTML = "";
    return;
  }
  if (montagem !== minha) return; // saiu da tela (ou foi remontada) enquanto a lista chegava
  [goals, notasPorMeta] = dados;
  render();
}

export function preload() {
  return listGoals();
}

// ─── montagem / desmontagem ─────────────────────────────────────────────────

export async function mount(container) {
  containerEl = container;
  const minha = ++montagem;

  // "N" de "novo", mesma tecla de "nova trilha"/"novo widget"/"novo
  // evento" nas outras telas (aprendizado.js, dashboard.js, calendario.js).
  shortcutsToken = registerScreenShortcuts({
    name: t("metas.metas_pessoais"),
    actions: [{ code: "KeyN", label: t("metas.nova_meta"), run: () => openCreateGoalModal() }],
  });

  container.innerHTML = `
    <div class="goals-toolbar">
      <button type="button" class="btn sm push" id="goals-add-btn">${t("metas.nova_meta_2")}</button>
    </div>

    <div class="goals-section-label" id="goals-section-active">${t("metas.ativas")}</div>
    <div class="goals-grid" id="goals-grid-active"><div class="empty-state">${t("geral.carregando")}</div></div>

    <div class="goals-section-label" id="goals-section-done">${t("metas.historico_metas_concluidas")}</div>
    <div class="goals-grid" id="goals-grid-done"></div>
  `;

  container.querySelector("#goals-add-btn").addEventListener("click", openCreateGoalModal);

  await refreshGoals();
  if (montagem !== minha) return; // desmontada durante a carga

  maybeStartMetasTips();
  unsubscribeProfile = store.subscribe("profile", () => maybeStartMetasTips());

  // etapa 6: expõe o replay pro botão de ajuda global (screen-tips-registry.js)
  currentReplayFn = () => replayMetasTips();
  registerScreenTipsReplay(currentReplayFn);
}

export function unmount() {
  cancelActiveTipSequence();
  clearScreenShortcuts(shortcutsToken);
  shortcutsToken = null;
  unsubscribeProfile?.();
  unsubscribeProfile = null;
  if (currentReplayFn) clearScreenTipsReplay(currentReplayFn);
  currentReplayFn = null;
  closeGoalModal();
  closeContributeModal();
  montagem++;
  containerEl = null;
  goals = [];
  openProgressGoalIds = new Set();
}