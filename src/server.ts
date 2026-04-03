import express from "express";
const app = express();
app.use(express.json());

import { router } from "./routes/api";

app.use("api/v1", router);
