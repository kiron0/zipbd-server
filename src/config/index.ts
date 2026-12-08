const env =
  process.env.NODE_ENV === "production" ? "production" : "development";

const parsedPort = Number(process.env.PORT);
const port =
  Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
    ? parsedPort
    : 8000;

export default {
  env,
  port,
} as const;
