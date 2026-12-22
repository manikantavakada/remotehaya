import { createApi } from './bootstrap';

async function bootstrap() {
  const app = await createApi();
  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port, process.env.API_HOST ?? '0.0.0.0');
  console.log(`RemoteHaya API listening on http://localhost:${port}`);
}

void bootstrap();
