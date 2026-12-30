import base64
import json
import sys
import time
import urllib.request

OUT_DIR = sys.argv[1]
API = "http://127.0.0.1:7860/sdapi/v1/txt2img"

SCENE = (
    "A side-view stage scene for a children's story app, everything on one flat ground line like a theatre stage, "
    "plain pale sky background, no text. From left to right: a small white wooden house, a girl named Mina with brown braids "
    "in a yellow dress standing by a white picket fence, a boy named Tomas in a red striped shirt and blue shorts walking "
    "toward a round green apple tree, a bright red apple on the ground under the tree, a cheerful brown dog named Pip sitting, "
    "a plain cardboard box, a grey rock, and a single tall sunflower. Simple, friendly, clear shapes, bright but natural colours, "
    "each object separate and easy to read, suitable for children aged 5 to 10."
)

STYLES = [
    (
        "1_flat_cutout",
        "Flat paper cutout illustration style, clean vector shapes, bold simple outlines, flat colour fills with one soft "
        "drop shadow under each piece, like layered coloured paper, modern children's educational app art. ",
    ),
    (
        "2_retro_pixel",
        "Retro 16-bit pixel art style, chunky visible square pixels, limited bright palette, crisp sprite edges, "
        "side-scrolling video game stage, nostalgic early computer game look, no anti-aliasing. ",
    ),
    (
        "3_painted_storybook",
        "Soft watercolour children's picture book illustration style, gentle paper texture, loose pencil lines under "
        "translucent washes, warm afternoon light, classic storybook feel. ",
    ),
]

NEGATIVE = "text, letters, words, watermark, signature, photo, photorealistic, 3d render, blurry, extra limbs, deformed, nsfw"

for name, style in STYLES:
    payload = {
        "prompt": style + SCENE,
        "negative_prompt": NEGATIVE,
        "steps": 30,
        "cfg_scale": 4,
        "sampler_name": "Euler",
        "scheduler": "Simple",
        "width": 1216,
        "height": 704,
        "seed": 20261230,
        "batch_size": 1,
        "n_iter": 1,
    }
    started = time.time()
    request = urllib.request.Request(API, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=900) as response:
        result = json.loads(response.read().decode("utf-8"))
    image_b64 = result["images"][0]
    png_path = OUT_DIR + "/style_" + name + ".png"
    with open(png_path, "wb") as handle:
        handle.write(base64.b64decode(image_b64))
    with open(OUT_DIR + "/style_" + name + ".txt", "w", encoding="ascii") as handle:
        handle.write(payload["prompt"] + "\n\nNegative: " + NEGATIVE + "\n\nSettings: 30 steps, CFG 4, Euler Simple, 1216x704, seed 20261230\n")
    print(name, "done in", round(time.time() - started), "s ->", png_path)
