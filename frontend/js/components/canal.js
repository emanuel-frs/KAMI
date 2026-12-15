/**
 * components/canal.js — de onde veio este Kami (LOJA-02).
 *
 * "loja": Kami Desktop, o pacote da Microsoft Store — quem atualiza é a
 * Store (sem o aviso de versão nova pelo GitHub), a desinstalação é por
 * configurações do Windows › aplicativos e apaga os dados, e não há
 * atalho Kami.lnk pra pintar com a cor. "direto": todo o resto (.exe,
 * .deb, .rpm, AppImage, AUR) e o navegador de dev.
 *
 * O Rust responde (src-tauri/src/pacote.rs::app_canal); `carregarCanal()`
 * roda uma vez no boot, antes das telas que dependem dele.
 */
let canal = "direto";

export async function carregarCanal() {
  try {
    if (window.__TAURI__?.core?.invoke) canal = (await window.__TAURI__.core.invoke("app_canal")) || "direto";
  } catch {
    canal = "direto"; // Rust de antes do LOJA-02, ou sem o comando: o de sempre
  }
  return canal;
}

export const daLoja = () => canal === "loja";
