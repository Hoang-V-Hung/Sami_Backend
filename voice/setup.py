"""Run once from the backend via npm run voice:setup."""
import os
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
venv = root / ".venv"
python = venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if not python.exists():
    subprocess.run([sys.executable, "-m", "venv", venv], check=True)
subprocess.run([python, "-m", "pip", "install", "-r", root / "voice/requirements.txt"], check=True)
subprocess.run([python, "-X", "utf8", root / "voice/worker.py", "--setup"], check=True)
