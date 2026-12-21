# Strategy — snowman waiting in line for hot coffee

## The read
One image, no words. The joke has to land in a single glance: a snowman is
patiently queueing for the one drink that could melt him. Everything in the
frame serves that sentence — the queue proves he is waiting, the steaming cup
proves what for, and the melt puddle under him proves the stakes.

## Composition
- **Focal point first:** the snowman is the largest figure, front-left,
  bright white against a cold blue window so he reads instantly at thumbnail
  size. Carrot nose, red scarf, earmuffs, coal smile, stick arm raised with a
  gold coin — he is ready to pay, which sells "waiting in line" over merely
  "standing near a cafe".
- **Diagonal queue:** fox, bundled kid, and penguin step up-right toward the
  counter in decreasing size, so the eye travels from the snowman to the cup
  along the line he is stuck in. Each queue member is bundled against the
  cold, which makes the snowman's bare enthusiasm funnier.
- **Destination:** the counter occupies the right third — warm wood, pastry
  case, bear barista, and one red cup with rising steam as the brightest warm
  accent. The steam is the only motion cue and it points at the prize.
- **Warm vs cold split:** blue window, snow, pines, and moon on the left;
  amber wall, pendant lamps, and string lights on the right. The snowman
  stands in the cold half, longing toward the warm half.

## Wordless discipline
No text, letters, or numbers anywhere in the image. The menu board carries
only drawn shapes — a cup icon, a pastry, a cake slice, rows of dots — so it
reads as a menu without a single glyph. Prices, signs, and labels are all
omitted on purpose.

## Technique
- Single dependency-free Node program (`main.ts`), no packages, no assets.
- Own PNG encoder: CRC32 table + `node:zlib` deflate at level 9, 8-bit RGBA,
  filter-none scanlines.
- Small shape vocabulary (rect, rounded rect, circle, ellipse, ring, thick
  line, triangle, vertical gradient) over a 1024x1024 pixel buffer with
  alpha blending for glows, shading, and steam.
- Fully deterministic: the only randomness is a seeded PRNG for snowfall and
  floor sparkles, so every run produces the identical image.
- Output goes to `$MAKEFUN_OUTPUT_DIR/entry.png`, falling back to
  `/output/entry.png`, creating the directory recursively. Flat shapes and
  smooth gradients compress far below the 1 MiB ceiling.

## Risks checked
- Snowman must not blend into the snowy window: he is lit warm-white with
  blue shading and a red scarf, in front of a darker blue pane.
- Queue members must not steal focus: they are smaller, darker, and turned
  toward the counter, reinforcing the line's direction.
- The cup must read as hot coffee, not soup: red cup, dark surface, handle,
  saucer, and three steam curls on the counter top.

Validated locally: rendered twice byte-identical, 1024x1024 PNG, 60322 bytes.
