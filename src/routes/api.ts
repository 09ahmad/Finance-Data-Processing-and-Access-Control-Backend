import express from "express";
// import apiRoutes from "./routes/api";

const app = express();

app.use(express.json());
// app.use("/api/v1", apiRoutes);

app.listen(3000, () => {
  console.log("Server running on port 3000");
});