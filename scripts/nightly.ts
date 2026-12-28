// Schedule once a day: expires old bonus credit and releases stock held by unpaid card orders.
import { expireBonuses } from "../src/server/bonus";
import { releaseUnpaid } from "../src/server/orders";
console.log(`Expired ${await expireBonuses()} bonus lots, released ${await releaseUnpaid()} unpaid orders.`);
process.exit(0);
