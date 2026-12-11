/*
 * HID Macro Keypad — Digispark / ATtiny85
 * ---------------------------------------------------------
 * A USB keyboard that types saved text or runs a shortcut
 * ONLY when you press one of its buttons. Nothing is typed
 * on plug-in — you drive every keystroke yourself.
 *
 * Board : Digispark / ATtiny85 "Beetle" (Micronucleus bootloader)
 * Lib   : DigiKeyboard (comes with the Digistump AVR core)
 *
 * Arduino IDE setup:
 *   File > Preferences > Additional Board Manager URLs:
 *     http://digistump.com/package_digistump_index.json
 *   Tools > Board > Boards Manager > install "Digistump AVR Boards"
 *   Tools > Board > "Digispark (Default - 16.5mhz)"
 *   Hit Upload FIRST, then plug the board in when it says to.
 *
 * Wiring:
 *   The ATtiny85 has pins P0..P5. P3 and P4 are used by USB,
 *   so use P0, P1, P2 (and P5 if free) for buttons. Wire each
 *   button between its pin and GND — INPUT_PULLUP means you
 *   don't need any resistors.
 *
 *     P0 -> button 1 -> GND
 *     P1 -> button 2 -> GND
 *     P2 -> button 3 -> GND
 *     P5 -> button 4 -> GND   (P5 is also RESET on many boards;
 *                              if pressing button 4 resets the
 *                              chip, drop it and use 3 buttons.)
 *
 * Edit the macros in doMacro() to type whatever you want.
 */

#include <DigiKeyboard.h>

// Buttons. Remove P5 here if it resets your board.
const uint8_t BUTTON_PINS[] = {0, 1, 2, 5};
const uint8_t NUM_BUTTONS = sizeof(BUTTON_PINS) / sizeof(BUTTON_PINS[0]);

// Remembers each button's last state so a macro fires once per press.
bool wasPressed[NUM_BUTTONS];

void setup() {
  for (uint8_t i = 0; i < NUM_BUTTONS; i++) {
    pinMode(BUTTON_PINS[i], INPUT_PULLUP);
    wasPressed[i] = false;
  }
  // Nothing types here. Only a button press sends keystrokes.
}

void loop() {
  DigiKeyboard.update();   // keeps the USB keyboard connection alive

  for (uint8_t i = 0; i < NUM_BUTTONS; i++) {
    bool pressed = (digitalRead(BUTTON_PINS[i]) == LOW);  // LOW = pressed

    if (pressed && !wasPressed[i]) {
      doMacro(i);
      DigiKeyboard.delay(40);   // simple debounce
    }
    wasPressed[i] = pressed;
  }
}

// ----------------------------------------------------------
//  Your macros. Edit these freely — this is the fun part.
//  print()   types text as-is
//  println() types text + Enter
//  sendKeyStroke(KEY_x, MOD_...) sends one key + modifiers
//    Modifiers: MOD_GUI_LEFT (Win/Cmd), MOD_CONTROL_LEFT,
//               MOD_ALT_LEFT, MOD_SHIFT_LEFT
// ----------------------------------------------------------
void doMacro(uint8_t button) {
  switch (button) {

    case 0:  // Button 1: type an email address
      DigiKeyboard.print("you@example.com");
      break;

    case 1:  // Button 2: type a canned sign-off
      DigiKeyboard.println("Thanks, and talk soon,");
      DigiKeyboard.println("Shua");
      break;

    case 2:  // Button 3: open the Run box and launch Notepad (Windows)
      DigiKeyboard.sendKeyStroke(KEY_R, MOD_GUI_LEFT);  // Win + R
      DigiKeyboard.delay(400);
      DigiKeyboard.println("notepad");
      break;

    case 3:  // Button 4: lock the screen (Win + L)
      DigiKeyboard.sendKeyStroke(KEY_L, MOD_GUI_LEFT);
      break;
  }
}
