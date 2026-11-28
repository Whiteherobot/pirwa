/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/remesa.json`.
 */
export type Remesa = {
  "address": "DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL",
  "metadata": {
    "name": "remesa",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Remesas con presupuesto en Solana"
  },
  "instructions": [
    {
      "name": "emergencyPay",
      "discriminator": [
        46,
        129,
        173,
        255,
        226,
        138,
        69,
        29
      ],
      "accounts": [
        {
          "name": "beneficiario",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "pagador",
          "docs": [
            "Paga el arriendo del recibo. Puede ser la misma mamá o quien patrocine las comisiones."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "remesa",
          "writable": true
        },
        {
          "name": "mint",
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "boveda",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "comercio",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  109,
                  101,
                  114,
                  99,
                  105,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "comercio.wallet",
                "account": "comercio"
              }
            ]
          }
        },
        {
          "name": "comercioToken",
          "writable": true
        },
        {
          "name": "recibo",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  105,
                  98,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "remesa.numRecibos",
                "account": "remesa"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "monto",
          "type": "u64"
        }
      ]
    },
    {
      "name": "fund",
      "discriminator": [
        218,
        188,
        111,
        221,
        152,
        113,
        174,
        7
      ],
      "accounts": [
        {
          "name": "hijo",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "remesa"
        },
        {
          "name": "mint",
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "origen",
          "writable": true
        },
        {
          "name": "boveda",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        }
      ],
      "args": [
        {
          "name": "monto",
          "type": "u64"
        }
      ]
    },
    {
      "name": "initializeRemesa",
      "discriminator": [
        106,
        197,
        196,
        117,
        4,
        189,
        155,
        125
      ],
      "accounts": [
        {
          "name": "hijo",
          "writable": true,
          "signer": true
        },
        {
          "name": "beneficiario"
        },
        {
          "name": "mint"
        },
        {
          "name": "remesa",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  109,
                  101,
                  115,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "hijo"
              },
              {
                "kind": "account",
                "path": "beneficiario"
              }
            ]
          }
        },
        {
          "name": "boveda",
          "docs": [
            "La bóveda es la cuenta asociada (ATA) de la remesa para el mint: cualquier",
            "billetera que le pague a la dirección de la remesa deposita directo aquí."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "limites",
          "type": {
            "array": [
              "u64",
              4
            ]
          }
        },
        {
          "name": "emergencia",
          "type": "u64"
        }
      ]
    },
    {
      "name": "pay",
      "discriminator": [
        119,
        18,
        216,
        65,
        192,
        117,
        122,
        220
      ],
      "accounts": [
        {
          "name": "beneficiario",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "pagador",
          "docs": [
            "Paga el arriendo del recibo. Puede ser la misma mamá o quien patrocine las comisiones."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "remesa",
          "writable": true
        },
        {
          "name": "mint",
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "boveda",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "comercio",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  109,
                  101,
                  114,
                  99,
                  105,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "comercio.wallet",
                "account": "comercio"
              }
            ]
          }
        },
        {
          "name": "comercioToken",
          "writable": true
        },
        {
          "name": "recibo",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  105,
                  98,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "remesa.numRecibos",
                "account": "remesa"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "monto",
          "type": "u64"
        }
      ]
    },
    {
      "name": "reclassify",
      "discriminator": [
        206,
        26,
        152,
        61,
        98,
        189,
        229,
        234
      ],
      "accounts": [
        {
          "name": "beneficiario",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "remesa",
          "writable": true,
          "relations": [
            "recibo"
          ]
        },
        {
          "name": "recibo",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  105,
                  98,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "recibo.id",
                "account": "recibo"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "splits",
          "type": {
            "array": [
              "u64",
              4
            ]
          }
        },
        {
          "name": "facturaHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "registerMerchant",
      "discriminator": [
        238,
        245,
        77,
        132,
        161,
        88,
        216,
        248
      ],
      "accounts": [
        {
          "name": "wallet",
          "writable": true,
          "signer": true
        },
        {
          "name": "comercio",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  109,
                  101,
                  114,
                  99,
                  105,
                  111
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "nombre",
          "type": "string"
        },
        {
          "name": "categoria",
          "type": "u8"
        }
      ]
    },
    {
      "name": "setBolsillo",
      "discriminator": [
        149,
        2,
        195,
        230,
        151,
        179,
        106,
        43
      ],
      "accounts": [
        {
          "name": "hijo",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "remesa",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "categoria",
          "type": "u8"
        },
        {
          "name": "limite",
          "type": "u64"
        }
      ]
    },
    {
      "name": "withdraw",
      "discriminator": [
        183,
        18,
        70,
        156,
        148,
        109,
        161,
        34
      ],
      "accounts": [
        {
          "name": "hijo",
          "signer": true,
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "remesa"
        },
        {
          "name": "mint",
          "relations": [
            "remesa"
          ]
        },
        {
          "name": "boveda",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "remesa"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "destino",
          "writable": true
        },
        {
          "name": "tokenProgram"
        }
      ],
      "args": [
        {
          "name": "monto",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "comercio",
      "discriminator": [
        152,
        69,
        71,
        227,
        12,
        19,
        66,
        160
      ]
    },
    {
      "name": "recibo",
      "discriminator": [
        214,
        164,
        106,
        101,
        10,
        108,
        140,
        141
      ]
    },
    {
      "name": "remesa",
      "discriminator": [
        247,
        46,
        5,
        64,
        19,
        71,
        66,
        156
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "comercioNoRegistrado",
      "msg": "Este comercio no está registrado"
    },
    {
      "code": 6001,
      "name": "saldoInsuficiente",
      "msg": "No alcanza el saldo"
    },
    {
      "code": 6002,
      "name": "montoInvalido",
      "msg": "El monto debe ser mayor que cero"
    },
    {
      "code": 6003,
      "name": "categoriaInvalida",
      "msg": "Categoría inválida"
    },
    {
      "code": 6004,
      "name": "nombreMuyLargo",
      "msg": "El nombre es demasiado largo"
    },
    {
      "code": 6005,
      "name": "emergenciaInvalida",
      "msg": "La reserva de emergencia no puede superar el saldo"
    },
    {
      "code": 6006,
      "name": "desbordamiento",
      "msg": "Desbordamiento aritmético"
    },
    {
      "code": 6007,
      "name": "sumaNoCuadra",
      "msg": "La suma de los bolsillos no es igual al pago"
    },
    {
      "code": 6008,
      "name": "reciboYaRepartido",
      "msg": "Este pago ya fue repartido"
    },
    {
      "code": 6009,
      "name": "emergenciaSoloSalud",
      "msg": "La emergencia solo sirve para salud"
    }
  ],
  "types": [
    {
      "name": "bolsillo",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "limite",
            "type": "u64"
          },
          {
            "name": "gastado",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "comercio",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "wallet",
            "docs": [
              "Wallet que recibe los pagos."
            ],
            "type": "pubkey"
          },
          {
            "name": "nombre",
            "type": "string"
          },
          {
            "name": "categoria",
            "docs": [
              "Bolsillo sugerido al repartir (0 salud, 1 escuela, 2 comida, 3 libre)."
            ],
            "type": "u8"
          },
          {
            "name": "registrado",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "estadoRecibo",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "porRepartir"
          },
          {
            "name": "repartido"
          }
        ]
      }
    },
    {
      "name": "recibo",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "remesa",
            "type": "pubkey"
          },
          {
            "name": "id",
            "type": "u64"
          },
          {
            "name": "comercio",
            "docs": [
              "Wallet del comercio que cobró."
            ],
            "type": "pubkey"
          },
          {
            "name": "monto",
            "type": "u64"
          },
          {
            "name": "fecha",
            "type": "i64"
          },
          {
            "name": "estado",
            "type": {
              "defined": {
                "name": "estadoRecibo"
              }
            }
          },
          {
            "name": "emergencia",
            "type": "bool"
          },
          {
            "name": "splits",
            "type": {
              "array": [
                "u64",
                4
              ]
            }
          },
          {
            "name": "facturaHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "remesa",
      "docs": [
        "Una remesa une a quien envía (hijo) con quien gasta (beneficiario).",
        "El saldo vive en la bóveda (cuenta de token controlada por esta PDA)."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "hijo",
            "type": "pubkey"
          },
          {
            "name": "beneficiario",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "emergencia",
            "docs": [
              "Parte de la bóveda reservada para emergencias de salud."
            ],
            "type": "u64"
          },
          {
            "name": "bolsillos",
            "type": {
              "array": [
                {
                  "defined": {
                    "name": "bolsillo"
                  }
                },
                4
              ]
            }
          },
          {
            "name": "numRecibos",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "bovedaBump",
            "type": "u8"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "bovedaSeed",
      "type": "bytes",
      "value": "[98, 111, 118, 101, 100, 97]"
    },
    {
      "name": "comercioSeed",
      "type": "bytes",
      "value": "[99, 111, 109, 101, 114, 99, 105, 111]"
    },
    {
      "name": "reciboSeed",
      "type": "bytes",
      "value": "[114, 101, 99, 105, 98, 111]"
    },
    {
      "name": "remesaSeed",
      "type": "bytes",
      "value": "[114, 101, 109, 101, 115, 97]"
    }
  ]
};
