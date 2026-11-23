"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { positionTour } from "@/lib/tourPosition";

const consulta = {
  target: "record-search",
  path: "/consulta",
  title: "Consulta tus oficios",
  text: "Busca por folio, asunto o comunidad. Si recuerdas el día de recepción, usa la fecha de registro.",
};
const detalle = {
  target: "record-details",
  path: "/consulta",
  title: "Abre un oficio",
  text: "Usa el icono del ojo para ver los detalles y abrir el documento adjunto. El botón PDF descarga una ficha del oficio.",
};
const buzon = {
  target: "inbox",
  path: "/buzon",
  title: "Revisa el buzón",
  text: "Aquí puedes consultar los avisos de nuevos oficios y abrir sus detalles.",
};
const captura = {
  target: "record-folio",
  path: "/formulario",
  title: "Registra un oficio recibido",
  text: "Captura el folio del documento físico, el asunto y los datos de registro. Puedes adjuntar el PDF antes de guardar.",
};
const seleccion = {
  target: "record-selection",
  path: "/consulta",
  title: "Trabaja con varios oficios",
  text: "Marca los oficios para descargar sus fichas en un ZIP. Si eliges eliminar, el sistema te pide confirmar.",
};
const usuarios = {
  target: "create-user",
  path: "/roles",
  title: "Administra usuarios y permisos",
  text: "Usa el botón + para crear una cuenta. Desde el icono de edición puedes actualizar su correo, área y rol.",
};

const tema = {
  target: "theme",
  path: "/consulta",
  title: "Cambia entre modo claro y oscuro",
  text: "El botón de la esquina superior derecha alterna el modo claro y el oscuro. La luna activa el oscuro y el sol vuelve al claro. Tu preferencia se guarda en este navegador.",
};
const sonido = {
  target: "sound",
  path: "/consulta",
  title: "Controla las alertas sonoras",
  text: "El botón de altavoz, en la esquina inferior derecha, activa o silencia los avisos del buzón y los cambios de estado. El audio empieza silenciado y tu elección se guarda en este navegador.",
};

const seguimiento = {
  target: "tracking-search",
  path: "/seguimiento",
  title: "Consulta el seguimiento",
  text: "Revisa la dirección asignada, el estado actual, su último cambio y las respuestas o documentos adjuntos.",
};

const tours = {
  User: [consulta, detalle, buzon, tema, sonido],
  Admin: [consulta, captura, seleccion, buzon, seguimiento, tema, sonido],
  SuperAdmin: [consulta, captura, seleccion, buzon, seguimiento, usuarios, tema, sonido],
};

const tourStorageKey = (userId, role, secretaria) =>
  (secretaria ? "municipal-tour-v1:" : "general-tour-v1:") + userId + ":" + role;

export function restartSystemTour(userId, role, secretaria) {
  localStorage.removeItem(tourStorageKey(userId, role, secretaria));
  return tours[role][0].path;
}

export default function SystemTour({ userId, role, secretaria, pathname, navigate }) {
  const steps = tours[role];
  const storageKey = tourStorageKey(userId, role, secretaria);
  const [index, setIndex] = useState(null);
  const heading = useRef(null);
  const panel = useRef(null);
  const [geometry, setGeometry] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    const step = Number(saved);
    setIndex(saved === "done" ? null : Number.isInteger(step) && steps[step] ? step : 0);
  }, [storageKey, steps]);

  const current = steps[index];
  const onStepPage = current?.path === pathname;

  useEffect(() => {
    if (!current || !panel.current) return;
    let frame;
    let scrolled = false;

    const measure = () => {
      frame = undefined;
      const modal = document.querySelector("dialog[open]");
      const target = onStepPage
        ? document.querySelector('[data-tour="' + current.target + '"]') ||
          (current === detalle ? document.querySelector('[data-tour="record-table"]') : null)
        : null;
      let rect = target?.getBoundingClientRect();
      if (rect && !scrolled) {
        scrolled = true;
        if (rect.top < 12 || rect.bottom > window.innerHeight - 12 ||
            rect.left < 12 || rect.right > window.innerWidth - 12) {
          target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
          rect = target.getBoundingClientRect();
        }
      }
      const visible = rect && rect.width > 0 && rect.height > 0
        && rect.bottom > 0 && rect.top < window.innerHeight
        && rect.right > 0 && rect.left < window.innerWidth;
      const targetBox = visible ? {
        top: Math.max(4, rect.top - 5), left: Math.max(4, rect.left - 5),
        width: Math.min(rect.width + 10, window.innerWidth - Math.max(4, rect.left - 5) - 4),
        height: Math.min(rect.bottom + 5, window.innerHeight - 4) - Math.max(4, rect.top - 5),
      } : null;
      const next = {
        ...positionTour(visible ? rect : null, panel.current.getBoundingClientRect(),
          { width: window.innerWidth, height: window.innerHeight }),
        target: targetBox,
        hidden: !!modal,
        emptyDetails: current === detalle && !document.querySelector('[data-tour="record-details"]'),
      };
      setGeometry((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(panel.current);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["open", "data-tour"] });
    window.addEventListener("resize", schedule);
    document.addEventListener("scroll", schedule, true);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      document.removeEventListener("scroll", schedule, true);
    };
  }, [current, onStepPage]);

  useEffect(() => {
    if (geometry?.hidden === false) heading.current?.focus({ preventScroll: true });
  }, [index, onStepPage, geometry?.hidden]);

  if (!current) return null;

  const goTo = (nextIndex) => {
    const next = steps[nextIndex];
    localStorage.setItem(storageKey, String(nextIndex));
    setIndex(nextIndex);
    if (next.path !== pathname) navigate(next.path);
  };

  const finish = () => {
    localStorage.setItem(storageKey, "done");
    setIndex(null);
  };
  const last = index === steps.length - 1;

  const text = geometry?.emptyDetails && onStepPage && current === detalle
    ? "Aquí aparecerán tus oficios. Cuando haya registros, el icono del ojo abrirá los detalles y el botón PDF descargará su ficha."
    : !secretaria && current === captura
      ? "El folio se completa automáticamente. Captura remitente, cargos, destinatario y asunto, elige las áreas de destino y adjunta el documento antes de guardar."
      : current.text;

  return createPortal(
    <>
      {geometry?.target && !geometry.hidden && (
        <div aria-hidden="true" className="pointer-events-none fixed z-[70] rounded-md border-2 border-[#BC995B]"
          style={{ ...geometry.target, boxShadow: "0 0 0 2px #691b31" }} />
      )}
      {geometry?.arrow && !geometry.hidden && (
        <span aria-hidden="true" className="pointer-events-none fixed z-[81] size-3 rotate-45 border-[#BC995B] bg-white"
          style={{ left: geometry.left + geometry.arrow.left - 6,
            ...(geometry.arrow.side === "top"
              ? { top: geometry.top - 6, borderLeftWidth: 1, borderTopWidth: 1 }
              : { top: geometry.top + (panel.current?.getBoundingClientRect().height ?? 0) - 6,
                borderRightWidth: 1, borderBottomWidth: 1 }) }} />
      )}
      <aside ref={panel} aria-labelledby="system-tour-title"
        className="fixed z-[80] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-xl border border-[#BC995B] bg-white p-5 text-[#262626] shadow-xl"
        style={{
          top: geometry?.top ?? 12, left: geometry?.left ?? 12,
          width: geometry?.width ?? "min(360px, calc(100vw - 24px))",
          visibility: geometry && !geometry.hidden ? "visible" : "hidden",
        }}
        onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); finish(); } }}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-[#594b44]">Paso {index + 1} de {steps.length}</p>
          <button type="button" onClick={finish} aria-label="Cerrar tutorial"
            className="grid min-h-8 min-w-8 place-items-center rounded text-[#691B31]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <h2 id="system-tour-title" tabIndex={-1} ref={heading}
          className="mb-2 text-lg font-semibold text-[#691B31] focus:outline-none">
          {onStepPage ? current.title : "Recorrido de bienvenida"}
        </h2>
        <p className="text-base">{onStepPage ? text : "Puedes retomar el recorrido donde lo dejaste."}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {onStepPage && index > 0 && (
            <button type="button" onClick={() => goTo(index - 1)} className="municipal-secondary">Anterior</button>
          )}
          <button type="button"
            onClick={() => !onStepPage ? goTo(index) : last ? finish() : goTo(index + 1)}
            className="municipal-primary">
            {!onStepPage ? "Retomar" : last ? "Finalizar" : "Continuar"}
          </button>
          {!last && <button type="button" onClick={finish} className="min-h-11 px-2 text-sm underline">Omitir</button>}
        </div>
      </aside>
    </>,
    document.body
  );
}
