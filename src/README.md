# src

The program. No build step: open index.html or serve this folder.

- index.html          the page
- css/style.css       styles
- js/core/colours.js  palettes, natural hair and skin, the shade rules
- js/parser/lexicon.js  the words that work, grouped by class, plus synonyms
- js/parser/parser.js   tier 1: text to commands (spawn, set, move, act)
- js/engine/world.js    entities, placement, rules, tasks that carry out commands
- js/stage/rigs.js      paper-doll joint positions for each pose (no drawing)
- js/stage/renderer.js  the canvas drawing in the flat cutout look
- js/app.js             the page controller: typing, story list, word wall, replay, saving

Every file attaches to the global SM object so the same files run in the
browser and in Node (tests/run.js).
