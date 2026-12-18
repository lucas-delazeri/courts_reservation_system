// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import { TextEncoder as NodeTextEncoder } from "util";
import "@testing-library/jest-dom";

jest.mock("./components/LocationMap", () => ({
  __esModule: true,
  default: ({
    onChange,
  }: {
    onChange: (position: { latitude: number; longitude: number }) => void;
  }) => {
    const React = require("react") as typeof import("react");
    return React.createElement(
      "button",
      {
        type: "button",
        onClick: () => onChange({ latitude: -23.55, longitude: -46.63 }),
      },
      "Selecionar ponto no mapa",
    );
  },
}));

Object.defineProperty(globalThis, "TextEncoder", {
  value: NodeTextEncoder,
});
