"""Instalación opcional y aislada de Piper para el lanzador de Windows."""
from hashlib import sha256
from pathlib import Path
from subprocess import run
from urllib.request import urlopen
from venv import EnvBuilder

base = Path(__file__).resolve().parent
env = base / "voz-local"
name = "es_MX-ald-medium.onnx"
url = "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_MX/ald/medium/"
checks = {
    name: "6ca4b9bc22b3fa19792c212822186fa0f34cb73c1bdced6be83e4038aa946e10",
    name + ".json": "94bd0137c7736b2b13ec5c04943e4a0a121b2793ad4bf20c64d625365839edc9",
}

if __name__ == "__main__":
    EnvBuilder(with_pip=True).create(env)
    python = env / "Scripts" / "python.exe"
    run([python, "-m", "pip", "install", "--only-binary=:all:", "piper-tts==1.9.1"], check=True)
    for file, digest in checks.items():
        with urlopen(url + file, timeout=120) as response:
            data = response.read(70000000)
        if sha256(data).hexdigest() != digest:
            raise ValueError("Descarga incompleta o modelo modificado")
        (env / file).write_bytes(data)
    run([python, "-X", "utf8", "-m", "piper_tts", "-m", env / name, "-f", env / "prueba.wav"],
        input="Voz de prueba.".encode(), check=True)
    (env / "lista").touch()
    print("Voz lista. Reinicia el motor.")
