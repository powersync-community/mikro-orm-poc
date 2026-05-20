import { bootstrap }  from './app.js';

try {
  const { url } = await bootstrap(Number(process.env.BACKEND_PORT ?? process.env.PORT ?? 3001));
  console.log(`server started at ${url}`);
} catch (e) {
  console.error(e);
}
