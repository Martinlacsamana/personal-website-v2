// Preloaded into the test build so the prerendered footer year matches FROZEN_TIME.
const RealDate = Date;
const offset = RealDate.parse("2026-07-01T12:00:00Z") - RealDate.now();

class PinnedDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(RealDate.now() + offset);
    else super(...args);
  }
  static now() {
    return RealDate.now() + offset;
  }
  static [Symbol.hasInstance](value) {
    return value instanceof RealDate;
  }
}

globalThis.Date = PinnedDate;
