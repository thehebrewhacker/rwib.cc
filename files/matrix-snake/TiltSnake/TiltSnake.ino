// TiltSnake: Snake for the Waveshare ESP32-S3-Matrix, steered by tilting the board.
// Board: Waveshare ESP32-S3-Matrix (8x8 WS2812 on GPIO14, QMI8658 IMU on I2C SDA 11 / SCL 12).
// Library: Adafruit NeoPixel (install from Library Manager). No IMU library needed.
//
// How to play:
//   1. Power it on and hold it the way you want to play. That angle becomes "level".
//   2. Tilt toward a side to turn the snake that way. Eat the red dot to grow.
//   3. When you crash, your score shows in yellow (one pixel per point).
//   4. Shake it to play again.

#include <Wire.h>
#include <Adafruit_NeoPixel.h>

// ---------------- Settings you may want to change ----------------
#define LED_PIN        14
#define I2C_SDA        11
#define I2C_SCL        12
#define BRIGHTNESS     20      // 0-255. Keep it low: the LEDs are packed tight and get warm.
#define COLOR_ORDER    NEO_RGB // If red and green look swapped, change to NEO_GRB.
#define SERPENTINE     false   // Set true if the boot sweep zigzags instead of going straight.
#define ROTATE         0       // 0-3: rotates the picture 90 degrees per step.
#define WRAP_WALLS     true    // true: go off one edge, come back on the other. false: walls kill you.

// Tilt direction fixes. Turn on SERIAL_DEBUG, open Serial Monitor at 115200,
// tilt the board and watch the numbers, then flip these until steering feels right.
#define SWAP_XY        false
#define INVERT_X       false
#define INVERT_Y       false
#define SERIAL_DEBUG   false

#define TILT_THRESHOLD 0.22f   // in g. How far you must tilt before the snake turns.
#define SHAKE_G        1.8f    // in g. How hard a shake restarts the game.
#define START_STEP_MS  420     // Starting speed (lower = faster).
#define MIN_STEP_MS    150     // Fastest speed.
#define SPEEDUP_MS     12      // Faster by this much per food eaten.
// ------------------------------------------------------------------

#define W 8
#define H 8
#define N (W * H)

Adafruit_NeoPixel strip(N, LED_PIN, COLOR_ORDER + NEO_KHZ800);

// ---------------- QMI8658 (raw registers) ----------------
static uint8_t imuAddr = 0x6B;
static const uint8_t REG_WHO_AM_I = 0x00, REG_CTRL1 = 0x02, REG_CTRL2 = 0x03,
                     REG_CTRL7 = 0x08, REG_AX_L = 0x35, REG_RESET = 0x60;

static bool imuWrite(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(imuAddr);
  Wire.write(reg);
  Wire.write(val);
  return Wire.endTransmission() == 0;
}

static bool imuRead(uint8_t reg, uint8_t *buf, uint8_t len) {
  Wire.beginTransmission(imuAddr);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((int)imuAddr, (int)len) != len) return false;
  for (uint8_t i = 0; i < len; i++) buf[i] = Wire.read();
  return true;
}

static bool imuBegin() {
  const uint8_t addrs[2] = {0x6B, 0x6A};
  for (uint8_t a : addrs) {
    imuAddr = a;
    uint8_t id = 0;
    if (imuRead(REG_WHO_AM_I, &id, 1) && id == 0x05) {
      imuWrite(REG_RESET, 0xB0);  // soft reset
      delay(20);
      imuWrite(REG_CTRL1, 0x40);  // auto-increment address, little endian
      imuWrite(REG_CTRL2, 0x16);  // accel +-4g, ~125 Hz
      imuWrite(REG_CTRL7, 0x01);  // accel on, gyro off
      delay(20);
      return true;
    }
  }
  return false;
}

// Reads acceleration in g. Returns false if the read failed.
static bool imuAccel(float &x, float &y, float &z) {
  uint8_t b[6];
  if (!imuRead(REG_AX_L, b, 6)) return false;
  const float lsbPerG = 8192.0f;  // +-4g range
  x = (int16_t)(b[0] | (b[1] << 8)) / lsbPerG;
  y = (int16_t)(b[2] | (b[3] << 8)) / lsbPerG;
  z = (int16_t)(b[4] | (b[5] << 8)) / lsbPerG;
  return true;
}

// ---------------- Display ----------------
static uint16_t pixelIndex(uint8_t x, uint8_t y) {
  uint8_t rx = x, ry = y;
  for (uint8_t r = 0; r < (ROTATE & 3); r++) {  // rotate 90 degrees clockwise
    uint8_t t = rx;
    rx = (W - 1) - ry;
    ry = t;
  }
  if (SERPENTINE && (ry & 1)) rx = (W - 1) - rx;
  return ry * W + rx;
}

static void setXY(uint8_t x, uint8_t y, uint32_t c) { strip.setPixelColor(pixelIndex(x, y), c); }

static void fill(uint32_t c) {
  for (uint16_t i = 0; i < N; i++) strip.setPixelColor(i, c);
}

// ---------------- Game state ----------------
struct P { int8_t x, y; };
static P body[N];           // circular buffer, body[head] is the head
static uint8_t head = 0, len = 0;
static P food;
static int8_t dx = 1, dy = 0;        // current heading
static int8_t ndx = 1, ndy = 0;      // heading chosen from tilt, applied on next step
static uint16_t stepMs = START_STEP_MS;
static uint32_t lastStep = 0;
static float baseX = 0, baseY = 0;   // "level" captured at game start
static float fx = 0, fy = 0;         // filtered tilt
enum State { PLAYING, DEAD, WON };
static State state = PLAYING;
static uint32_t stateSince = 0;
static uint8_t score = 0;

static P seg(uint8_t i) {  // i = 0 is head, i = len-1 is tail
  return body[(head + N - i) % N];
}

static bool onSnake(int8_t x, int8_t y, bool ignoreTail) {
  uint8_t count = ignoreTail ? len - 1 : len;
  for (uint8_t i = 0; i < count; i++) {
    P p = seg(i);
    if (p.x == x && p.y == y) return true;
  }
  return false;
}

static void placeFood() {
  if (len >= N) return;
  uint8_t freeCount = N - len;
  uint8_t pick = random(freeCount);
  for (int8_t y = 0; y < H; y++)
    for (int8_t x = 0; x < W; x++)
      if (!onSnake(x, y, false)) {
        if (pick == 0) { food = {x, y}; return; }
        pick--;
      }
}

static void calibrate() {
  float sx = 0, sy = 0;
  int got = 0;
  for (int i = 0; i < 20; i++) {
    float x, y, z;
    if (imuAccel(x, y, z)) { sx += x; sy += y; got++; }
    delay(10);
  }
  if (got) { baseX = sx / got; baseY = sy / got; }
  fx = fy = 0;
}

static void countdown() {
  // Three green pulses so you know when it starts. Hold still: this sets "level".
  for (int i = 3; i > 0; i--) {
    fill(0);
    for (int k = 0; k < i; k++) setXY(2 + k * 2, 3, strip.Color(0, 120, 0)), setXY(2 + k * 2, 4, strip.Color(0, 120, 0));
    strip.show();
    delay(450);
    fill(0); strip.show();
    delay(150);
  }
  calibrate();
}

static void newGame() {
  countdown();
  len = 3; head = 2;
  body[0] = {1, 3}; body[1] = {2, 3}; body[2] = {3, 3};
  dx = ndx = 1; dy = ndy = 0;
  stepMs = START_STEP_MS;
  score = 0;
  placeFood();
  state = PLAYING;
  lastStep = millis();
}

// Turns tilt into a heading. Only the stronger axis counts, and the snake can't reverse into itself.
static void readTilt(float &mag) {
  float x, y, z;
  mag = 1.0f;
  if (!imuAccel(x, y, z)) return;
  mag = sqrtf(x * x + y * y + z * z);
  float tx = x - baseX, ty = y - baseY;
  if (SWAP_XY) { float t = tx; tx = ty; ty = t; }
  if (INVERT_X) tx = -tx;
  if (INVERT_Y) ty = -ty;
  fx = fx * 0.6f + tx * 0.4f;  // smooth out jitter
  fy = fy * 0.6f + ty * 0.4f;
#if SERIAL_DEBUG
  static uint32_t lastPrint = 0;
  if (millis() - lastPrint > 200) {
    lastPrint = millis();
    Serial.printf("tilt x=%+.2f y=%+.2f  |a|=%.2f\n", fx, fy, mag);
  }
#endif
  if (state != PLAYING) return;
  int8_t cx = 0, cy = 0;
  if (fabsf(fx) >= fabsf(fy) && fabsf(fx) > TILT_THRESHOLD) cx = fx > 0 ? 1 : -1;
  else if (fabsf(fy) > TILT_THRESHOLD) cy = fy > 0 ? 1 : -1;
  if ((cx || cy) && !(cx == -dx && cy == -dy)) { ndx = cx; ndy = cy; }
}

static void step() {
  dx = ndx; dy = ndy;
  P h = seg(0);
  int8_t nx = h.x + dx, ny = h.y + dy;
  if (WRAP_WALLS) {
    nx = (nx + W) % W;
    ny = (ny + H) % H;
  } else if (nx < 0 || nx >= W || ny < 0 || ny >= H) {
    state = DEAD; stateSince = millis(); return;
  }
  bool eating = (nx == food.x && ny == food.y);
  if (onSnake(nx, ny, !eating)) {  // the tail moves away this step unless we're growing
    state = DEAD; stateSince = millis(); return;
  }
  head = (head + 1) % N;
  body[head] = {nx, ny};
  if (eating) {
    len++;
    score++;
    if (stepMs > MIN_STEP_MS + SPEEDUP_MS) stepMs -= SPEEDUP_MS; else stepMs = MIN_STEP_MS;
    if (len >= N) { state = WON; stateSince = millis(); return; }
    placeFood();
  }
}

static void drawGame() {
  fill(0);
  bool blink = (millis() / 250) % 2;
  setXY(food.x, food.y, blink ? strip.Color(255, 0, 0) : strip.Color(90, 0, 0));
  for (uint8_t i = len; i-- > 0;) {
    P p = seg(i);
    if (i == 0) setXY(p.x, p.y, strip.Color(160, 255, 40));  // head
    else {
      uint8_t g = 200 - (uint16_t)i * 140 / (len > 1 ? len : 1);  // body fades toward the tail
      setXY(p.x, p.y, strip.Color(0, g, 10));
    }
  }
  strip.show();
}

static void drawDead() {
  uint32_t t = millis() - stateSince;
  fill(0);
  if (t < 900) {  // flash the snake red
    if ((t / 150) % 2 == 0)
      for (uint8_t i = 0; i < len; i++) { P p = seg(i); setXY(p.x, p.y, strip.Color(255, 0, 0)); }
  } else {        // score: one yellow pixel per point
    for (uint8_t i = 0; i < score && i < N; i++) setXY(i % W, i / W, strip.Color(255, 160, 0));
  }
  strip.show();
}

static void drawWon() {
  uint32_t t = millis();
  for (uint8_t y = 0; y < H; y++)
    for (uint8_t x = 0; x < W; x++)
      setXY(x, y, strip.gamma32(strip.ColorHSV((uint16_t)((x + y) * 4096 + t * 40))));
  strip.show();
}

static void bootSweep() {
  // A dot runs along the top row, then down the left column.
  // If it zigzags, set SERPENTINE. If it starts in the wrong corner, change ROTATE.
  for (uint8_t x = 0; x < W; x++) { fill(0); setXY(x, 0, strip.Color(0, 0, 255)); strip.show(); delay(60); }
  for (uint8_t y = 0; y < H; y++) { fill(0); setXY(0, y, strip.Color(0, 0, 255)); strip.show(); delay(60); }
  fill(0); strip.show();
}

void setup() {
  Serial.begin(115200);
  strip.begin();
  strip.setBrightness(BRIGHTNESS);
  fill(0); strip.show();
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(400000);
  randomSeed(esp_random());
  if (!imuBegin()) {
    // No IMU found: show a red X and stop.
    Serial.println("QMI8658 not found at 0x6B or 0x6A");
    for (uint8_t i = 0; i < 8; i++) { setXY(i, i, strip.Color(255, 0, 0)); setXY(7 - i, i, strip.Color(255, 0, 0)); }
    strip.show();
    while (true) delay(1000);
  }
  bootSweep();
  newGame();
}

void loop() {
  float mag;
  readTilt(mag);
  switch (state) {
    case PLAYING:
      if (millis() - lastStep >= stepMs) { lastStep = millis(); step(); }
      drawGame();
      break;
    case DEAD:
      drawDead();
      if (millis() - stateSince > 1500 && mag > SHAKE_G) newGame();
      break;
    case WON:
      drawWon();
      if (millis() - stateSince > 1500 && mag > SHAKE_G) newGame();
      break;
  }
  delay(10);
}
