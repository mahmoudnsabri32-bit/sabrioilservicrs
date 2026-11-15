import { describe, expect, it } from "vitest";
import { checkupDate, isCheckupDue } from "./checkup";

describe("checkup", () => {
  it("is halfway between last service and next service", () => {
    expect(checkupDate("2026-01-01", "2026-07-01")).toBe("2026-04-01");
  });
  it("no next date → no checkup", () => {
    expect(checkupDate("2026-01-01", null)).toBeNull();
  });
  it("due when halfway date reached", () => {
    expect(isCheckupDue("2026-04-01", "2026-04-01")).toBe(true);
    expect(isCheckupDue("2026-04-02", "2026-04-01")).toBe(false);
  });
});
