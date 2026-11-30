import { env } from './config/env.js'; 
import { connectDb } from './config/db.js'; 
import { createApp } from './app.js'; 

await connectDb();   
// pehle database, phir server

createApp().listen(env.PORT, () => {
    console.log(`Server chal gaya: http://localhost:${env.PORT}`);
    });