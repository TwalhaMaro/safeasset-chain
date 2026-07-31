import "@testing-library/jest-dom/vitest";

if (!globalThis.crypto?.randomUUID) {
  globalThis.crypto = {
    ...globalThis.crypto,
    randomUUID: () => "00000000-0000-0000-0000-000000000000"
  };
}
