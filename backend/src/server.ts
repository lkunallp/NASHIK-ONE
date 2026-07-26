import app from "./app";
import { createLogger } from "@/lib/utils/logger";

const log = createLogger("Server");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  log.info(`Server is running on http://localhost:${PORT}`);
});
