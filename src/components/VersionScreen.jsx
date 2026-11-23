"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSystemVersion } from "./SystemVersionProvider";

const loading = () => <p className="p-6" role="status">Cargando pantalla…</p>;
const screens = {
  consulta: dynamic(() => import("./Consulta"), { loading, ssr: false }),
  formulario: dynamic(() => import("./Formulario"), { loading, ssr: false }),
  buzon: dynamic(() => import("./Buzon"), { loading, ssr: false }),
  roles: dynamic(() => import("./Roles"), { loading, ssr: false }),
  seguimiento: dynamic(() => import("./Seguimiento"), { loading, ssr: false }),
  register: dynamic(() => import("./Register"), { loading, ssr: false }),
};
const Layout = dynamic(() => import("./Layout"), { loading, ssr: false });

export default function VersionScreen({ screen }) {
  const { user } = useSystemVersion();
  const router = useRouter();
  const admin = user?.roles?.some((role) => role === "Admin" || role === "SuperAdmin");
  const allowed = screen === "roles" ? user?.roles?.includes("SuperAdmin")
    : ["formulario", "seguimiento", "register"].includes(screen) ? admin : true;
  const Screen = screens[screen];

  useEffect(() => {
    if (user && (!allowed || !Screen)) router.replace("/consulta");
  }, [user, allowed, Screen, router]);

  if (!user || !allowed || !Screen) return loading();
  // The consultation screen already includes its own version's layout.
  if (screen === "consulta" || screen === "register") return <Screen />;
  return <Layout><Screen /></Layout>;
}
