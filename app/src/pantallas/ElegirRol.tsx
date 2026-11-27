// Entrada de la demo: elegir desde qué lado se mira la app.
// Los logins de verdad (Google / Phantom) llegan en A3, A4 y A6.

import { useNavigate } from "react-router";
import { Boton, Chip, Pantalla } from "../ui";
import { USAR_MOCK, useSesion, type Rol } from "../lib/sesion";

const ROLES: { rol: Rol; titulo: string; detalle: string }[] = [
  { rol: "mama", titulo: "Soy la familia", detalle: "Rosa · Cuenca. Paga con QR y reparte en casa." },
  { rol: "hijo", titulo: "Envío desde lejos", detalle: "Diego · Nueva York. Recarga, pone reglas y ve recibos." },
  { rol: "comercio", titulo: "Tengo un comercio", detalle: "Farmacia Don Bosco. Cobra con QR." },
];

export default function ElegirRol() {
  const { entrar } = useSesion();
  const ir = useNavigate();

  return (
    <Pantalla>
      <h1 className="pantalla__titulo">encargo</h1>
      <p className="texto-2">Cuida a los tuyos desde lejos.</p>
      <Chip tipo={USAR_MOCK ? "dinero" : "exito"}>{USAR_MOCK ? "Datos de prueba" : "Red de prueba de Solana"}</Chip>
      {ROLES.map((r) => (
        <Boton
          key={r.rol}
          variante="secundario"
          style={{ flexDirection: "column", alignItems: "flex-start", textAlign: "left", padding: 18, minHeight: 88 }}
          onClick={() => {
            if (r.rol !== "comercio") return ir(`/${r.rol}/entrar`);
            entrar(r.rol);
            ir(`/${r.rol}`);
          }}
        >
          <span style={{ fontSize: 20 }}>{r.titulo}</span>
          <span className="texto-2" style={{ fontWeight: 400 }}>
            {r.detalle}
          </span>
        </Boton>
      ))}
    </Pantalla>
  );
}
