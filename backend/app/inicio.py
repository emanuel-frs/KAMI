"""
Abrir o banco na subida do backend (antes em main.on_startup).

Separado pra rota da cópia do Kami do `.exe` (LOJA-03, app/migracao_exe.py)
poder abrir o banco DEPOIS que a cópia termina, sem importar o main.
"""
import logging

from app import backup_auto, cifra, cifra_troca
from app.database import get_connection, init_db

logger = logging.getLogger(__name__)


def abrir_banco() -> None:
    # SEG-08: banco cifrado sem a chave no cofre → sobe trancado, pedindo
    # o código de recuperação (app/cifra_troca.py)
    try:
        init_db()
    except cifra.SemChave:
        logger.warning("banco cifrado e a chave não está no cofre — esperando o código de recuperação")
        cifra_troca.marcar_sem_chave(True)
        return
    # CONF-08: cópia semanal ao abrir — nunca impede o backend de subir
    try:
        conn = get_connection()
        try:
            backup_auto.copia_semanal_se_precisar(conn)
        finally:
            conn.close()
    except Exception:
        logger.exception("a cópia semanal do banco falhou")
