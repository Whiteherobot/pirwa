// Base de datos de cuentas (Neon Postgres). Solo guarda lo que no vive en la cadena:
// quién es quién (correo, nombre, rol), su llave cifrada y el vínculo hijo ↔ familia.

import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL.");
export const sql = neon(url);

let lista: Promise<void> | null = null;
/** Crea las tablas la primera vez (idempotente). */
export function esquema(): Promise<void> {
  lista ??= (async () => {
    await sql`create table if not exists usuarios (
      id uuid primary key default gen_random_uuid(),
      email text unique not null,
      nombre text not null,
      rol text not null check (rol in ('envia', 'familia')),
      clave_hash text not null,
      direccion text unique not null,
      llave_cifrada text not null,
      creado timestamptz not null default now()
    )`;
    await sql`create table if not exists encargos (
      id uuid primary key default gen_random_uuid(),
      codigo text unique not null,
      hijo_id uuid not null unique references usuarios(id),
      familia_id uuid unique references usuarios(id),
      nombre_familia text not null,
      estado text not null default 'invitado' check (estado in ('invitado', 'por_crear', 'activo')),
      creado timestamptz not null default now()
    )`;
  })().catch((e) => {
    lista = null;
    throw e;
  });
  return lista;
}

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  rol: "envia" | "familia";
  clave_hash: string;
  direccion: string;
  llave_cifrada: string;
}

export interface Encargo {
  id: string;
  codigo: string;
  hijo_id: string;
  familia_id: string | null;
  nombre_familia: string;
  estado: "invitado" | "por_crear" | "activo";
}
