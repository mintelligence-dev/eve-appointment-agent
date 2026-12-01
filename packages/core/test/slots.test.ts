// Unit tests for the free-slot maths in agent/lib/slots.ts. It makes no network calls,
// so these run without Google or LINE credentials: `npm test`.

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookingRules, DateOverride } from "../agent/lib/config-schema.ts";
import {
  computeAvailableSlots,
  dayStatus,
  isValidDate,
  localToMs,
  mergeSlotResults,
  validateBookingStart,
  type DayCalendar,
} from "../agent/lib/slots.ts";

// Open 10:00–12:00, closed on Sundays, a slot every 30 minutes,
// booking up to 14 days ahead and at least 60 minutes before the start.
const rules: BookingRules = {
  openTime: "10:00",
  closeTime: "12:00",
  closedWeekdays: [0],
  slotStepMinutes: 30,
  bookingWindowDays: 14,
  minLeadMinutes: 60,
};

// Tuesday 1 December 2026, 08:00 Bangkok time.
const NOW = localToMs("2026-12-01", "08:00");

function busy(date: string, from: string, to: string) {
  return { startMs: localToMs(date, from), endMs: localToMs(date, to) };
}

function calendar(overrides: DateOverride[] = [], holidays: [string, string][] = []): DayCalendar {
  return { overrides: new Map(overrides.map((o) => [o.date, o])), holidays: new Map(holidays) };
}

describe("computeAvailableSlots", () => {
  const base = { rules, durationMinutes: 30, startDate: "2026-12-01", endDate: "2026-12-01", now: NOW };

  it("lists every start time that fits in opening hours", () => {
    const result = computeAvailableSlots({ ...base, busy: [] });
    assert.deepEqual(result.days[0].times, ["10:00", "10:30", "11:00", "11:30"]);
  });

  it("leaves out times that overlap a busy event", () => {
    const result = computeAvailableSlots({ ...base, busy: [busy("2026-12-01", "10:30", "11:00")] });
    assert.deepEqual(result.days[0].times, ["10:00", "11:00", "11:30"]);
  });

  it("leaves out a longer service that would run into a busy event", () => {
    const result = computeAvailableSlots({
      ...base,
      durationMinutes: 60,
      busy: [busy("2026-12-01", "11:00", "11:30")],
    });
    // 10:00–11:00 fits; 10:30–11:30 and 11:00–12:00 overlap the event.
    assert.deepEqual(result.days[0].times, ["10:00"]);
  });

  it("respects the minimum lead time", () => {
    const result = computeAvailableSlots({ ...base, now: localToMs("2026-12-01", "10:10"), busy: [] });
    assert.deepEqual(result.days[0].times, ["11:30"]);
  });

  it("filters by timeFrom and timeTo", () => {
    const result = computeAvailableSlots({ ...base, timeFrom: "10:30", timeTo: "11:30", busy: [] });
    assert.deepEqual(result.days[0].times, ["10:30", "11:00"]);
  });

  it("reports closed weekdays and holidays with a reason", () => {
    const result = computeAvailableSlots({
      ...base,
      startDate: "2026-12-05",
      endDate: "2026-12-07",
      busy: [],
      calendar: calendar([], [["2026-12-05", "Test holiday"]]),
    });
    assert.deepEqual(
      result.closedDays.map((d) => d.date),
      ["2026-12-05", "2026-12-06"],
    );
    assert.match(result.closedDays[0].reason, /Test holiday/);
    assert.deepEqual(
      result.days.map((d) => d.date),
      ["2026-12-07"],
    );
  });

  it("clips the range to the booking window and says so", () => {
    const result = computeAvailableSlots({ ...base, startDate: "2026-11-28", endDate: "2026-12-31", busy: [] });
    assert.equal(result.searchedFrom, "2026-12-01");
    assert.equal(result.searchedTo, "2026-12-14");
    assert.equal(result.notes.length, 2);
  });

  it("returns no range when the request is outside the booking window", () => {
    const result = computeAvailableSlots({ ...base, startDate: "2027-02-01", endDate: "2027-02-02", busy: [] });
    assert.equal(result.searchedFrom, null);
    assert.equal(result.days.length, 0);
  });
});

describe("dayStatus", () => {
  it("opens a normally closed day when the closures tab says open, with special hours", () => {
    const status = dayStatus(
      rules,
      "2026-12-06",
      calendar([{ date: "2026-12-06", open: true, openTime: "09:00", closeTime: "11:00", note: "" }]),
    );
    assert.deepEqual(status, { open: true, openTime: "09:00", closeTime: "11:00", special: true, note: "" });
  });

  it("lets a closures-tab override beat a holiday", () => {
    const status = dayStatus(
      rules,
      "2026-12-07",
      calendar([{ date: "2026-12-07", open: true, note: "" }], [["2026-12-07", "Test holiday"]]),
    );
    assert.equal(status.open, true);
  });

  it("closes a day marked closed in the closures tab", () => {
    const status = dayStatus(rules, "2026-12-07", calendar([{ date: "2026-12-07", open: false, note: "Training" }]));
    assert.equal(status.open, false);
    assert.match(status.open ? "" : status.reason, /Training/);
  });
});

describe("validateBookingStart", () => {
  const service = { name: "Consultation", minutes: 30 };

  it("accepts a valid start", () => {
    assert.equal(validateBookingStart(rules, service, "2026-12-02", "10:30", NOW), null);
  });

  it("rejects a start that is not on the slot step", () => {
    assert.notEqual(validateBookingStart(rules, service, "2026-12-02", "10:15", NOW), null);
  });

  it("rejects a booking that would end after closing time", () => {
    assert.notEqual(validateBookingStart(rules, { ...service, minutes: 60 }, "2026-12-02", "11:30", NOW), null);
  });

  it("rejects a closed day, a date outside the window and an impossible date", () => {
    assert.notEqual(validateBookingStart(rules, service, "2026-12-06", "10:00", NOW), null);
    assert.notEqual(validateBookingStart(rules, service, "2026-12-20", "10:00", NOW), null);
    assert.notEqual(validateBookingStart(rules, service, "2026-02-31", "10:00", NOW), null);
  });

  it("rejects a start inside the minimum lead time", () => {
    assert.notEqual(validateBookingStart(rules, service, "2026-12-01", "10:00", localToMs("2026-12-01", "09:30")), null);
  });
});

describe("mergeSlotResults", () => {
  it("offers a time when at least one staff member is free", () => {
    const query = { rules, durationMinutes: 30, startDate: "2026-12-01", endDate: "2026-12-01", now: NOW };
    const a = computeAvailableSlots({ ...query, busy: [busy("2026-12-01", "10:00", "11:00")] });
    const b = computeAvailableSlots({ ...query, busy: [busy("2026-12-01", "11:00", "12:00")] });
    assert.deepEqual(mergeSlotResults([a, b]).days[0].times, ["10:00", "10:30", "11:00", "11:30"]);
  });
});

describe("isValidDate", () => {
  it("rejects dates that do not exist", () => {
    assert.equal(isValidDate("2026-02-31"), false);
    assert.equal(isValidDate("2026-02-28"), true);
  });
});
