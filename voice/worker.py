"""One offline VieNeu engine per Nest process. Only setup may download weights."""
import base64
import io
import json
import os
import sys
from pathlib import Path

setup = "--setup" in sys.argv
cache = Path(__file__).resolve().parents[1] / ".voice-models"
os.environ.update(
    HF_HOME=str(cache),
    HF_HUB_DISABLE_TELEMETRY="1",
    HF_HUB_DISABLE_IMPLICIT_TOKEN="1",
    HF_HUB_DISABLE_SYMLINKS_WARNING="1",
    HF_HUB_OFFLINE="0" if setup else "1",
    GRADIO_ANALYTICS_ENABLED="False",
)
# Reserve stdout for line-delimited messages, including during SDK imports.
output, sys.stdout = sys.stdout, sys.stderr
import soundfile as sf
import numpy as np
from vieneu import Vieneu

engine = Vieneu(backend="onnx")
sample_rate = engine.sample_rate


def synthesize(text, voice):
    audio = engine.infer(text, voice=voice)
    # Keep a short lead-in for soft consonants, trimming only initial silence.
    active = np.flatnonzero(np.abs(audio) >= 0.001)
    if not active.size:
        raise ValueError("Empty speech")
    audio = audio[max(0, active[0] - sample_rate // 50):]
    wav = io.BytesIO()
    sf.write(wav, audio, sample_rate, format="WAV", subtype="PCM_16")
    return wav.getvalue()


if setup:
    print(f"VieNeu · {len(engine.list_preset_voices())} giọng có sẵn")
    result = synthesize("Chào bạn, chúng mình cùng bắt đầu câu chuyện nhé!", "Ngọc Linh")
    print(f"VieNeu OK · {engine.sample_rate} Hz · {len(result)} bytes")
    (cache / "ready").touch()
else:
    for line in sys.stdin:
        try:
            item = json.loads(line)
            wav = synthesize(item["text"], item["voice"])
            reply = base64.b64encode(wav).decode("ascii")
        except Exception as error:
            print("VieNeu:", type(error).__name__, file=sys.stderr)
            reply = "error"
        print(reply, file=output, flush=True)
