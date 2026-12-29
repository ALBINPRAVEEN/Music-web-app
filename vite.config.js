import {defineConfig} from "vite";
import {catalogHandler} from "./server/catalog.js";
function middleware(server){server.middlewares.use((req,res,next)=>new URL(req.url,"http://localhost").pathname==="/api/catalog"?catalogHandler(req,res):next());}
export default defineConfig({plugins:[{name:"audius-catalog-api",configureServer:middleware,configurePreviewServer:middleware}]});
