//! Kami Desktop, o pacote MSIX da Microsoft Store (LOJA-02).
//!
//! Um só `kami.exe` pros dois jeitos de instalar: quem decide se está no
//! pacote é o Windows, em tempo de execução (`GetCurrentPackageFamilyName`).
//! No pacote:
//! - a pasta de dados é a do próprio pacote (`%LOCALAPPDATA%\Packages\
//!   <família>\LocalState\kami`), e não `%APPDATA%\kami`: o Windows desvia
//!   arquivo novo em AppData pra uma área do pacote, mas altera no lugar o
//!   que já existe — o banco de quem já usa o `.exe` seria mexido pelos
//!   dois apps (LOJA-01). A pasta antiga só é LIDA, pela cópia da 1ª
//!   abertura (LOJA-03, backend/app/migracao_exe.py);
//! - `KAMI_CANAL=loja`: sem o aviso de versão nova pelo GitHub (quem
//!   atualiza é a Store);
//! - iniciar com o sistema é a `StartupTask` do manifesto (o `HKCU\…\Run`
//!   gravado de dentro do pacote não vale fora dele);
//! - sem atalhos `Kami.lnk` pra pintar (o Menu Iniciar vem do manifesto) e
//!   o "remover tudo" abre configurações › aplicativos, não o desinstalador
//!   do NSIS.
//!
//! As variáveis de ambiente são postas no começo do `main`, antes de
//! qualquer outra thread, e o backend (filho) herda: `KAMI_DATA_DIR` (se
//! ninguém já tiver definido — o e2e define), `KAMI_CANAL` e
//! `KAMI_ORIGEM_EXE` (a pasta do Kami do `.exe`, pra cópia).

use std::path::PathBuf;
use std::sync::OnceLock;

/// O id da StartupTask no AppxManifest.xml (packaging/msix).
#[cfg(target_os = "windows")]
const ID_INICIO: &str = "KamiInicio";

static FAMILIA: OnceLock<Option<String>> = OnceLock::new();
static DADOS_DE_FORA: OnceLock<bool> = OnceLock::new();

#[cfg(target_os = "windows")]
fn ler_familia() -> Option<String> {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetCurrentPackageFamilyName(tamanho: *mut u32, nome: *mut u16) -> i32;
    }
    const ERROR_INSUFFICIENT_BUFFER: i32 = 122;
    let mut tamanho: u32 = 0;
    // sem pacote: APPMODEL_ERROR_NO_PACKAGE (15700)
    if unsafe { GetCurrentPackageFamilyName(&mut tamanho, std::ptr::null_mut()) } != ERROR_INSUFFICIENT_BUFFER {
        return None;
    }
    let mut nome = vec![0u16; tamanho as usize];
    if unsafe { GetCurrentPackageFamilyName(&mut tamanho, nome.as_mut_ptr()) } != 0 {
        return None;
    }
    let fim = nome.iter().position(|&c| c == 0).unwrap_or(nome.len());
    Some(String::from_utf16_lossy(&nome[..fim]))
}

#[cfg(not(target_os = "windows"))]
fn ler_familia() -> Option<String> {
    None
}

/// A família do pacote (ex.: `emanuel-frs.KamiDesktop_fqvgs3hcvwfqw`), ou
/// None fora dele.
pub fn familia() -> Option<&'static str> {
    FAMILIA.get_or_init(ler_familia).as_deref()
}

/// Identificador do app dentro do pacote (o do .exe é com.kami.app).
pub const IDENTIFICADOR: &str = "com.kami.desktop";

pub fn no_pacote() -> bool {
    familia().is_some()
}

/// `KAMI_DATA_DIR` veio de fora (modo demo, testes), e não do pacote.
pub fn dados_de_fora() -> bool {
    *DADOS_DE_FORA.get_or_init(|| std::env::var_os("KAMI_DATA_DIR").is_some_and(|d| !d.is_empty()))
}

/// Chamado na primeira linha do `main`, ainda sem outras threads.
pub fn preparar_ambiente() {
    let externo = dados_de_fora();
    let Some(familia) = familia() else { return };
    std::env::set_var("KAMI_CANAL", "loja");
    if let Some(roaming) = std::env::var_os("APPDATA") {
        std::env::set_var("KAMI_ORIGEM_EXE", PathBuf::from(roaming).join("kami"));
    }
    if !externo {
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            let pasta = PathBuf::from(local).join("Packages").join(familia).join("LocalState").join("kami");
            std::env::set_var("KAMI_DATA_DIR", pasta);
        }
    }
}

/// `"loja"` (Kami Desktop, da Microsoft Store) ou `"direto"` (`.exe`,
/// pacotes do Linux, AppImage) — o frontend ajusta as telas.
#[tauri::command]
pub fn app_canal() -> &'static str {
    if no_pacote() {
        "loja"
    } else {
        "direto"
    }
}

// ── iniciar com o sistema: StartupTask ──────────────────────────────────
//
// WinRT numa thread própria (MTA): os comandos síncronos do Tauri rodam na
// thread da janela (STA), onde esperar uma operação assíncrona do WinRT
// pode travar.

#[cfg(target_os = "windows")]
fn em_thread<T: Send + 'static>(f: impl FnOnce() -> Result<T, String> + Send + 'static) -> Result<T, String> {
    std::thread::spawn(f).join().map_err(|_| "o windows não respondeu".to_string())?
}

#[cfg(target_os = "windows")]
fn tarefa() -> Result<windows::ApplicationModel::StartupTask, String> {
    windows::ApplicationModel::StartupTask::GetAsync(&windows::core::HSTRING::from(ID_INICIO))
        .and_then(|op| op.join())
        .map_err(|e| format!("início com o sistema indisponível: {}", e.message()))
}

/// A StartupTask está ligada? (a pessoa pode ter mudado em configurações
/// do Windows › aplicativos › inicialização)
#[cfg(target_os = "windows")]
pub fn inicio_ligado() -> Result<bool, String> {
    use windows::ApplicationModel::StartupTaskState;
    em_thread(|| {
        let estado = tarefa()?.State().map_err(|e| e.message().to_string())?;
        Ok(estado == StartupTaskState::Enabled || estado == StartupTaskState::EnabledByPolicy)
    })
}

#[cfg(target_os = "windows")]
pub fn definir_inicio(ligar: bool) -> Result<(), String> {
    use windows::ApplicationModel::StartupTaskState;
    em_thread(move || {
        let t = tarefa()?;
        if !ligar {
            return t.Disable().map_err(|e| e.message().to_string());
        }
        // em app desktop não abre diálogo: liga se a pessoa não tiver
        // desligado pelo Windows; se desligou, só ela religa por lá
        let estado = t.RequestEnableAsync().and_then(|op| op.join()).map_err(|e| e.message().to_string())?;
        match estado {
            StartupTaskState::Enabled | StartupTaskState::EnabledByPolicy => Ok(()),
            StartupTaskState::DisabledByUser => Err(
                "o início com o sistema foi desligado nas configurações do windows. ligue em configurações › aplicativos › inicialização (kami desktop).".to_string(),
            ),
            _ => Err("o windows não deixou ligar o início com o sistema (política do computador).".to_string()),
        }
    })
}

/// Aberto pela StartupTask no login (o equivalente ao `--oculto`: a
/// StartupTask não passa argumentos).
#[cfg(target_os = "windows")]
pub fn iniciado_pelo_sistema() -> bool {
    use windows::ApplicationModel::Activation::ActivationKind;
    if !no_pacote() {
        return false;
    }
    em_thread(|| {
        let args = windows::ApplicationModel::AppInstance::GetActivatedEventArgs().map_err(|e| e.message().to_string())?;
        Ok(args.Kind().map_err(|e| e.message().to_string())? == ActivationKind::StartupTask)
    })
    .unwrap_or(false)
}

#[cfg(not(target_os = "windows"))]
pub fn inicio_ligado() -> Result<bool, String> {
    Ok(false)
}

#[cfg(not(target_os = "windows"))]
pub fn definir_inicio(_ligar: bool) -> Result<(), String> {
    Err("só existe no pacote do windows".to_string())
}

#[cfg(not(target_os = "windows"))]
pub fn iniciado_pelo_sistema() -> bool {
    false
}

#[cfg(all(test, not(target_os = "windows")))]
mod testes {
    use super::*;

    #[test]
    fn fora_do_windows_nunca_e_pacote() {
        assert!(!no_pacote());
        assert_eq!(app_canal(), "direto");
        assert_eq!(inicio_ligado(), Ok(false));
        assert!(!iniciado_pelo_sistema());
    }
}
