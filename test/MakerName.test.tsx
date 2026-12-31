import { render } from "@testing-library/react";
import * as React from "react";
import { expect, test } from "vitest";
import { MakerName } from "../src/components/MakerName.js";

const flagsOf = (makerName: string, nationality: string) => {
  const { container } = render(
    <MakerName
      level={{
        makerName: { value: makerName, slug: "maker" },
        nationality,
        makerId: "AAA-AAA-AAA, BBB-BBB-BBB",
      }}
    />
  );
  return [...container.querySelectorAll(".fi")].map((flag) =>
    [...flag.classList].filter((name) => name.startsWith("fi-"))
  );
};

test("a collab level shows each maker's own flag", () => {
  expect(flagsOf("One, Two", "CA, US")).toEqual([["fi-ca"], ["fi-us"]]);
  expect(flagsOf("One, Two", "BE, US")).toEqual([["fi-be"], ["fi-us"]]);
});

test("a level by one maker shows that maker's flag", () => {
  expect(flagsOf("One", "CA")).toEqual([["fi-ca"]]);
});
