import express from "express";
import { apiRouter } from "./routes/api";


const app = express();

app.use(express.json());

app.use("/api/v1", apiRouter);

app.get("/", (req, res) => {
  res.send("Server is running ");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});