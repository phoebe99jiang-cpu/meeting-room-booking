# Roomly

**[Open the live demo](https://phoebe99jiang-cpu.github.io/meeting-room-booking/)** · No sign-in required

A meeting room scheduler built with React, TypeScript and Vite. Find a room, select a start and end slot, and manage your bookings in English or Chinese.

The React migration preserves the original booking rules and browser storage format. [Read the migration guide in Chinese](docs/migration.md).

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
| [types.ts](src/types.ts) | Typed rooms, selections, persisted bookings, modal states and validation outcomes |
| [schedule.ts](src/schedule.ts) | Local time, sample meetings, free-slot search and validation |
| [Timeline.tsx](src/components/Timeline.tsx) | Click and tap selection, fixed room column and scroll controls |
| [BookingForm.tsx](src/components/BookingForm.tsx) | Controlled fields, capacity checks and conflict feedback |
| [storage.ts](src/storage.ts) | IndexedDB transactions, ownership and revision checks |
| [useBookings.ts](src/useBookings.ts) | Clock, tab updates and refresh ordering |
| [App.tsx](src/App.tsx) | Filters, user selection and calendar navigation |
| [schedule.test.ts](tests/schedule.test.ts) | Time boundaries, overlaps, simultaneous writes and stale edits |
| [booking-flow.ts](scripts/booking-flow.ts) | Run `npm run test:browser` after building to test booking and conflict handling in Chrome |

**Time model.** Every date has 18 half-hour cells in Kuala Lumpur time (UTC+8). Index 0 is 09:00 and the exclusive end index 18 is 18:00. A booking that ends at 10:00 can sit next to one starting at 10:00. A selection conflicts when the room and date match and `a.start < b.end && b.start < a.end`. This catches occupied slots even when both endpoints are free.

**Duration limit.** A single booking can cover up to four consecutive half-hour slots (two hours). Selecting a fifth slot keeps the original start so you can retry. End time options stop at the next meeting, the two-hour limit or 18:00, whichever comes first. The storage transaction checks the same rules on creation and editing.

**Past slots.** At 14:10 the first possible start is 14:30. The UI refreshes every second and checks again inside the write transaction. Dates in the past remain viewable. After the last start time the app initially shows tomorrow.

**Concurrency.** IndexedDB serialises writes on the booking store. Each write reads the current bookings and checks for conflicts before saving in the same transaction. A revision number prevents a stale edit from overwriting a newer one. BroadcastChannel tells other tabs to reload their data.

## Scope

The rooms, people and meetings are fictional. Room photos are AI-generated. Bookings stay in the current browser and origin. A local file and a localhost URL have separate storage. Switching demo users simulates ownership for this exercise. A shared deployment across devices would require authentication, a server clock and a database that enforces non-overlapping reservations.

The React migration was implemented with AI coding assistance. See [third-party notices](THIRD_PARTY_NOTICES.txt) for React, Lucide and Inter credits.
