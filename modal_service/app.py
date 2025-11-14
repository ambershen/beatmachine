import time
import json
import modal

app = modal.App("beat-machine-modal")

image = (
    modal.Image.debian_slim()
)

@app.function(image=image)
@modal.web_endpoint(method="POST")
def transcribe(request):
    return {"text": "voice input"}

@app.function(image=image)
@modal.web_endpoint(method="POST")
def generate_preset(request):
    try:
        data = request.json
    except Exception:
        data = {}
    ts = int(time.time() * 1000)
    preset = {
        "id": f"preset-{ts}",
        "name": "Custom Beat",
        "genre": "rock",
        "tempo": 120,
        "pattern": {
            "kick": [0, 8],
            "snare": [4, 12],
            "hihat": [2, 6, 10, 14]
        },
        "description": "Modal generated preset",
        "keywords": ["rock", "custom", "modal"]
    }
    return preset

@app.function(image=image)
@modal.web_endpoint(method="POST")
def render_audio(request):
    try:
        data = request.json
    except Exception:
        data = {}
    return {"audio_base64": None, "duration_ms": 0}

@app.function(image=image)
@modal.web_endpoint(method="POST")
def orchestrate(request):
    preset = generate_preset(request)
    audio = render_audio(request)
    return {"preset": preset, "audio": audio}

