use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Este comercio no está registrado")]
    ComercioNoRegistrado,
    #[msg("No alcanza el saldo")]
    SaldoInsuficiente,
    #[msg("El monto debe ser mayor que cero")]
    MontoInvalido,
    #[msg("Categoría inválida")]
    CategoriaInvalida,
    #[msg("El nombre es demasiado largo")]
    NombreMuyLargo,
    #[msg("La reserva de emergencia no puede superar el saldo")]
    EmergenciaInvalida,
    #[msg("Desbordamiento aritmético")]
    Desbordamiento,
    #[msg("La suma de los bolsillos no es igual al pago")]
    SumaNoCuadra,
    #[msg("Este pago ya fue repartido")]
    ReciboYaRepartido,
    #[msg("La emergencia solo sirve para salud")]
    EmergenciaSoloSalud,
}
