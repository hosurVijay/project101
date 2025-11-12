import dotenv from "dotenv";
dotenv.config({
  path: "./.env",
});
import { app } from "./app.js";
import { connectDB } from "./db/index.js";

console.log("Loaded env secret:", process.env.ACCESS_TOKEN_SECRET);

connectDB()
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log(
        `Server is live and hot on port : ${process.env.PORT || 3000}`
      );
    });
  })
  .catch((error) => {
    console.log("Server failed to listen.", error);
  });
