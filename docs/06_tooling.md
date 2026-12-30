# Tooling

What is used to make the program and its art, and the rules around each.

## Forge Neo (Stable Diffusion WebUI, local, 127.0.0.1:7860)
- Used for concept renders and style tests only. Version 1 art is vector
  parts, not generated pictures.
- Shared with Dave's other sessions. Never send it a job while another
  session (usually a Wildcards 2027 lead) is using it. That session sends
  a message when it is done. Do not poll the API to find out.
- Settings used for the style tests (Moss Image model): 30 steps, CFG 4,
  Euler, Simple scheduler, 1216x704, seed 20261230. Script:
  tools/render_style_examples.py. Prompts are saved beside each picture
  in docs/art-style-examples/.
- Every main creature or person in a prompt gets its own name.

## ArtCraft apps (on Dave's system)
- VectorCraft: drawing the cutout parts and props as SVG.
- AniCraft: trying poses and gaits before they are coded.
- PhotoCraft: cleaning up concept renders, cutting out reference pieces.
- SoundCraft: the character signatures and action stings.
- Reached through the ArtCraft tools (craft_list_apps, craft_find_tools,
  craft_describe_tool, craft_call_tool).

## Blender (on Dave's system)
- Available for rig and animation work where it is easier than code:
  testing a skeleton, baking a gait, rendering a turnaround. Check that it
  is installed and reachable from the command line before the first use
  (not found on the PATH or in Program Files at 2026-12-30; look on the
  other drives or ask Dave with a dialog box).

## Browser and code
- Plain HTML, CSS and JavaScript, no framework, no build step.
- Node for command-line tests of the parser and engine.
- The built-in browser pane in the Claude desktop app for previews.

## Rules for every file written here
- Plain characters only: straight quotes, plain hyphens, ordinary spaces,
  plain line ends. No zero-width characters, BOMs, curly quotes, special
  dashes or tabs in text. Check before saving.
- No marks, comments or commit lines saying the work was made by AI or by
  Claude. No Co-Authored-By lines.
- Keep good results as named variations; never overwrite a good one with
  the next try.
