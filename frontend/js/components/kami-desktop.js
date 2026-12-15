/**
 * components/kami-desktop.js — o aviso do 1º uso do Kami Desktop, o
 * pacote da Microsoft Store (LOJA-03, P-198/P-199).
 *
 * Uma vez só (o backend guarda em migracao-exe.json, na pasta de dados):
 * - se os dados vieram do Kami do .exe: que vieram, e que o antigo continua
 *   instalado com os dados dele intactos (dá pra desinstalar pelo Windows);
 * - sempre: desinstalar o Kami Desktop APAGA os dados dele (é o padrão dos
 *   apps da Store; P-199) — e a saída é a pasta extra das cópias
 *   automáticas (CONF-08), que fica fora do app e sobrevive. Sem ela
 *   escolhida, o botão leva direto pra configurações › backup.
 */
import { getMigracaoExe, marcarBoasVindasLoja } from "../api/sistema.js";
import { getBackups } from "../api/backups.js";
import { openConfiguracoesModal } from "../modals/configuracoes-modal.js";
import { daLoja } from "./canal.js";
import { escapeHtml } from "./format.js";
import { t } from "../i18n.js";

export async function avisoKamiDesktop() {
  if (!daLoja()) return;
  let estado;
  try {
    estado = await getMigracaoExe();
  } catch {
    return;
  }
  if (!estado?.ativa || estado.boas_vindas_vista) return;
  let pasta = null;
  try {
    pasta = (await getBackups()).pasta_extra;
  } catch {
    /* sem a lista: sugere escolher */
  }

  const el = document.createElement("div");
  el.className = "modal-backdrop open";
  el.id = "kami-desktop-aviso";
  el.innerHTML = `
    <div class="modal narrow" role="dialog" aria-modal="true" aria-labelledby="kd-titulo">
      <div class="modal-head"><span id="kd-titulo">${t("kami_desktop.titulo")}</span></div>
      <div class="modal-body">
        ${estado.estado === "feita" ? `<p class="em-message">${t("kami_desktop.copiado")}</p>` : ""}
        <p class="em-message"><strong>${t("kami_desktop.desinstalar_apaga")}</strong></p>
        <p class="em-message">${pasta ? t("kami_desktop.pasta_extra_ok", { pasta: escapeHtml(pasta) }) : t("kami_desktop.sugere_pasta_extra")}</p>
        <div class="form-actions">
          ${pasta ? "" : `<button class="btn sm" data-acao="depois">${t("kami_desktop.agora_nao")}</button>`}
          <button class="btn sm primary" data-acao="ok">${pasta ? t("kami_desktop.entendi") : t("kami_desktop.escolher_pasta")}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el);
  el.querySelector('[data-acao="ok"]').focus();
  const escolha = await new Promise((resolve) => {
    el.querySelector('[data-acao="ok"]').addEventListener("click", () => resolve(!pasta));
    el.querySelector('[data-acao="depois"]')?.addEventListener("click", () => resolve(false));
  });
  el.remove();
  try {
    await marcarBoasVindasLoja();
  } catch {
    /* aparece de novo na próxima abertura — sem prejuízo */
  }
  if (escolha) openConfiguracoesModal("backup");
}
