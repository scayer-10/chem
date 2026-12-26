# "Train as a ___ for the Day": series brief

Started 2026-12-26. Working title. Status: idea stage. Nothing below is designed or built yet except Night Shift.

## The teacher's vision
- Students spend a "day in training" at a real workplace that uses chemistry. They should feel immersed in the place and meet careers they do not know exist.
- A guide, a master in the field who knows everything, gives a **tour**: what each area is and what happens at each stage. Then students **try each job** in a short hands-on activity.
- Creative license is fine. No one person really does every job.
- **Magic School Bus style:** the guide says "Come on! Let's go!" and students shrink to the particle level, then return to normal size. They see each idea at the **macroscopic level and the particle level**.
- Students must truly understand the system **before** any full simulation or game.

## First activity: Nuclear Power Plant Engineer for the Day (3-2 Fission & Fusion)
Sequence as she described it:
1. **Macro.** Inspect pellets and load or reject them (she liked this). Build fuel rods, then fuel assemblies. Line up and drop the assemblies into the core (she loved this).
2. **Shrink: the core.** Swim in the water with fission happening all around. The temperature is rising, so it is "time to leave to go see how the engineers prevent the water from overheating."
3. **Macro: the controls.** Learn what control rods do and what Loop 1 is for. See what happens inside the core when the engineer lowers the rods.
4. **Shrink: Loop 1, lazy river style.** Cute boxes labeled E are picked up from the core and carried to Loop 2. Some, not all, of the E is released, passes through the pipe walls and is picked up by Loop 2 water. First lap: observe. Then a **mini game**: pull E boxes from the core, give them to Loop 1 water molecules, and unload them near Loop 2. It must go faster at peak demand or when control rods are raised.
5. **Macro: control room.** Learn Loop 2, turbine, generator, condenser.
6. **Shrink: be the condenser.** Steal E from steam after the turbine. **Mini game**: take too little and the water cannot return ready to absorb more, so E builds up in both loops.
7. **Macro.** See how real people monitor Loop 2, the generator and the rest.
8. **Later:** Night Shift is the final challenge, after some tweaks.

## Second example: nuclear medicine
Act as a technician or nurse and read the doctor's notes. Inject a patient with the right amount of radioisotope. Shrink, ride through the arm, reach the tumor cell and emit radiation. Grow back and monitor the cameras picking up gamma.

## Activity bank (her ideas)
- Food chemist
- Recycling plant
- Making and controlling ice at an NHL rink
- Dating artifacts from a dig site
- Designing and constructing bicycle frames
- Developing new ice cream flavors
- Nuclear imaging tests on patients

## Builder notes (Claude's suggestions, not her decisions)
- Reuse from `3-2/v1/night-shift.html`: pellet inspection, assembly building, crane drop, core fission view, steam generator, turbine, condenser and town views, Completion Code and results sending.
- Night Shift was judged too much for students without this training first. Teach one control or idea at a time.
- Loop 2 water returns from the condenser to the steam generator, where it meets Loop 1. The loops never mix. E boxes cross the wall; water does not.
- E boxes stand for thermal energy. Loop 1 water keeps most of its boxes each lap, so never show it empty.
- Nuclear medicine: cameras detect gamma. Beta radiation does most of the damage to tumor cells. Some isotopes, such as I-131, give off both.
- Design the shared parts (guide, shrink and grow transition, macro and particle views, E boxes) so later activities can reuse them.
- Results sheet: `tools/results-sheet-Code.gs` in this repo rejects v2 Completion Codes. Check the deployed version before relying on results.
