
      import { test, expect } from "@playwright/test";
      test("passes", () => {
        console.log("stdout marker");
        console.error("stderr marker");
        expect(1).toBe(1);
      });
    