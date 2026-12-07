# DESIGN.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Visual design and UX source of truth |
| Depends on | PRD.md v0.1 |
| Version | 0.1 (draft for approval) |
| Date | 2 December 2026 |

**How to read this document**

- PRD.md decides what the product does. This file decides how it looks and behaves. If they conflict, PRD.md wins.
- Screen IDs (P-1, D-3) and requirement IDs (FR-TURN-01) refer to PRD.md.
- **[ASSUMPTION]** and **[DECISION DD-n]** work as in the PRD. Decisions are collected in Section 18.
- Every rule here is reusable. A screen must not introduce a color, size, spacing value or component that is not defined in this file.

---

## 1. Visual direction

### 1.1 The idea: paper, ink and the token slip

A clinic already has a visual language: the prescription pad written in blue ink, and the paper token slip handed over at the desk. Doctor QR borrows both.

- **Paper**: white backgrounds, flat surfaces, hairline rules.
- **Ink**: one deep blue for text, actions and structure.
- **The token**: one yellow ticket that carries the patient's turn time. It is the only bold element in the product.

Everything else stays quiet so the ticket is what people remember and what they find first.

### 1.2 Design principles

1. **The time is the hero.** On any screen that has an estimated turn time, it is the largest thing on the screen.
2. **One thumb, one column.** Every task can be done with one hand on a small phone. Primary actions sit at the bottom.
3. **Rows, not cards.** Lists are full-width rows separated by hairlines. Only the ticket is a card.
4. **Say it in words.** Every status has a text label. Color and icons support the words and never replace them.
5. **Light enough for a weak signal.** No decorative images, no illustration, no background video. Text appears before fonts finish loading.
6. **Three scripts, one layout.** Every component works in English, Hindi and Urdu, left to right and right to left, without special cases.
7. **Calm under pressure.** The doctor's screen is used between patients. It shows what is next and asks for one tap.

### 1.3 What this product does not look like

- No gradients, except the one primary gradient (Section 2.1) on filled primary and selected controls.
- No glows, glass effects or decorative shadows.
- No grid of identical rounded cards.
- No stock illustrations or mascot characters.
- No all-caps labels and no decorative labels above headings.
- No animation that plays on its own to decorate a page.

## 2. Color

### 2.1 Palette

**Primary gradient**: `linear-gradient(135deg, #00206C, #2F5FD1)`. Used as the fill of primary buttons, the selected slot, selected segmented and weekday options, and switches that are on. White text on it. It is the same in both themes. Anything that cannot take a gradient (links, outlines, focus ring) uses solid `ink-blue`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `primary-start` | `#00206C` | `#00206C` | Gradient start, pressed state |
| `primary-end` | `#2F5FD1` | `#2F5FD1` | Gradient end |
| `ink` | `#0F1B3D` | `#E6EAF2` | Body text, headings |
| `ink-blue` | `#2F5FD1` | `#7FA2FF` | Links, outlines of secondary buttons, focus ring |
| `ink-blue-pressed` | `#00206C` | `#00206C` | Pressed state of primary actions |
| `ink-muted` | `#5A6478` | `#A3ACBE` | Secondary text, helper text |
| `paper` | `#FFFFFF` | `#0B1220` | Page background |
| `paper-shade` | `#F3F5F8` | `#161F33` | Grouped sections, skeletons, disabled fills |
| `rule` | `#D5DAE3` | `#2A3550` | Hairline dividers between rows |
| `field-border` | `#7C869B` | `#6B7690` | Borders of inputs and unselected controls |
| `token-yellow` | `#FFD84D` | `#FFD84D` | The turn ticket and token number badges, nothing else |
| `on-token` | `#0F1B3D` | `#0F1B3D` | Text on `token-yellow`, in both themes |
| `red` | `#C62828` | `#FF6B70` | Emergency lane, errors, destructive actions, safety notice |
| `red-wash` | `#FDECEC` | `#3A1619` | Background of emergency section and error summaries |
| `on-strong` | `#FFFFFF` | `#0F1B3D` | Text on a solid `red` fill (final danger confirm) |
| `green` | `#1B7F4B` | `#4CC38A` | Done, confirmed, success |
| `green-wash` | `#E7F4EC` | `#0F2A1D` | Background of success messages |
| `amber` | `#9A4F00` | `#F0A64A` | Late, warnings, connection problems |
| `amber-wash` | `#FFF3DC` | `#33240D` | Background of warning banners |
| `scrim` | black at 50% | black at 50% | Backdrop behind sheets and dialogs |

### 2.2 Color rules

- **Yellow means token.** `token-yellow` appears only on the turn ticket and on token number badges. It is never a button, banner or highlight.
- **Blue means you can tap it.** The primary gradient and `ink-blue` are used only for interactive elements and the selected state.
- **Red means act now.** It is reserved for emergencies, errors and destructive actions.
- Text on `token-yellow` is always `on-token` (dark), in both themes.
- Wash colors are backgrounds only. Text on a wash uses `ink`, with the matching strong color for the icon and label.
- All text and icon pairings meet a contrast ratio of at least 4.5 to 1. Control borders meet at least 3 to 1.
- **Dark theme.** There is a light and a dark theme. By default the app follows the device setting. A Theme control (Light, Dark, Device) lets the user override it, and the choice is saved on the device. The theme is applied before the first paint, so there is no flash. Both themes must meet the contrast rules above. Tokens keep the same names in both themes, so components never test which theme is active.

## 3. Typography

### 3.1 Typefaces

| Script | Typeface | Reason |
|---|---|---|
| Latin and Devanagari | Mukta | One family designed for both scripts, so English and Hindi match in weight and size. |
| Urdu | Noto Nastaliq Urdu | Nastaliq is the script style Urdu readers expect. |
| Fallback | The device's system font for each script | Shown immediately while fonts load, and kept if they fail. |

**[DECISION DD-1]** Typeface choice. Both are open-source and free to use. Licences must be confirmed before launch.

**[DECISION DD-2]** Urdu in Nastaliq costs a larger font download and taller lines than a Naskh system font. Recommendation: use Nastaliq, loaded only when Urdu is selected.

### 3.2 Loading rules

- Text is always visible in the system font first and swaps when the web font arrives.
- Only the fonts for the selected language are loaded.
- Only three weights are used: Regular (400), SemiBold (600) and ExtraBold (800).

### 3.3 Type scale

Sizes are defined in relative units so they follow the user's system text size.

| Token | Size | Weight | Use |
|---|---|---|---|
| `ticket-time` | 44 | 800 | The turn time range on the ticket |
| `display` | 32 | 800 | Token number in the queue's "next" row, QR page name |
| `title` | 24 | 600 | Page titles |
| `title-small` | 20 | 600 | Section headings, doctor name, sheet titles |
| `body` | 17 | 400 | Default text, inputs, buttons (600 for buttons) |
| `body-small` | 15 | 400 | Helper text, secondary row text |
| `caption` | 13 | 400 | Timestamps and legal footnotes only |

### 3.4 Type rules

- Nothing is smaller than `caption`. Anything the user must read to complete a task is `body` or larger.
- Line height: 1.45 for Latin, 1.6 for Devanagari, 2.0 for Nastaliq. Components grow in height to fit and never clip.
- Sentence case everywhere. No all caps.
- Line length for long text (privacy, terms) stays under 70 characters.
- **Times and numbers** use Western digits (0 to 9) in all three languages, so they match the clinic clock and WhatsApp messages. **[DECISION DD-3]**
- Times use a 12-hour format with am and pm. A range is written with the word "to" in the selected language, never with a dash.
- Digits in times, tokens and the queue are fixed width so numbers do not shift when they update.
- Emphasis uses weight 600. Italics and underlines are not used for emphasis. Underline is for links inside running text only.

## 4. Spacing and layout system

### 4.1 Spacing scale

All spacing uses this scale. No other values are allowed.

| Token | Value | Typical use |
|---|---|---|
| `space-1` | 4 | Between an icon and its label |
| `space-2` | 8 | Between related items inside a component |
| `space-3` | 12 | Padding inside compact controls |
| `space-4` | 16 | Page side margins, row padding, gap between form fields |
| `space-6` | 24 | Between sections |
| `space-8` | 32 | Between major page blocks |
| `space-12` | 48 | Top of full-page status messages |

### 4.2 Layout rules

- **Single column** on all patient screens at every screen size.
- Page side margin is `space-4`. Rows and dividers run edge to edge. Text inside them aligns to the margin.
- Content is start-aligned (left in English and Hindi, right in Urdu). Only the ticket and full-page status messages are centered.
- Minimum touch target is 48 by 48, with at least `space-2` between targets.
- Maximum content width is 480 for patient screens and 640 for doctor forms.

### 4.3 Shape

| Element | Corner radius |
|---|---|
| Buttons, inputs, slot buttons, tags | 8 |
| Bottom sheets and dialogs | 16 on the top corners, or all corners for dialogs |
| Turn ticket | 12, with notched sides (see 5.1) |
| Rows, banners, sections | 0 |
| Doctor photo | Circle |

### 4.4 Elevation

There are two levels only.

- **Flat**: everything on the page. Separation comes from hairlines and `paper-shade`.
- **Raised**: bottom sheets, dialogs, the sticky action bar and toasts. One soft shadow, plus a dimmed backdrop for sheets and dialogs.

## 5. Reusable UI components

Each component lists its variants and states. Every interactive component has these states: default, pressed, focused, disabled and loading where relevant.

### 5.1 Turn ticket (signature component)

The patient's turn, shown as a paper token slip. Used on P-3 and nowhere else.

```text
+------------------------------------------+
|          Your turn is around             |
|                                          |
|         11:30 to 11:50 am                |
|                                          |
|        Updated 1 minute ago              |
o - - - - - - - - - - - - - - - - - - - - -o
|  Token 7        Tue 3 Dec                |
|  Dr. A. Khan                             |
+------------------------------------------+
```

- Background `token-yellow`, text `ink`.
- A dashed perforation line with a round notch at each end divides the time from the booking details.
- The time range uses `ticket-time`. If it does not fit on one line, it breaks after "to".
- The "Updated" line always shows (FR-TURN-04).

| State | Appearance |
|---|---|
| Live | As above |
| Changed | A line appears under the time for 10 seconds: "Moved 15 minutes later" or "Moved 10 minutes earlier" |
| Reconnecting | "Updated" line switches to amber: "Reconnecting. Last updated 11:02 am" |
| Loading | Ticket outline in `paper-shade` with placeholder bars |
| Final | Background `paper-shade`. Time replaced by the status: "Visit done", "Missed", "Cancelled", or "Cancelled by the doctor" |

### 5.2 Buttons

| Variant | Appearance | Use |
|---|---|---|
| Primary | `ink-blue` fill, white text | One per screen: the main action |
| Secondary | White fill, `ink-blue` border and text | Alternative actions |
| Quiet | Text only, `ink-blue` | Low-priority actions such as "Back" |
| Danger | White fill, `red` border and text. `red` fill in the final confirm step only | Cancel booking, close a day |

- Height 48, full width on phones, label in `body` 600.
- Labels name the action: "Confirm booking", "Save changes", "Close this day". Never "Submit" or "OK".
- Loading state keeps the label, adds a spinner and disables the button.
- An action keeps the same name from button to confirmation: "Cancel booking" leads to "Booking cancelled".

### 5.3 Slot button

A time the patient can pick (P-1, P-4).

- A three-column grid on phones. Each button is 48 high and shows the start time.
- States: open (white, `field-border`), selected (`ink-blue` fill, white text, check icon), pressed.
- Unavailable slots are not shown (FR-BOOK-04). There is no disabled slot state.
- Slots are grouped under plain headings: "Morning", "Afternoon", "Evening".

### 5.4 Day tabs

A horizontally scrolling row of days for the booking window (P-1, P-4, D-3).

- Each tab shows weekday and date. Today is labelled "Today".
- A second line shows availability: "8 open", "Full" or "Closed".
- The selected tab has an `ink-blue` underline and 600 weight.

### 5.5 Rows

The base list item. Full width, `space-4` padding, a hairline below.

| Variant | Content |
|---|---|
| Queue row | Token badge, patient name, slot time, status tag, action buttons |
| Next row | A queue row with a `paper-shade` background, the name in `title-small`, and Done, Late, No-show buttons shown in full |
| Emergency row | A `red` stripe on the start edge, "Emergency" tag, name or "Emergency patient", time added |
| Setting row | Label, current value, chevron. Opens a sheet or page. |
| Detail row | Icon, label, text. Used for clinic details on P-3. |

### 5.6 Token badge

A small square in `token-yellow` with the token number in `ink` 800. Used in queue rows.

### 5.7 Status tag

Text label with an icon, on a wash background.

| Status | Color | Icon |
|---|---|---|
| Booked | `ink-muted` on `paper-shade` | Clock |
| Late | `amber` on `amber-wash` | Hourglass |
| Done | `green` on `green-wash` | Check |
| No-show | `ink-muted` on `paper-shade` | Slash |
| Cancelled | `ink-muted` on `paper-shade`, struck-through name in the row | Cross |
| Emergency | `red` on `red-wash` | Alert |

### 5.8 Safety notice

The emergency warning on P-1 (FR-EMG-08).

- A bordered block in `red` with an alert icon, sitting directly under the doctor's profile and above the slots.
- Text in `body`, never collapsed, never dismissible.
- Emergency numbers appear as full-width tap-to-call buttons in the Secondary style with `red` text.

### 5.9 Form controls

| Control | Notes |
|---|---|
| Text field | Label above, 48 high, `field-border`, helper or error text below |
| Phone field | Fixed "+91" prefix, numeric keypad, digits grouped as typed |
| Time field | Uses the device's native time picker |
| Stepper | Minus button, number, plus button. Used for daily limit, emergency slots and quick adjust. |
| Segmented choice | For 2 to 5 fixed options, such as slot length |
| Weekday selector | Seven toggle buttons with short day names |
| Switch | For on or off settings, always with a text label |
| Photo picker | Circle preview with a "Change photo" button |

### 5.10 Overlays and messages

| Component | Use | Rules |
|---|---|---|
| Bottom sheet | Short tasks without leaving the page: quick adjust, add emergency, language | Title, content, primary button at the bottom, close button at the top. Closes on backdrop tap. |
| Confirm dialog | Destructive or irreversible actions only | States the consequence in numbers: "This cancels 6 bookings. Each patient will get a WhatsApp message." Two buttons: the danger action and "Keep bookings". |
| Toast | Result of an action | Appears above the bottom bar for 5 seconds. One optional action, usually "Undo" (FR-QUEUE-03). |
| Banner | Page-level conditions that persist | Full width under the top bar. Amber for connection issues, red for errors, plain for information. |
| Inline message | Problems tied to one field or section | Icon plus text directly below the element. |

### 5.11 Page furniture

| Component | Notes |
|---|---|
| Top bar | Patient: doctor name and language switch. Doctor: page title and one optional action. |
| Language switch | A button showing the current language name in its own script. Opens a sheet listing English, हिन्दी, اردو. |
| Sticky action bar | Holds the primary button at the bottom of the screen, above the device's safe area. |
| Bottom navigation | Doctor screens on phones (see 6.2). |
| Doctor header | Photo, name, speciality, clinic name and area. Used on P-1 and P-2. |
| QR panel | The QR code with the doctor's name beneath, on white with a quiet zone around it. |
| Skeleton | `paper-shade` blocks in the shape of the content they replace. |
| Status page block | Icon, one-line heading, one sentence, one button. Used for empty, error and 404 pages. |

### 5.12 Icons and images

- One outline icon set, 24 in size, with a consistent stroke.
- Icons always appear with a text label. The only exceptions are back, close and the stepper's plus and minus, which carry accessible names.
- The doctor's photo is the only photograph in the product. If none is uploaded, show initials on `paper-shade`.
- No illustrations.

## 6. Navigation

### 6.1 Patient

- There is no menu. The flow is linear: P-1, P-2, P-3.
- The top bar shows the doctor's name, so the patient always knows whose page this is.
- A "Back" control appears on P-2, P-4 and P-5. The device back button always does the same thing.
- A footer on every patient page links to Privacy and Terms.
- The booking link always opens P-3 directly.

### 6.2 Doctor

Bottom navigation on phones, with five destinations, each with an icon and a label:

| Label | Screen |
|---|---|
| Today | D-3 |
| Schedule | D-4 |
| Time off | D-5 |
| My QR | D-7 |
| Profile | D-6 and D-8 |

- "Today" is the home screen after sign-in.
- From 960 wide, the bottom navigation becomes a rail on the start edge with the same five items.
- Sub-pages open as full pages with a back control, never as nested tabs.

## 7. Forms

- One column. One question per row.
- Labels sit above fields and are always visible. Placeholder text is never used as a label.
- Helper text is written under the field before the user types, for example "We send your confirmation to this number on WhatsApp."
- Required is the default. Optional fields say "(optional)" in the label.
- The right keyboard opens for each field: numeric for phone, text with name capitalization for names.
- Browser autofill is supported for name and phone.
- Validation runs when the user leaves a field and again on submit. It never runs while typing.
- Errors appear below the field with an icon, say what is wrong and how to fix it, and are never shown by color alone.
- On submit with errors, focus moves to the first field with an error.
- Settings pages have an explicit "Save changes" button in the sticky action bar. Leaving with unsaved changes prompts: "Leave without saving?"
- Every setting that affects capacity shows its effect next to it, for example "This gives you 27 bookable slots on Monday" (FR-DAY-07).

## 8. Loading, empty and error states

PRD Section 14 lists which state each screen needs. This section defines how each kind of state looks.

### 8.1 Patterns

| Situation | Pattern |
|---|---|
| Page or list is loading | Skeleton in the shape of the content. No full-screen spinner. |
| Action in progress | The button shows a spinner and is disabled. The page stays visible. |
| List has no items | Status page block inside the list area, with one action |
| Whole page cannot be shown | Full-page status page block |
| Field-level problem | Inline message under the field |
| Action failed | Toast with "Try again", and the item returns to its previous state |
| Connection lost | Amber banner: "No connection. Trying again." It clears itself when the connection returns. |
| Data may be stale | The "Updated" timestamp turns amber |

### 8.2 Copy rules for states

- Say what happened, then what to do. One sentence each.
- No apologies, no blame, no technical terms and no error codes.
- Empty states invite an action.

| Case | Heading | Supporting text | Action |
|---|---|---|---|
| Fully booked today | Fully booked today | The next open time is tomorrow at 10:00 am. | See tomorrow |
| Closed today | Closed today | The clinic opens next on Monday. | See Monday |
| Slot just taken | That time was just taken | Pick another time. | (returns to slot list) |
| Doctor's queue is empty | No bookings yet today | Patients book by scanning your QR. | Show my QR |
| All visits done | All visits done | 24 patients seen today. | None |
| Message not sent | Booking confirmed | We could not send the WhatsApp message. Save this page to find your booking. | Copy link |

## 9. Interactions and animation

### 9.1 Timing

| Token | Duration | Use |
|---|---|---|
| `quick` | 120 ms | Press feedback, selection |
| `standard` | 200 ms | Sheets, toasts, banners, expanding content |
| `slow` | 280 ms | Page-level changes, ticket state change |

### 9.2 Rules

- Motion only answers a user's action, with one exception: when the estimate on the ticket changes, the time cross-fades and the "Moved" line appears.
- Every tap gives feedback within 100 ms.
- Sheets slide up from the bottom. Dialogs fade in. Toasts slide up and fade out.
- When a queue row is marked, its status tag changes and the row moves to its new position, so the doctor sees where it went.
- Lists do not animate on load.
- No action depends on a swipe, long press or drag. Every action has a visible button.
- When the device is set to reduce motion, all movement is replaced by an instant change or a simple fade.

### 9.3 Key interactions

| Interaction | Behavior |
|---|---|
| Picking a slot | The slot becomes selected and the sticky bar shows "Continue with 11:40 am" |
| Marking a visit | One tap. A toast confirms with "Undo" for 5 seconds. |
| Quick adjust | Opens a sheet with a stepper showing today's limit and the number already booked. The primary button reads "Take 20 patients today". |
| Add emergency | Opens a sheet with an optional name field. The primary button "Add emergency" is reachable at once, so it is two taps. |
| Closing a day with bookings | A confirm dialog states the number of bookings affected (FR-DAY-09). |
| Directions | Opens the maps app. No in-page map. |

## 10. Responsive behavior

| Range | Name | Patient screens | Doctor screens |
|---|---|---|---|
| 320 to 599 | Phone | Single column, full width | Single column, bottom navigation |
| 600 to 959 | Tablet | Single column, centered, 480 wide | Single column, centered, 640 wide, bottom navigation |
| 960 and up | Desktop | Single column, centered, 480 wide | Navigation rail, queue in a 640 column, forms 640 wide |

- The design baseline is a phone 360 wide. Nothing breaks at 320.
- Slot grid: 3 columns on phones, 4 on tablet and desktop.
- On desktop, bottom sheets become centered dialogs and the sticky action bar becomes a button at the end of the form.
- Layouts reflow. Nothing scrolls sideways except the day tabs.

## 11. Mobile layout

Phones are the main device for both patients and doctors. These rules apply to every screen.

- **Thumb zone**: primary actions sit in the bottom third. The top of the screen holds information.
- **Sticky action bar**: respects the device's safe area and stays visible above the on-screen keyboard.
- **In-app browsers**: pages work inside WhatsApp's and QR scanner browsers. Nothing relies on browser toolbars, new tabs or pop-ups.
- **Keyboard**: when a field is focused it scrolls into view, with its label visible.
- **First screen**: on P-1 the doctor header, the safety notice and the first row of slots are visible without scrolling on a 360 by 640 screen. The safety notice is kept to two lines for this reason.
- **Orientation**: portrait is the designed orientation. Landscape reflows and stays usable.
- **Sunlight and small screens**: the contrast rules in Section 2 are not relaxed for any reason.
- **One-hand queue**: on D-3 the "next" row and its three buttons are within thumb reach on a 6.5-inch phone.

## 12. Accessibility requirements

The target is WCAG 2.2 level AA.

| Area | Requirement |
|---|---|
| Contrast | Text at least 4.5 to 1. Large text and control borders at least 3 to 1. |
| Touch targets | At least 48 by 48 |
| Focus | Every interactive element shows a 3-wide `ink-blue` focus ring with a 2 gap. Focus order follows reading order. |
| Keyboard | Every doctor screen is fully usable with a keyboard on desktop |
| Color | No information is given by color alone. Status always has text. |
| Screen readers | All controls have names. Headings are structured. Icons that repeat a label are hidden from assistive technology. |
| Live updates | A change in the estimate is announced politely, once, as a sentence: "Your turn moved to around 11:45 to 12:05." |
| Language | Each page declares its language and direction so screen readers use the right voice. |
| Text size | Layout holds when text is enlarged to 200% |
| Forms | Errors are tied to their fields and announced. Focus moves to the first error. |
| Motion | Reduced-motion setting is respected |
| Time limits | No screen times out a patient in the middle of booking |
| Overlays | Sheets and dialogs trap focus, close with the escape key, and return focus to the control that opened them |

### 12.1 Right-to-left rules (Urdu)

- The whole layout mirrors: alignment, row order, the navigation rail, the back arrow and chevrons.
- Spacing and alignment are defined as "start" and "end", never "left" and "right".
- These stay left to right inside Urdu text: times, phone numbers, token numbers and the QR code.
- Icons that show direction are mirrored. Icons that do not (clock, check, alert) are not.
- Text is never truncated with an ellipsis in any language. Labels wrap. Translated text can be up to 40% longer than English.

## 13. Page-level layout guidance

### 13.1 Patient screens

**P-1 Booking page**

```text
[ Dr. A. Khan                      English v ]
---------------------------------------------
 (photo)  Dr. Aisha Khan
          Child specialist
          City Clinic, Lal Chowk
---------------------------------------------
 ! For life-threatening emergencies, go to
   the nearest hospital or call an ambulance.
   [ Call ambulance 108 ]
---------------------------------------------
 [ Today  ][ Wed 3 ][ Thu 4 ][ Fri 5 ] >
   8 open    12 open   Full     Closed
---------------------------------------------
 Morning
 [ 10:00 ] [ 10:10 ] [ 10:40 ]
 Afternoon
 [ 12:20 ] [ 12:30 ] [  1:10 ]
---------------------------------------------
 Privacy   Terms
=============================================
 [        Continue with 10:40 am           ]
```

- The sticky bar appears only after a slot is selected.
- Emergency numbers in the notice come from the doctor's profile (FR-EMG-09). The example number is a placeholder.

**P-2 Confirm details**

- Doctor header in compact form, then the chosen date and time with a "Change" link.
- Two fields: name, phone.
- The consent line sits directly above the button in `body-small`, with links to Privacy and Terms.
- Primary button: "Confirm booking".

**P-3 Booking status**

```text
[ Dr. A. Khan                      English v ]
---------------------------------------------
 (check) Booking confirmed

 +---------------------------------------+
 |        Your turn is around            |
 |        11:30 to 11:50 am              |
 |        Updated 1 minute ago           |
 o- - - - - - - - - - - - - - - - - - - -o
 |  Token 7      Tue 3 Dec               |
 +---------------------------------------+

 [            Get directions            ]
---------------------------------------------
 Finding the clinic
 (pin)   City Clinic, Lal Chowk
 (stairs) Second floor, next to the pharmacy
 (car)   Parking behind the building
---------------------------------------------
 [ Reschedule ]        [ Cancel booking ]
---------------------------------------------
 Privacy   Terms
```

- "Booking confirmed" shows only on first arrival from P-2. On later visits the ticket is the first element.
- "Get directions" is the Primary button. Reschedule is Secondary and Cancel is Danger.
- In a final state, the two bottom buttons are replaced by a single "Book again" button.

**P-4 Reschedule**: the current booking as a one-line summary, then day tabs and the slot grid from P-1. Primary button: "Move to 12:20 pm".

**P-5 Cancel**: a confirm dialog over P-3. After cancelling, P-3 shows the ticket in its final state.

**P-6 Privacy notice**: uses the long-text layout in Section 15.

### 13.2 Doctor screens

**D-1 Sign in**: product name, one field, one Primary button. Nothing else on the screen.

**D-3 Today's queue**

```text
[ Today, Tue 3 Dec               Wed 4 >    ]
---------------------------------------------
 18 of 30 booked        [ Take fewer today ]
---------------------------------------------
 Emergency                    [ + Add ]
 | Emergency patient          added 11:02
 |                            [ Done ]
---------------------------------------------
 Next
 [7]  Rahul Sharma            11:40 am
 [  Done  ]   [  Late  ]   [  No-show  ]
---------------------------------------------
 Waiting
 [8]  Sana Mir                11:50 am
 [9]  Imran Dar               12:00 pm
---------------------------------------------
 Seen (6)                         Show v
=============================================
 Today | Schedule | Time off | My QR | Profile
```

- Order of sections is fixed: summary, Emergency, Next, Waiting, Late, Seen.
- The Emergency section is always present so "Add" is always in the same place. When empty it shows one line: "No emergency patients".
- Late patients appear in their own section under Waiting, each with "Done" and "No-show" buttons.
- "Seen" is collapsed by default.
- For future days, the same list appears without action buttons.

**D-4 Schedule and limits**: a list of setting rows grouped under four headings: Working hours, Daily limit, Personal time, Emergency slots. Each row opens an edit page. A capacity summary for the week sits at the top: one line per weekday, such as "Mon: 10:00 am to 2:00 pm, 27 slots".

**D-5 Time off**: a list of upcoming closures as rows, with "Close a day or hours" as the Primary button. The edit page has a date, a choice of "Whole day" or "Part of the day", and time fields.

**D-6 Profile and clinic**: grouped setting rows: About you, Clinic, Finding the clinic, Emergency numbers, Account. Approval status shows as a banner at the top until the profile is approved.

**D-7 My QR**: the QR panel centered, with "Download for printing" as the Primary button and "Copy booking link" as Secondary. The downloaded sheet contains the doctor's name, the QR and the line "Scan to book your turn" in English, Hindi and Urdu.

**A-1 Doctors list (admin)**: a plain list of rows with name, registration number, status tag and "Approve" or "Suspend" buttons. It uses existing components only and gets no custom design.

## 14. Custom 404 and unavailable pages

One layout, the full-page status page block, covers every "cannot show this" case (P-7). It keeps the top bar with the language switch, so the message can be read in the patient's language.

```text
[ Doctor QR                        English v ]
---------------------------------------------


              (icon)

        This page was not found

   The link may be old or typed wrongly.
   To book, scan the doctor's QR code again.


 Privacy   Terms
```

| Case | Heading | Supporting text | Action |
|---|---|---|---|
| Unknown address (404) | This page was not found | The link may be old or typed wrongly. To book, scan the doctor's QR code again. | None |
| QR for an unapproved or suspended doctor | This doctor is not taking online bookings | Please contact the clinic directly. | None |
| Booking link not found | We could not find this booking | Check the link in your WhatsApp message, or book again by scanning the doctor's QR. | None |
| Doctor signed in, unknown address | This page was not found | | Go to Today |
| Something failed on our side | Something went wrong | Your booking is not affected. Try again in a moment. | Try again |

Rules:

- No jokes, no illustrations and no error codes.
- The page never shows a doctor's name or booking details, because the link could not be verified.
- The page is as light as possible so that it loads on a weak connection.

## 15. Terms page and long-text layout

**[DECISION DD-4]** PRD.md lists a Privacy notice (P-6) but no Terms page. This document adds a Terms page as screen P-8. PRD.md should be updated to include it. The legal wording needs a lawyer's review (PRD decision D-9).

The Terms page and the Privacy notice share one long-text layout.

```text
[ < Back                           English v ]
---------------------------------------------
 Terms of use
 Last updated 2 December 2026

 In short
 - Doctor QR lets you book a visit. It does
   not give medical advice.
 - Turn times are estimates, not promises.
 - In an emergency, go to a hospital.
---------------------------------------------
 1. What this service is
 Text text text text text text text text
 text text text text text text.

 2. Your booking
 Text text text text text text text text.
```

Rules:

- Title in `title`, the "Last updated" date in `body-small`.
- An "In short" block comes first: three to five plain sentences in a `paper-shade` section. It summarizes and does not replace the full text.
- Sections are numbered because legal text is referred to by section number. Headings use `title-small`.
- Body text in `body`, line length under 70 characters, start-aligned and never justified.
- No accordions. All text is visible so it can be searched and read by a screen reader in order.
- Available in English, Hindi and Urdu. If a translation is not ready, show English with a one-line note in the selected language.
- Reached from the footer of every patient page, the consent line on P-2, and Profile on the doctor side.
- The page works without sign-in.

Content the Terms page must cover for patients and doctors: what the service is and is not, the estimate disclaimer, the emergency disclaimer, the booking and cancellation rules, acceptable use, the doctor's responsibility for their own profile and practice, and contact details.

## 16. Onboarding flow

### 16.1 Patient

There is no patient onboarding. The booking page is the first screen and must explain itself.

- The page opens in the phone's language if it is English, Hindi or Urdu, and in English otherwise.
- The language switch is in the top bar from the first moment. There is no blocking language pop-up.
- No tour, no tooltips and no sign-up.

### 16.2 Doctor (D-2)

The goal is that a doctor goes from first sign-in to "sent for approval" in under 5 minutes, on a phone, without help.

**Structure**

- Five steps, one topic per screen.
- A progress line at the top reads "Step 2 of 5" with the step name. Numbering is used here because this is a true sequence.
- Each step has one Primary button, "Continue", in the sticky action bar, and a "Back" control.
- Every step saves when "Continue" is tapped. A doctor who leaves returns to the same step.
- Every setting has a sensible default already filled in, so the fastest path is to review and continue.

| Step | Name | Fields | Defaults and guidance |
|---|---|---|---|
| 1 | About you | Name, speciality, registration number, photo (optional) | Helper text explains why the registration number is asked for: "We check this before your page goes public." |
| 2 | Your clinic | Clinic name, address, map location, finding the clinic (landmark, floor, parking, gate), emergency numbers (optional) | Helper text shows an example: "Second floor, next to the pharmacy". |
| 3 | Your hours | Working days, hours for each day, slot length | Monday to Saturday, 10:00 am to 2:00 pm, 10 minutes. "Same hours every day" is switched on by default. |
| 4 | Protect your day | Daily limit, personal time, reserved emergency slots | Limit 30, no personal time, 3 emergency slots. A live line shows the result: "You will take up to 21 online bookings a day, with 3 slots held for emergencies." |
| 5 | Review | A summary of all four steps as setting rows, each with "Edit" | Primary button: "Send for approval" |

**After step 5**

```text
 (clock)
 Sent for approval

 We are checking your details. This usually
 takes 1 working day. We will message you
 when your page is live.

 [        See my QR        ]
 [     Go to my schedule   ]
```

- The time stated here must match what the admin can actually deliver. **[DECISION DD-5]**
- Until approval, a banner on every doctor screen reads "Your page is not live yet. Patients cannot book." The QR can be viewed and printed, marked "Not live yet".
- On approval, the banner is replaced once by a green message: "Your page is live. Print your QR and place it where patients can scan it." with a "Show my QR" button.

**First day**

- The empty queue on D-3 points to the QR: "No bookings yet today. Patients book by scanning your QR."
- There is no product tour. Each screen is expected to be clear on its own.

## 17. Voice and wording

| Rule | Example |
|---|---|
| Use the words patients use | "time" and "your turn", not "slot" or "appointment ID" |
| Use "slot" only on doctor screens | "27 bookable slots" |
| Use plain verbs | "Book", "Move", "Cancel", "Close" |
| State facts in numbers | "This cancels 6 bookings" |
| Be honest about estimates | "around 11:40", never "at 11:40" |
| Do not apologize or blame | "That time was just taken", not "Sorry, you were too slow" |
| Keep one name per thing | The product always says "token", "turn", "booking" and "emergency" with the same meaning |

All text must be written so that it translates cleanly: no idioms, no wordplay and no sentences built by joining fragments.

## 18. Decisions requiring approval

| ID | Decision | Recommendation |
|---|---|---|
| DD-1 | Typefaces: Mukta for English and Hindi, Noto Nastaliq Urdu for Urdu | Approve, after confirming licences |
| DD-2 | Urdu in Nastaliq style at the cost of a larger font download | Approve, loaded only for Urdu users |
| DD-3 | Western digits (0 to 9) in all languages | Approve, for consistency with clocks and messages |
| DD-4 | Add a Terms page (P-8), which is not in PRD.md | Approve and update PRD.md |
| DD-5 | Approval time promised to doctors after onboarding | Set a time you can keep. "1 working day" is a placeholder. |
| DD-6 | Palette and the token ticket as the product's visual identity | **Decided by owner, 3 Dec 2026**: primary is the gradient `#00206C` to `#2F5FD1` (Section 2.1) |
| DD-7 | No logo exists. The product name is set as plain text in Mukta 800. | Approve for MVP. Commission a logo later if wanted. |
| DD-8 | Dark theme in MVP | **Decided by owner, 3 Dec 2026**: light and dark themes, following the device by default (Section 2.2) |

## 19. Design assumptions

| ID | Assumption |
|---|---|
| DA-1 | Replaced by DD-8: light and dark themes |
| DA-2 | The baseline device is an Android phone 360 wide |
| DA-3 | The doctor dashboard is in English only, per PRD A-14, but is built with start and end alignment so other languages can be added |
| DA-4 | Emergency numbers shown in examples are placeholders. Real numbers come from the doctor's profile. |
| DA-5 | Undo for queue actions is available for 5 seconds |

---

*End of DESIGN.md. New screens and components must be built from the rules in this file. If a new need cannot be met by these rules, update this file first.*