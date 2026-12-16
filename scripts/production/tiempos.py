"""Instalación opcional y aislada de Whisper para el lanzador de Windows."""
from hashlib import sha256
from pathlib import Path
from subprocess import run
from urllib.request import urlopen
from venv import EnvBuilder

base = Path(__file__).resolve().parent
env = base / "tiempos-local"

url = "https://huggingface.co/Systran/faster-whisper-tiny/resolve/main/"
checks = {
    "tokenizer.json": "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
    "model.bin": "dcb76c6586fc06cbdac6dd21f14cfd129cc4cdd9dce19bf4ffa62e59cbe6e6d1",
    "config.json": "a73a28cdfe1c43ccc7202fa333d1f89c202477271407ae9a7f19afa52039cac8",
    "vocabulary.txt": "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913"
}

if __name__ == "__main__":
    EnvBuilder(with_pip=True).create(env)
    python = env / "Scripts" / "python.exe"
    run([python, "-m", "pip", "install", "--only-binary=:all:", "faster-whisper==1.2.1"], check=True)
    model = env / "model"
    model.mkdir(exist_ok=True)
    for file, digest in checks.items():
        with urlopen(url + file, timeout=120) as response:
            data = response.read(95000000)
        if sha256(data).hexdigest() != digest:
            raise ValueError("Descarga incompleta o modelo modificado")
        (model / file).write_bytes(data)
    run([python, "-c", "import sys; from faster_whisper import WhisperModel; WhisperModel(sys.argv[1],device='cpu',compute_type='int8',local_files_only=True)", model], check=True)
    (env / "lista").touch()
    print("Sincronización preparada. Reinicia el motor.")
