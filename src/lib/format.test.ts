import { expect, it } from "vitest";
import { publicErrorLabel } from "./format";

it("describes an error by name, status and code, never by its message", () => {
  const http = Object.assign(new Error("secret"), { name: "HttpError", status: 404 });
  const network = Object.assign(new Error("secret", { cause: Object.assign(new Error("secret"), { code: "ENOTFOUND" }) }), {
    name: "HttpError",
    status: 500,
  });
  const gunzip = Object.assign(new Error("secret"), { code: "Z_DATA_ERROR" });
  const query = new Error("secret", { cause: Object.assign(new Error("secret"), { code: "ECONNREFUSED" }) });
  expect(publicErrorLabel(http)).toBe("HttpError 404");
  expect(publicErrorLabel(network)).toBe("HttpError 500 ENOTFOUND");
  expect(publicErrorLabel(gunzip)).toBe("Error Z_DATA_ERROR");
  expect(publicErrorLabel(query)).toBe("Error ECONNREFUSED");
  expect(publicErrorLabel(new TypeError("secret"))).toBe("TypeError");
  expect(publicErrorLabel("secret")).toBe("unknown error");
});
