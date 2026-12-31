# SkyBanner credits

The game, Kolkata scenery, signs, poster, vehicles, rival liveries, drones, synthesized nitro effects and visual effects are original project work under the [project MIT license](LICENSE). Sky FM was created for SkyBanner with OpenAI Sound and looped locally with FFmpeg. See [the shipped notices](public/licenses.txt) for license text, original asset links, authors and edits.

The eleven unbranded [traffic and rival models](ASSET_MANIFEST.md) are original SkyBanner work under MIT. Wheel meshes were authored with Blender. The bodies use custom 3D geometry processed offline with glTF Transform and Meshopt. No external vehicle artwork was used.

## Runtime code and type

- [Three.js](https://github.com/mrdoob/three.js) and its geometry utilities — MIT.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) by Arseny Kapoulkine — MIT. The Three.js distribution supplies the geometry simplifier and the Meshopt decoder for the vehicle GLBs.
- [ktx-parse](https://github.com/donmccurdy/ktx-parse) by Don McCurdy — MIT. The Three.js distribution supplies the KTX2 reader.
- [Rapier 3D](https://github.com/dimforge/rapier.js) — Apache 2.0.
- [Barlow and Barlow Condensed](https://github.com/jpt/barlow) via Fontsource — SIL OFL 1.1.

## Surfaces and skies

[Poly Haven](https://polyhaven.com/license) provides these CC0 assets. Asphalt Track, Bark Willow, Leafy Grass, Weathered Brown Planks, Worn Cracked Plaster and Concrete Wall 004 supply the surface maps. Qwantani Late Afternoon, Sunset and Night and Kloofendal Overcast supply the skies.

The Leafy Grass KTX2 was made from the bundled JPEG with [Pillow](https://github.com/python-pillow/Pillow) 13.0.0 (MIT-CMU) and ktx-parse 2.0.0 (MIT). It contains a vertically flipped 256 px BC1 sRGB image with nine Lanczos-filtered mip levels. The JPEG remains available for browsers without sRGB S3TC support.

## Sound effects

- Engine revs use the existing engine loops. Exhaust, pass, boost and pop accents use original Web Audio synthesis.
- [domasx2 engine loops](https://opengameart.org/content/racing-car-engine-sound-loops) and [looneybits engine start](https://opengameart.org/content/car-engine-start-01) — CC0.
- [Car Tire Squeal Skid Loop](https://opengameart.org/content/car-tire-squeal-skid-loop) by qubodup — [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), downmixed and resampled.
- [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) — CC0. Metal and glass impacts converted to mono WAV.
