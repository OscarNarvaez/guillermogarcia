/** `import.meta.env` tal como lo ve un módulo de la aplicación (lo lee el worker de T-12b). */
export const env = { DEV: import.meta.env.DEV, MODE: import.meta.env.MODE }
