import { closeDb, runMigrations } from "../data/db.ts";

runMigrations()
  .then(() => closeDb())
  .then(() => {
    console.log("Migrations applied.");
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
