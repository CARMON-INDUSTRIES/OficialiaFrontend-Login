"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getCachedUser, loadCurrentUser } from "@/lib/currentUser";

const VersionContext = createContext(null);
const privateRoutes = new Set(["/consulta", "/formulario", "/buzon", "/roles", "/seguimiento", "/register"]);

export function SystemVersionProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const needsSession = privateRoutes.has(pathname);

  useEffect(() => {
    if (!needsSession) {
      setUser(null);
      return;
    }
    let active = true;
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      router.replace("/login");
      return;
    }
    const cached = getCachedUser(token);
    setUser(cached && Object.hasOwn(cached, "areaId") ? cached : null);
    setError("");
    loadCurrentUser(token).then((profile) => {
      if (!active) return;
      if (!Object.hasOwn(profile, "areaId")) {
        setError("La API debe actualizarse para identificar el área de tu cuenta.");
        return;
      }
      setUser(profile);
    }).catch((failure) => {
      if (!active) return;
      setUser(null);
      if (failure.response?.status === 401) router.replace("/login");
      else setError("No se pudo consultar tu área. Inténtalo de nuevo.");
    });
    return () => { active = false; };
  }, [needsSession, pathname, retry, router]);

  const secretaria = user?.areaId === 2;


  return (
    <VersionContext.Provider value={{ user, secretaria }}>
      {needsSession && !user ? (
        <main className="grid min-h-screen place-content-center gap-4 p-6" role="status">
          <p>{error || "Cargando tu espacio de trabajo…"}</p>
          {error && <button type="button" onClick={() => setRetry((value) => value + 1)}
            className="municipal-primary">Reintentar</button>}
        </main>
      ) : children}
    </VersionContext.Provider>
  );
}

export function useSystemVersion() {
  return useContext(VersionContext);
}
