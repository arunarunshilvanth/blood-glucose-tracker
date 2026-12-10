
const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const app = require("./app");

const PORT = Number(process.env.PORT || 5000);

// NEW: Handle server startup errors
app.listen(PORT, (error) => {
  if (error) {
    console.error("Failed to start Sweety server:", error);
    process.exit(1);
  }

  console.log(`Sweety server running on port ${PORT}`);
});
