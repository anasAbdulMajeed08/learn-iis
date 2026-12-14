# Artwork

The built-in image generation tool created the artwork. The website uses WebP copies in `public/art`.

## server.webp

Use case: stylized-concept
Asset type: wide panoramic background illustration for a premium dark website. Create a high-end 3D product render in very wide landscape 2.35:1. The subject is one imposing futuristic server stack, like an exploded model of three separate wide chunky shallow black square compute units floating a small distance above one another. Three individual beautiful server blades. Positioned just right of center at x=59%, centered vertically. Entire stack completely in the picture with margin above and below. It fills about 78 percent of image HEIGHT, drawing attention with exceptional contrast. Seen in a dramatic elevated three-quarter isometric view looking down at the top and the front and right sides. Visible corner pointing towards the viewer. Wide, sophisticated rectangular black smoked glass and satin titanium dark graphite chassis with crisp chamfered edges, intricate grilles, fine radiator fins, side details, rows of tiny status LEDs and a few ports on the fronts. Brilliant electric yellow-green acid lime luminous, straight light strips along some edges of each blade and reflected bright lime light BETWEEN the layers. On the top face an inset, slightly raised dark glossy metal square with a single flat bright chartreuse four-square Windows symbol in perspective at its center. Premium industrial design, hyperrealistic Octane render, studio silver reflections on black metal, cinematic ambient occlusion and controlled lime light bloom. Strong dimensionality, elegant.
Scene: stack hovers above an expansive near-black charcoal circuit board ground fading into solid nearly black at the edges. Beautiful few glowing fine neon lime straight circuit traces radiating outward from under the server, bending at precise 45 degree angles all around, some ending in tiny luminous square chips; sparse micro lime pixel particles and dim fine isometric grid lines in the dark empty space. Thin intricate electronics, lots of black. Everything recedes into dark. Composed like an expensive tech magazine cover. Black, silver and vibrant acid lime only, NO teal or blue. No text, no numerals, no UI, no labels, no watermark, no people, no extra servers, no big cables.

## sheet-1.webp, sheet-2.webp and sheet-3.webp

Each sheet used this shared prompt followed by its four subjects.

Use case: stylized-concept
An impeccably precise icon set, 2 by 2 contact sheet on a solid near-black background. Wide landscape 16:9 canvas. Four separate different 3D illustrations, two by two, with balanced equal negative space around each. Each illustration centered in the exact center of its own wide quadrant. NO borders, no central lines or frames, absolutely NO text. Each object fills only 67% of the HEIGHT of its quadrant. Keep edges empty black.
Art direction: Very striking luminous, precision engineered, 3D glass technology icons made from tinted, translucent dark crystal glass with brightly glowing razor-thin neon edge outlines and high-tech wireframe details. Sophisticated isometric angled industrial 3D product illustrations as if from a sci-fi holographic CAD workbench. Each object is richly detailed, including fine internal contours and textured transparent surfaces, beautiful refractions, white specular edge highlights, saturated rich tinted glass, looks expensive and tactile. Each hovers just above a very faint dark matching fine line isometric grid floor and a little soft pool of colored reflected light under each object fading into black. A few tiny glowing particles in the air. Fill the scene with rich depth, detail and dimension. Corners pure black. Nothing too busy, no platforms, no background decoration beyond the specified grid, no words, no letters or numbers.
Four subjects, one centered inside each quadrant:

### sheet-1.webp

TOP LEFT: fluorescent yellowish lime green 3D computer server stack made of 3 shallow server units stacked up, each with glowing LED lights, a few ports on the fronts, translucent top.
TOP RIGHT: beautiful vivid violet-purple two intermeshing upright thick mechanical gears of very different sizes at a slight angle to the viewer, small one on right.
BOTTOM LEFT: bright electric cyan-blue network globe, spherical 3D globe wireframe made of latitude and longitude lines with glowing connected nodes on surface and a thin ring orbiting it.
BOTTOM RIGHT: glowing tangerine orange 3D icon of 3 large and distinct square glass layers vertically separated floating above each other, like an exploded stack of 3 bright orange glass planes.

### sheet-2.webp

TOP LEFT: luminous lime green upright file document with folded corner and thin lines representing writing, a little adjustment slider icon at its foot.
TOP RIGHT: luminous vivid purple-violet horizontal series of three separated upright server filter panels with an illuminated beam passing through.
BOTTOM LEFT: brilliant cyan blue upright security shield with checkmark in center.
BOTTOM RIGHT: brilliant orange heavy upright padlock with a keyhole.

### sheet-3.webp

TOP LEFT: luminous lime green two parallel 3D block arrows pointing in opposite directions.
TOP RIGHT: luminous vivid purple violet magnifying glass on a tilt over a document with a folded corner.
BOTTOM LEFT: brilliant cyan blue speedometer gauge with needle and tick marks.
BOTTOM RIGHT: brilliant tangerine orange desktop terminal console window with large right facing chevron and short underscore prompt.


## profile.webp

A single striking avatar emblem for a space-themed learning platform. Square graphic. Close up portrait of a cool futuristic astronaut from upper shoulders up, three-quarter view facing a little towards the left, with an oversized round classic near-black glass space helmet visor with subtle brilliant neon lime light reflections and a thin gleaming white crescent highlight, detailed bone-white and gray helmet shell, black and white spacesuit. Retro screen print comic illustration style, dark thick black ink outlines, very crisp vector-like shapes. Against solid pastel bright chartreuse lime background. Centered head, with the whole helmet visible and filling most of the frame. No visible face, no text, no logos, no other elements.

## Windows Playground

The desktop wallpaper is an original layered gradient calculated offline by [desktop-art.mjs](../scripts/desktop-art.mjs). Its output is stored as `public/art/desktop.webp`. Only regenerating the artwork needs the `cwebp` command. The background stays static while the desktop is open. [Icons.jsx](../src/sandbox/Icons.jsx) combines hand-authored SVG shapes and Lucide icons for the desktop and taskbar.

## Launch illustration

[The server assembly](../src/launch/server.svg) is drawn in SVG and embedded at build time. Three illuminated chassis, metal vents, a circuit pattern and activity lights share the destination accent color. [The launch styles](../src/launch/screen.css) handle movement and the static reduced-motion view.
