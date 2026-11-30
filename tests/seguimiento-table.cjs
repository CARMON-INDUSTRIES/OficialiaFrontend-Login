const assert = require("node:assert/strict");
const fs = require("node:fs");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { transformSync } = require("next/dist/build/swc");

const record = {
  creadorNombre: "usuario_prueba", creadorArea: "Sistemas",
  id: 1, folio: 120, statusDescripcion: "En proceso", fechaCambioEstado: "2026-11-26T12:00:00Z",
  respuestaCorrecta: 3, mensajeRespuesta: "Se recibió la documentación completa.",
  documentoRespuesta: "https://example.com/respuesta.pdf",
};
const { code } = transformSync(fs.readFileSync("src/components/Seguimiento.jsx", "utf8"), {
  jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } },
  module: { type: "commonjs" },
});
let states;
const result = { exports: {} };
const resolve = (name) => {
  if (name === "react") return { ...React, useState: () => [states.shift(), () => {}],
    useEffect: () => {}, useCallback: (callback) => callback };
  if (name === "./SystemVersionProvider") return { useSystemVersion: () => ({ secretaria: true }) };
  if (name === "@/lib/apiBase") return { apiBase: "/api" };
  if (name === "./OficioDialog") return {};
  return require(name);
};
new Function("module", "exports", "require", code)(result, result.exports, resolve);
for (const response of [true, false]) {
  states = [[{ ...record, respuestaCorrecta: response ? 3 : null }], null, "", false, false, "", null];
  const html = renderToStaticMarkup(result.exports.default());
  assert.match(html, />Estado<\/th>/);
  assert.match(html, />Respuesta<\/th>/);
  assert.match(html, /En proceso/);
  assert(html.includes(record.creadorNombre));
  assert(html.includes(record.creadorArea));
  assert.match(html, /Último cambio/);
  assert.equal(html.includes(record.mensajeRespuesta), response);
  assert.equal(html.includes(record.documentoRespuesta), response);
  assert.equal(html.includes("Sin respuesta registrada"), !response);
}
console.log("Estado, mensaje del buzón, documento de respuesta y oficio sin respuesta verificados.");
