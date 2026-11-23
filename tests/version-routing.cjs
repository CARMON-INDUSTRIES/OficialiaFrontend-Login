const assert = require("node:assert/strict");
const fs = require("node:fs");
const { transformSync } = require("next/dist/build/swc");

let profile;
const redirects = [];
const source = fs.readFileSync("src/components/VersionScreen.jsx", "utf8");
const { code } = transformSync(source, {
  jsc: {
    parser: { syntax: "ecmascript", jsx: true },
    transform: { react: { runtime: "automatic" } },
  },
  module: { type: "commonjs" },
});
const result = { exports: {} };
const resolve = (name) => {
  if (name === "next/dynamic") return (loader) => {
    const component = () => null;
    component.source = loader.toString();
    return component;
  };
  if (name === "next/navigation") return { useRouter: () => ({ replace: (url) => redirects.push(url) }) };
  if (name === "react") return { useEffect: (effect) => effect() };
  if (name === "./SystemVersionProvider") return { useSystemVersion: () => profile };
  return require(name);
};
new Function("module", "exports", "require", code)(result, result.exports, resolve);
const render = result.exports.default;

for (const role of ["User", "Admin", "SuperAdmin"]) {
  for (const secretaria of [true, false]) {
    profile = { user: { id: "sample", areaId: secretaria ? 2 : 3, roles: [role] }, secretaria };
    const consultation = render({ screen: "consulta" });
    assert.match(consultation.type.source, /Consulta/);
    for (const screen of ["formulario", "roles", "seguimiento"]) {
      redirects.length = 0;
      const element = render({ screen });
      const allowed = screen === "roles" ? role === "SuperAdmin"
        : role !== "User";
      assert.equal(redirects.length === 0, allowed, role + " / " + secretaria + " / " + screen);
      if (allowed) {
        assert.match(element.type.source, /Layout/);
      }
    }
  }
}
console.log("Versiones general/Secretaría y permisos de los tres roles verificados.");

const providerSource = fs.readFileSync("src/components/SystemVersionProvider.jsx", "utf8");
const providerCode = transformSync(providerSource, {
  jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } },
  module: { type: "commonjs" },
}).code;
let testUser;
let stateIndex;
const providerModule = { exports: {} };
const providerResolve = (name) => {
  if (name === "react") return {
    createContext: () => ({ Provider: () => null }),
    useContext: () => null,
    useEffect: () => {},
    useState: () => [[testUser, "", 0][stateIndex++], () => {}],
  };
  if (name === "next/navigation") return { usePathname: () => "/consulta", useRouter: () => ({}) };
  if (name === "@/lib/currentUser") return {};
  return require(name);
};
new Function("module", "exports", "require", providerCode)(
  providerModule, providerModule.exports, providerResolve
);
for (const areaId of [2, 1, 3, null]) {
  testUser = { id: "sample", areaId, roles: ["SuperAdmin"] };
  stateIndex = 0;
  const element = providerModule.exports.SystemVersionProvider({ children: "screen" });
  assert.equal(element.props.value.secretaria, areaId === 2);
}
console.log("Área 2 selecciona Secretaría; áreas 1, 3 y sin asignación seleccionan general.");

const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const formCode = transformSync(fs.readFileSync("src/components/Formulario.jsx", "utf8"), {
  jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } },
  module: { type: "commonjs" },
}).code;
const formModule = { exports: {} };
const formResolve = (name) => {
  if (name === "react") return {
    ...React,
    useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
    useRef: (value) => ({ current: value }),
    useEffect: () => {},
  };
  if (name === "react-select") return () => null;
  if (name === "./SystemVersionProvider") return { useSystemVersion: () => profile };
  if (name === "next/navigation") return { useRouter: () => ({}) };
  if (name === "@/lib/apiBase") return { apiBase: "/api" };
  if (name === "./OficioFields") return { fieldClass: "", buttonClass: "", selectStyles: {} };
  return require(name);
};
new Function("module", "exports", "require", formCode)(formModule, formModule.exports, formResolve);
for (const secretaria of [true, false]) {
  profile = { secretaria };
  const html = renderToStaticMarkup(formModule.exports.default());
  for (const name of ["remitente", "cargoRemitente", "cargoDestinatario"]) {
    assert.equal(html.includes('name="' + name + '"'), !secretaria, name);
  }
  const folio = html.match(/<input[^>]*name="folio"[^>]*>/)[0];
  assert.equal(folio.includes('readonly=""'), !secretaria);
  for (const name of ["tipoDocumento", "calle", "telefono"]) {
    assert.equal(html.includes('name="' + name + '"'), secretaria);
  }
}
console.log("Campos generales, folio por versión y datos de contacto verificados.");
