// Phantom vuelve aquí después de entrar con Google. Lleva a la pantalla de entrar del rol,
// que termina el ingreso en cuanto Phantom confirma la conexión.

import { Navigate } from "react-router";
import { rolPendiente } from "../wallet/phantom";

export default function Volver() {
  const rol = rolPendiente();
  return <Navigate to={rol ? `/${rol}/entrar` : "/"} replace />;
}
