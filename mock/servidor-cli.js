// Servidor mock do backend do locker. Porta 4010.
// Uso: node servidor-cli.js [--porta 4010]
"use strict";

const { iniciar } = require("./servidor");

const args = process.argv.slice(2);
const idx = args.indexOf("--porta");
const porta = idx >= 0 ? Number(args[idx + 1]) : 4010;

iniciar(porta).then(() => {
  console.log(`backend mock do locker em http://localhost:${porta}`);
  console.log("rotas: ver README.md");
});
