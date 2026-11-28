/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/tizora_program.json`.
 */
export type TizoraProgram = {
  "address": "3pEehWHMmqWmBN7reqXBHMDRFHhifegq4tjs3osHUkMm",
  "metadata": {
    "name": "tizoraProgram",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Registro de rendiciones de Tizora"
  },
  "instructions": [
    {
      "name": "initializeRegistry",
      "discriminator": [
        189,
        181,
        20,
        17,
        174,
        57,
        249,
        59
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "program",
          "address": "3pEehWHMmqWmBN7reqXBHMDRFHhifegq4tjs3osHUkMm"
        },
        {
          "name": "programData"
        },
        {
          "name": "registry",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  103,
                  105,
                  115,
                  116,
                  114,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "publishReport",
      "discriminator": [
        5,
        33,
        230,
        243,
        220,
        209,
        218,
        101
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "registry"
          ]
        },
        {
          "name": "registry",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  103,
                  105,
                  115,
                  116,
                  114,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "report",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  112,
                  111,
                  114,
                  116
                ]
              },
              {
                "kind": "arg",
                "path": "campaignKey"
              },
              {
                "kind": "arg",
                "path": "version"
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
          "name": "campaignKey",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "version",
          "type": "u32"
        },
        {
          "name": "documentHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "registry",
      "discriminator": [
        47,
        174,
        110,
        246,
        184,
        182,
        252,
        218
      ]
    },
    {
      "name": "report",
      "discriminator": [
        232,
        246,
        229,
        227,
        242,
        105,
        190,
        2
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidProgramData",
      "msg": "The ProgramData account does not belong to this program"
    },
    {
      "code": 6001,
      "name": "unauthorized",
      "msg": "The signer is not authorized for the registry"
    },
    {
      "code": 6002,
      "name": "invalidVersion",
      "msg": "Report version must be at least 1"
    }
  ],
  "types": [
    {
      "name": "registry",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "report",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "campaignKey",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "version",
            "type": "u32"
          },
          {
            "name": "documentHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "publisher",
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
