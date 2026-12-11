# Handoff: games for the Waveshare ESP32-S3-Matrix

Goal: one Arduino sketch (or PlatformIO project) with a menu of tilt games for the
Waveshare ESP32-S3-Matrix. Start from TiltSnake.ino (attached below / in this folder).

## Board (from the ESPHome device page for this board; check against Waveshare's docs)
- ESP32-S3FH4R2, 4MB flash, 2MB PSRAM, USB-C power, no battery charger.
- 8x8 WS2812 RGB matrix on GPIO14. Color order likely RGB. Pixel order unverified:
  ESPHome page shows a serpentine mapper with 180° rotation; TiltSnake defaults to
  row-major with SERPENTINE / ROTATE flags and a boot sweep to check.
- QMI8658 IMU on I2C SDA 11 / SCL 12, address 0x6B (fallback 0x6A), INT2 GPIO13.
  TiltSnake reads it with raw registers: WHO_AM_I 0x00 = 0x05, CTRL1 0x02 = 0x40,
  CTRL2 0x03 = 0x16 (±4g, ~125 Hz), CTRL7 0x08 = 0x01, accel data from 0x35 (6 bytes LE).
- Keep brightness low (~20/255); the LEDs are packed tight and get warm.

## Games
1. Snake (done: TiltSnake.ino). Tilt to steer, walls wrap, shake to restart, score as yellow pixels.
2. Tilt sand: colored grains fall toward whichever side is down, hourglass style.
3. Shake dice: shake to roll a 1-6 die face, or a yes/no answer.
4. Tilt maze: roll a dot through a maze to a goal by tilting; a few levels.
5. (Optional) Flip timer: lay face down to start a study timer; grid fills as time runs out.

## Wanted
- A simple menu to pick a game (e.g. tilt left/right to browse, shake or hold to select).
- Settings for pixel order, rotation, color order and tilt direction kept at the top, as in TiltSnake.
- Note: TiltSnake was compiled with stand-in libraries on a PC and its logic tested; it has not run on the real board.
