require('@testing-library/jest-dom');
const { configure } = require('@testing-library/react');

// The first test in a file loads lazy pages and compiles React Router,
// which can take a few seconds on slower machines.
configure({ asyncUtilTimeout: 15000 });
jest.setTimeout(40000);
