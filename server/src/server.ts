import { createApp } from "./app";

async function main(): Promise<void> {
  const app = await createApp();
  const port = Number(process.env.PORT ?? 4000);
  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`RetiraBox backend em http://localhost:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
