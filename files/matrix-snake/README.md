# TiltSnake for the Waveshare ESP32-S3-Matrix

Snake on the built-in 8x8 RGB matrix, steered by tilting the board (QMI8658 accelerometer).

## Upload (Arduino IDE)
1. Boards Manager: install "esp32" by Espressif.
2. Library Manager: install "Adafruit NeoPixel".
3. Board: "ESP32S3 Dev Module". Flash size: 4MB. USB CDC On Boot: Enabled.
4. Open TiltSnake/TiltSnake.ino and upload. If it won't upload, hold BOOT while plugging in USB.

## Play
- Hold it how you want to play during the 3 green pulses; that angle becomes level.
- Tilt to steer, eat the blinking red dot. Walls wrap around (WRAP_WALLS).
- Crash: snake flashes red, then score shows as yellow pixels. Shake to restart.

## If something looks off
- Blue boot dot zigzags: set SERPENTINE true. Starts in the wrong corner: change ROTATE.
- Red and green swapped: COLOR_ORDER NEO_GRB.
- Steering goes the wrong way: set SERIAL_DEBUG true, watch Serial Monitor at 115200 while tilting, then flip SWAP_XY / INVERT_X / INVERT_Y.
- Red X on boot: the IMU wasn't found on I2C (SDA 11, SCL 12, address 0x6B or 0x6A).
- Keep BRIGHTNESS low (default 20); the LEDs sit close together and get warm.

Pins come from the ESPHome device page for this board, not Waveshare's own docs.
Tested: compiled with stand-in libraries on a PC and the game logic checked (steering, no reversing, self-crash, tail chase, shake restart). Not yet flashed to real hardware.
