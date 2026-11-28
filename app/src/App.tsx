import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { SesionProvider } from "./lib/sesion";
import { ProveedorPhantom, RUTA_VUELTA } from "./wallet/phantom";
import Volver from "./pantallas/Volver";
import { Iconos } from "./ui";
import { ConPestanas, GuardiaRol } from "./pantallas/comun";
import Entrada from "./pantallas/Entrada";
import DemoGuiada from "./pantallas/DemoGuiada";
import { AbrirInvitacion, CrearCuenta, EntrarCuenta } from "./pantallas/cuenta/Cuenta";
import MiEncargo from "./pantallas/cuenta/MiEncargo";
import InicioMama from "./pantallas/mama/Inicio";
import EntrarMama from "./pantallas/mama/Entrar";
import Escanear from "./pantallas/mama/Escanear";
import Confirmar from "./pantallas/mama/Confirmar";
import Pagado from "./pantallas/mama/Pagado";
import NoSePudo from "./pantallas/mama/NoSePudo";
import MisPagos from "./pantallas/mama/MisPagos";
import PanelHijo from "./pantallas/hijo/Panel";
import Emergencia from "./pantallas/mama/Emergencia";
import { Cobrar, Recibido, RetirarBanco } from "./pantallas/comercio/Comercio";
import EntrarHijo from "./pantallas/hijo/Entrar";
import { DetalleRecibo, RecibosHijo } from "./pantallas/hijo/Recibos";
import { Recargar, Reglas, Retirar } from "./pantallas/hijo/Acciones";

const router = createBrowserRouter([
  { path: "/", element: <Entrada /> },
  { path: "/demo", element: <DemoGuiada /> },
  { path: "/cuenta/crear", element: <CrearCuenta /> },
  { path: "/cuenta/entrar", element: <EntrarCuenta /> },
  { path: "/cuenta/encargo", element: <MiEncargo /> },
  { path: "/i/:codigo", element: <AbrirInvitacion /> },
  { path: RUTA_VUELTA, element: <Volver /> },
  { path: "/mama/entrar", element: <EntrarMama /> },
  { path: "/hijo/entrar", element: <EntrarHijo /> },
  {
    path: "/mama",
    element: <GuardiaRol rol="mama" />,
    children: [
      {
        element: (
          <ConPestanas
            pestanas={[
              { a: "/mama", texto: "Inicio", icono: Iconos.inicio },
              { a: "/mama/pagos", texto: "Mis pagos", icono: Iconos.pagos },
            ]}
          />
        ),
        children: [
          { index: true, element: <InicioMama /> },
          { path: "pagos", element: <MisPagos /> },
          { path: "emergencia", element: <Emergencia /> },
        ],
      },
      // Pantalla completa, sin pestañas
      { path: "escanear", element: <Escanear /> },
      { path: "pagar", element: <Confirmar /> },
      { path: "pagado", element: <Pagado /> },
      { path: "no-se-pudo", element: <NoSePudo /> },
    ],
  },
  {
    path: "/hijo",
    element: <GuardiaRol rol="hijo" />,
    children: [
      {
        element: (
          <ConPestanas
            ancha
            pestanas={[
              { a: "/hijo", texto: "Inicio", icono: Iconos.inicio },
              { a: "/hijo/reglas", texto: "Reglas", icono: Iconos.comercios },
              { a: "/hijo/recibos", texto: "Recibos", icono: Iconos.recibos },
            ]}
          />
        ),
        children: [
          { index: true, element: <PanelHijo /> },
          { path: "reglas", element: <Reglas /> },
          { path: "recibos", element: <RecibosHijo /> },
          { path: "recibos/:id", element: <DetalleRecibo /> },
          { path: "recargar", element: <Recargar /> },
          { path: "retirar", element: <Retirar /> },
        ],
      },
    ],
  },
  {
    path: "/comercio",
    element: <GuardiaRol rol="comercio" />,
    children: [
      {
        element: (
          <ConPestanas
            pestanas={[
              { a: "/comercio", texto: "Cobrar", icono: Iconos.cobrar },
              { a: "/comercio/retirar", texto: "Retirar", icono: Iconos.banco },
            ]}
          />
        ),
        children: [
          { index: true, element: <Cobrar /> },
          { path: "retirar", element: <RetirarBanco /> },
        ],
      },
      { path: "recibido", element: <Recibido /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default function App() {
  return (
    <ProveedorPhantom>
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorPhantom>
  );
}
