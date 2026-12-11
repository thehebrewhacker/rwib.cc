# USB HID Macro Keypad

A tiny USB keyboard that types saved text or runs a shortcut **when you press a
button**. It never types anything on its own — nothing happens on plug-in, every
keystroke comes from a button press you make. That's the difference from a BadUSB:
you're driving it, not an auto-running script.

Two versions are included so it works with whichever board you have:

- `digispark_attiny85/macro_keypad.ino` — Digispark / ATtiny85 (DigiKeyboard)
- `atmega32u4_beetle/macro_keypad.ino` — HiLetgo Beetle / Pro Micro / Leonardo (Keyboard)

Not sure which chip you have? The ATtiny85 boards need the Digistump core and show
up for upload only for a few seconds after you plug them in. The ATmega32U4 Beetle
uploads as an "Arduino Leonardo."

## What it does out of the box

Four example macros (three on the ATmega version). Edit them to taste:

1. Types an email address (placeholder `you@example.com` — change it).
2. Types a two-line sign-off.
3. Win + R, then launches Notepad.
4. Win + L to lock the screen (ATtiny version only — it has a spare pin).

## Flashing — Digispark / ATtiny85

1. Arduino IDE → File → Preferences → **Additional Board Manager URLs**:
   `http://digistump.com/package_digistump_index.json`
2. Tools → Board → Boards Manager → install **Digistump AVR Boards**.
3. Tools → Board → **Digispark (Default - 16.5mhz)**.
4. Open `digispark_attiny85/macro_keypad.ino`, hit **Upload**, then plug the board
   in when the IDE says "Plug in device now..." (the bootloader window is short).

## Flashing — ATmega32U4 Beetle

1. Tools → Board → **Arduino Leonardo**.
2. Open `atmega32u4_beetle/macro_keypad.ino`.
3. The Beetle has no reset button: short the two **RST** pads to **GND** twice
   quickly, then hit **Upload** during the ~8-second bootloader window.

## Wiring the buttons

Each button goes between its pin and **GND**. `INPUT_PULLUP` is used, so you don't
need any resistors — a bare pushbutton is enough.

- **ATtiny85 pins:** P0, P1, P2 are free. P3/P4 are used by USB. P5 is also RESET
  on many boards; if button 4 resets the chip, remove `5` from `BUTTON_PINS` and
  use three buttons.
- **ATmega32U4 Beetle:** it only breaks out a handful of pins (SCL/D3, SDA/D2,
  RX/D0, TX/D1, A0/D18, A1/D19, A2/D20, and a couple more). Set `BUTTON_PINS` to
  the ones you actually wired.

## Editing the macros

All the typing lives in the `doMacro()` function near the bottom of each sketch.

- `print("text")` types text as-is.
- `println("text")` types text and presses Enter.
- Key combos:
  - ATtiny: `sendKeyStroke(KEY_R, MOD_GUI_LEFT)` → Win + R. Modifiers are
    `MOD_GUI_LEFT`, `MOD_CONTROL_LEFT`, `MOD_ALT_LEFT`, `MOD_SHIFT_LEFT`.
  - ATmega: `press(KEY_LEFT_GUI); press('r'); releaseAll();` → Win + R. Modifier
    keys are `KEY_LEFT_GUI`, `KEY_LEFT_CTRL`, `KEY_LEFT_ALT`, `KEY_LEFT_SHIFT`.

Add `case` blocks (and more pins to `BUTTON_PINS`) for more buttons.

## Notes & limits

- **US keyboard layout only.** Both chips send US-layout HID codes, so on a non-US
  layout some symbols come out wrong. Stick to letters/numbers or adjust.
- **ATtiny85 flash is tiny (~6 KB usable).** Keep macros short; long text blocks
  and lots of buttons can overflow it. The ATmega32U4 has far more room.
- **ATtiny USB is software (V-USB)** and a little less reliable than the ATmega's
  native USB — add small `delay()`s if a host misses the first keystrokes.
