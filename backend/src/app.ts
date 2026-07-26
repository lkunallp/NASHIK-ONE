import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import routes from "@/routes";
import { errorHandler } from "@/middlewares/error.middleware";

dotenv.config();

const app = express();

app.use(cors({ origin: "*" }));
app.use(express.json());

app.use("/api", routes);

app.use(errorHandler);

export default app;
