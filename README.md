# Periastron

Watch a star stretch into a stream of debris as it passes a black hole 10 million times the mass of the Sun.

![A blue star approaching the glowing disk of a black hole](preview.jpg)

## Run it

Download and unzip the [source](https://github.com/zaifnatra/periastron/archive/refs/heads/main.zip). Open `index.html` in a browser with WebGL 2 and hardware acceleration. No build or server required.

- Drag to orbit. Scroll or pinch to zoom.
- Press Space to pause, or scrub the timeline to inspect a moment.
- Open **Controls** to change the closest approach, disk brightness or viewing angle. Select **Director** to follow the star again.

## How it works

The shader traces light paths around a non-rotating black hole using the Schwarzschild null orbit equation. The disk uses procedural textures and approximate Doppler brightening.

The star follows a Newtonian parabolic orbit. At nine Schwarzschild radii, the model releases a set of test particles. It renders the stream with 74,000 points. The readouts track the reference orbit, not individual particles.

This is a visualization, not a prediction. It exaggerates the star’s size and the spread of debris, compresses time, and omits fluid forces and stellar self-gravity.

## Check the simulation

With Node.js and Google Chrome installed, run:

```sh
npm install --no-save --no-package-lock playwright-core@1.53.2
node check.cjs
```
