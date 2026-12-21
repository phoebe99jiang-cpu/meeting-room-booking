# Roomly

[Open the live demo](https://phoebe99jiang-cpu.github.io/meeting-room-booking/)

A meeting room scheduler built with Vue 3, JavaScript and Vite. Find a room, select a start and end slot, and manage your bookings in English or Chinese.

![Roomly schedule with six meeting rooms and a half-hour grid](docs/schedule.png)

## Run locally

Use Node.js 22.12+ and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Run `npm test` for the unit and storage tests. Run `npm run build` to create `dist/index.html`, a self-contained page with the images, font and application bundled together. The generated file can be opened directly in Chrome or hosted on a static site such as GitHub Pages. For the most consistent storage behaviour across browsers, use `npm run preview` after building.

## Try the demo

1. Choose a date using the calendar or day arrows. The room column stays fixed as you scroll horizontally. The arrows beside **Rooms** move the timetable. Use the filters to find a room by floor, minimum capacity or equipment.
2. Click or tap a free slot to select 30 minutes. To extend it, click the last slot you need in the same room. Choosing 10:00 and 11:00 selects 10:00–11:30. A third click starts over. Switching rooms or picking an earlier slot also starts a new selection. Press Escape or use the × beside **Book** to clear it.
3. Review the room and time, then choose **Book** at the top right. Enter a title and headcount and confirm. Open **My bookings** to change or cancel a meeting before it starts. Grey cells are unavailable because their start times have passed.
4. To see a conflict, open the same URL in two tabs of one browser profile. Use the initials in the second tab to switch demo users. Select the same future opening and choose **Book** in both tabs. Confirm one meeting. The other tab reports a conflict.
5. Use the globe in the top bar to switch languages. Room names and meeting titles keep their original text.

## How it works

| File | Responsibility |
| --- | --- |
| [schedule.js](src/schedule.js) | Local time, sample meetings, free-slot search and validation |
| [Timeline.vue](src/components/Timeline.vue) | Click and tap selection, fixed room column and scroll controls |
| [BookingForm.vue](src/components/BookingForm.vue) | Reactive form, capacity checks and conflict feedback |
| [storage.js](src/storage.js) | IndexedDB transactions, ownership and revision checks |
| [App.vue](src/App.vue) | Filters, user selection, calendar navigation and tab updates |
| [schedule.test.js](tests/schedule.test.js) | Time boundaries, overlaps, simultaneous writes and stale edits |

**Time model.** Every date has 18 half-hour cells in Kuala Lumpur time (UTC+8). Index 0 is 09:00 and the exclusive end index 18 is 18:00. A booking that ends at 10:00 can sit next to one starting at 10:00. A selection conflicts when the room and date match and `a.start < b.end && b.start < a.end`. This catches occupied slots even when both endpoints are free.

**Duration limit.** A single booking can cover up to four consecutive half-hour slots (two hours). Selecting a fifth slot keeps the original start so you can retry. End time options stop at the next meeting, the two-hour limit or 18:00, whichever comes first. The storage transaction checks the same rules on creation and editing.

**Past slots.** At 14:10 the first possible start is 14:30. The UI refreshes every second and checks again inside the write transaction. Dates in the past remain viewable. After the last start time the app initially shows tomorrow.

**Concurrency.** IndexedDB serialises writes on the booking store. Each write reads the current bookings and checks for conflicts before saving in the same transaction. A revision number prevents a stale edit from overwriting a newer one. BroadcastChannel tells other tabs to reload their data.

## Scope

The rooms, people and meetings are fictional. Room photos are AI-generated. Bookings stay in the current browser and origin. A local file and a localhost URL have separate storage. Switching demo users simulates ownership for this exercise. A shared deployment across devices would require authentication, a server clock and a database that enforces non-overlapping reservations.

See [third-party notices](THIRD_PARTY_NOTICES.txt) for Vue, Lucide and Inter credits.
