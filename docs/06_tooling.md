# Tooling

What is used to make the program and its art, and the rules around each.

## Forge Neo (Stable Diffusion WebUI, local, 127.0.0.1:7860)
- Used for concept renders and style tests only. Version 1 art is vector
  parts, not generated pictures.
- Shared with Dave's other sessions. Never send it a job while another
  session (usually a Wildcards 2027 lead) is using it. That session sends
  a message when it is done. Do not poll the API to find out.
- Dave's rules for handling Forge (relayed by Wildcards 2027 Lead 414,
  2026-12-30):
  1. Is it running? Check that http://127.0.0.1:7860/sdapi/v1/progress
     answers, or that the sd-webui-Forge-Neo console is in the process
     list. If either shows Forge, it is running: never start a second copy.
  2. Starting it: only if neither shows Forge, open Dave's desktop shortcut
     E:\!Desktop\sd-webui-Forge-Neo.lnk (for example with
     Start-Process explorer.exe -ArgumentList '"E:\!Desktop\sd-webui-Forge-Neo.lnk"').
     It is ready only when the console prints 127.0.0.1:7860 and the web
     page has loaded, not just when the port answers.
  3. In use? Before every batch check three things: the progress endpoint
     (a running or queued job means busy), GPU load (high load means Dave
     or another program is rendering), and the console (steps scrolling
     means a render is running). If any shows use, send nothing. If Dave is
     using it, wait. If another Claude session is using it, agree a turn
     with that session first.
  4. One request at a time, no retries, no polling loops. Do not change
     Forge's settings: send no override_settings, or put back anything you
     change.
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
