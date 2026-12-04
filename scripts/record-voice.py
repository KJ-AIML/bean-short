"""Create 24 kHz mono speech and character-position timings with local Kokoro."""

import json
import os
import sys
import wave
from pathlib import Path

import numpy as np
import torch
from kokoro import KModel, KPipeline
from spacy.util import is_package


RATE = 24000


def utf16_offsets(text):
    offsets = [0]
    for char in text:
        offsets.append(offsets[-1] + (2 if ord(char) > 65535 else 1))
    return offsets


def main(work, weights, style):
    if not is_package('en_core_web_sm'):
        raise RuntimeError('The offline Kokoro environment needs the installed English spaCy model en_core_web_sm.')
    torch.set_num_threads(min(os.cpu_count() or 2, 4))
    torch.set_num_interop_threads(1)
    model = KModel(repo_id='hexgrad/Kokoro-82M', config=str(weights.with_name('config.json')), model=str(weights)).eval()
    pipeline = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M', model=model)
    request = json.loads((work / 'request.json').read_text(encoding='utf-8'))
    timings = []
    for index, text in enumerate(request['lines']):
        offsets = utf16_offsets(text)
        cursor = 0
        samples = 0
        marks = []
        # Treat a pasted script literally. Its brackets and parentheses are narration.
        _, tokens = pipeline.g2p(text, preprocess=False)
        with wave.open(str(work / f'{index}.wav'), 'wb') as output:
            output.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
            for result in pipeline.generate_from_tokens(tokens, voice=str(style), speed=1.04 * request['pace']):
                audio = result.audio.detach().cpu().numpy().reshape(-1)
                for token in result.tokens:
                    start = text.find(token.text, cursor)
                    if start < 0:
                        continue
                    cursor = start + len(token.text)
                    if token.start_ts is None or token.end_ts is None:
                        continue
                    marks.append([offsets[start], offsets[cursor], samples / RATE + token.start_ts, samples / RATE + token.end_ts])
                output.writeframesraw((np.clip(audio, -.9999, .9999) * 32767).astype('<i2').tobytes())
                samples += len(audio)
        if not samples:
            raise ValueError(f'The narrator could not voice shot {index + 1}. Include an English word in the narration.')
        timings.append(marks)
    (work / 'marks.json').write_text(json.dumps(timings), encoding='utf-8')


if __name__ == '__main__':
    main(*(Path(value) for value in sys.argv[1:]))
