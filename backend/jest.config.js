module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/tests/**/*.test.js"],
  collectCoverageFrom: ["src/**/*.js", "!src/server.js"]
};

