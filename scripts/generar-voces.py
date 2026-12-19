"""Herramienta opcional de autoría. El juego y Vercel consumen el WAV ya creado."""
import json
from pathlib import Path
import sys
import wave

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

FRASES = [
    "¡Uy, qué peste!", "¡Ay, no!", "¡Me vengaré!", "¡Ahora verás!", "¡Ya vas a ver!",
    "Apagón", "Ventiladores a tope", "Suelo enjabonado", "Invasión de gatos",
    "Gravedad cero", "Lluvia de corazones", "¡La abuela se quitó la chancleta!",
]


def generar(modelo):
    voz = PiperVoice.load(modelo)
    frecuencia = voz.config.sample_rate
    opciones = SynthesisConfig(length_scale=1.08, noise_scale=0.4, noise_w_scale=0.25)
    marcas = {}
    carpeta = Path(__file__).resolve().parents[1] / "audio"
    with wave.open(str(carpeta / "voces.wav"), "wb") as salida:
        salida.setparams((1, 2, frecuencia, 0, "NONE", ""))
        for texto in FRASES:
            partes = voz.synthesize(texto, syn_config=opciones)
            muestras = np.concatenate([p.audio_float_array for p in partes])
            indices = np.flatnonzero(np.abs(muestras) > 0.008)
            inicio = max(0, indices[0] - frecuencia // 20)
            fin = indices[-1] + frecuencia // 10
            frase = muestras[inicio:fin]
            marcas[texto] = [round(salida.tell() / frecuencia, 5), round(len(frase) / frecuencia, 5)]
            salida.writeframes((frase * 30000).astype("<i2").tobytes())
            salida.writeframes(bytes(2 * (frecuencia // 15)))
    (carpeta / "voces.json").write_text(
        json.dumps(marcas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    generar(sys.argv[1])
