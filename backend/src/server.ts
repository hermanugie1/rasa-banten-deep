import { app } from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
  console.log(`🚀 Backend jalan di http://localhost:${env.PORT}`);
});