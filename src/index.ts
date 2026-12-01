import { createApp } from "./app.ts";
import { safeEnv } from "./lib/env.ts";

const app = createApp();

app.listen(safeEnv.PORT, () => {
  console.log(`listening on http://localhost:${safeEnv.PORT}`);
});
