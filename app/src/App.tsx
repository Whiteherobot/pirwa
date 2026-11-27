import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { SesionProvider } from "./lib/sesion";
import { Iconos } from "./ui";
import { MarcoRol, Pendiente } from "./pantallas/comun";
import ElegirRol from "./pantallas/ElegirRol";
import InicioMama from "./pantallas/mama/Inicio";
import PanelHijo from "./pantallas/hijo/Panel";

const router = createBrowserRouter([
  { path: "/", element: <ElegirRol /> },
  {
    path: "/mama",
    element: (
      <MarcoRol
        rol="mama"
        pestanas={[
          { a: "/mama", texto: "Inicio", icono: Iconos.inicio },
          { a: "/mama/pagos", texto: "Mis pagos", icono: Iconos.pagos },
          { a: "/mama/ayuda", texto: "Ayuda", icono: Iconos.ayuda },
        ]}
      />
    ),
    children: [
      { index: true, element: <InicioMama /> },
      { path: "pagos", element: <Pendiente titulo="Mis pagos" tarea="A5" /> },
      { path: "ayuda", element: <Pendiente titulo="Ayuda" tarea="una fase posterior" /> },
    ],
  },
  {
    path: "/hijo",
    element: (
      <MarcoRol
        rol="hijo"
        ancha
        pestanas={[
          { a: "/hijo", texto: "Inicio", icono: Iconos.inicio },
          { a: "/hijo/comercios", texto: "Reglas", icono: Iconos.comercios },
          { a: "/hijo/recibos", texto: "Recibos", icono: Iconos.recibos },
        ]}
      />
    ),
    children: [
      { index: true, element: <PanelHijo /> },
      { path: "comercios", element: <Pendiente titulo="Reglas de la plata" tarea="A6" /> },
      { path: "recibos", element: <Pendiente titulo="Recibos" tarea="A6" /> },
    ],
  },
  {
    path: "/comercio",
    element: (
      <MarcoRol
        rol="comercio"
        pestanas={[
          { a: "/comercio", texto: "Cobrar", icono: Iconos.cobrar },
          { a: "/comercio/retirar", texto: "Retirar", icono: Iconos.banco },
        ]}
      />
    ),
    children: [
      { index: true, element: <Pendiente titulo="Cobrar con QR" tarea="A7" /> },
      { path: "retirar", element: <Pendiente titulo="Retirar a banco" tarea="A7" /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default function App() {
  return (
    <SesionProvider>
      <RouterProvider router={router} />
    </SesionProvider>
  );
}
