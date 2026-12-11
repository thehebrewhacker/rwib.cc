/*
 * HID Macro Keypad — ATmega32U4 (HiLetgo Beetle / Pro Micro / Leonardo)
 * ---------------------------------------------------------
 * A USB keyboard that types saved text or runs a shortcut
 * ONLY when you press one of its buttons. Nothing is typed
 * on plug-in — you drive every keystroke yourself.
 *
 * Board : select "Arduino Leonardo" (works for the Beetle too)
 * Lib   : Keyboard (built in, no install needed)
 *
 * Upload note: the Beetle has no reset button. To upload, short
 * the two RST pads to GND twice quickly, then hit Upload while
 * it's in the ~8-second bootloader window.
 *
 * Wiring: each button between its pin and GND, INPUT_PULLUP so
 * no resistors are needed. Pick any free digital pins your board
 * breaks out. The Beetle exposes SCL(D3), SDA(D2), RX(D0), TX(D1),
 * A0(D18), A1(D19), A2(D20) and more. Change BUTTON_PINS to match.
 *
 *     pin -> button -> GND   (for each button)
 */

#include <Keyboard.h>

// Change these to whatever pins your board actually breaks out.
const uint8_t BUTTON_PINS[] = {9, 10, 11};
const uint8_t NUM_BUTTONS = sizeof(BUTTON_PINS) / sizeof(BUTTON_PINS[0]);

bool wasPressed[NUM_BUTTONS];

void setup() {
  for (uint8_t i = 0; i < NUM_BUTTONS; i++) {
    pinMode(BUTTON_PINS[i], INPUT_PULLUP);
    wasPressed[i] = false;
  }
  Keyboard.begin();
  // Nothing types here. Only a button press sends keystrokes.
}

void loop() {
  for (uint8_t i = 0; i < NUM_BUTTONS; i++) {
    bool pressed = (digitalRead(BUTTON_PINS[i]) == LOW);  // LOW = pressed

    if (pressed && !wasPressed[i]) {
      doMacro(i);
      delay(40);   // simple debounce
    }
    wasPressed[i] = pressed;
  }
}

// ----------------------------------------------------------
//  Your macros. Edit these freely.
//  print()   types text as-is
//  println() types text + Enter
//  press()/releaseAll() for key combos
//    Modifier keys: KEY_LEFT_GUI (Win/Cmd), KEY_LEFT_CTRL,
//                   KEY_LEFT_ALT, KEY_LEFT_SHIFT
// ----------------------------------------------------------
void doMacro(uint8_t button) {
  switch (button) {

    case 0:  // Button 1: type an email address
      Keyboard.print("you@example.com");
      break;

    case 1:  // Button 2: type a canned sign-off
      Keyboard.println("Thanks, and talk soon,");
      Keyboard.println("Shua");
      break;

    case 2:  // Button 3: open the Run box and launch Notepad (Windows)
      Keyboard.press(KEY_LEFT_GUI);
      Keyboard.press('r');
      Keyboard.releaseAll();                // Win + R
      delay(400);
      Keyboard.println("notepad");
      break;
  }
}
